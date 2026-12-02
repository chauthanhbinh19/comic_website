import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Undo2 } from 'lucide-react'
import { download, post } from '@/lib/api'
import { useAction, useGet, usePaged } from '@/lib/hooks'
import { useAuth } from '@/auth/auth-context'
import { fromLocalInput, formatDateTime, formatMoney } from '@/lib/format'
import type { Obj } from '@/lib/types'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Pager } from '@/components/ui/pagination'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Empty, ErrorBox, Field, Loading, PageHeader, Stat } from '@/components/common'
import { ObjectTable } from '@/components/DataViews'
import { toast } from '@/lib/toast'

const STATUSES = ['pending', 'processing', 'succeeded', 'failed', 'cancelled', 'expired', 'refunded', 'partially_refunded']

function RefundDialog({ payment, onClose }: { payment: Obj; onClose: () => void }) {
  const left = Number(payment.amount) - Number(payment.refunded_amount)
  const [amount, setAmount] = useState(String(left))
  const [reason, setReason] = useState('')
  const [to, setTo] = useState(payment.purpose === 'topup' ? 'provider' : 'wallet')
  const m = useAction(() => post(`/admin/payments/${payment.id}/refund`, { amount: Number(amount), reason, to }), { success: 'Đã tạo yêu cầu hoàn tiền', onDone: onClose })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent><DialogHeader><DialogTitle>Hoàn tiền giao dịch {payment.code}</DialogTitle>
      <DialogDescription>{payment.purpose === 'topup' ? 'Giao dịch nạp tiền: số dư sẽ bị thu hồi khỏi ví (thất bại nếu người dùng đã tiêu) và tiền hoàn qua cổng thanh toán.' : 'Hoàn về ví người dùng ngay lập tức hoặc ghi nhận hoàn qua cổng.'}</DialogDescription></DialogHeader>
      <Field label={`Số tiền (tối đa ${formatMoney(left)})`}><Input type="number" max={left} value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
      <Field label="Hoàn về"><Select value={to} onChange={(e) => setTo(e.target.value)}>{payment.purpose !== 'topup' && <option value="wallet">Ví người dùng (tức thì)</option>}<option value="provider">Cổng thanh toán (xử lý thủ công)</option></Select></Field>
      <Field label="Lý do *"><Textarea value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
      <DialogFooter><Button variant="outline" onClick={onClose}>Hủy</Button><Button variant="destructive" loading={m.isPending} disabled={reason.length < 3 || !Number(amount)} onClick={() => m.mutate()}>Hoàn tiền</Button></DialogFooter></DialogContent></Dialog>
  )
}

function Detail({ id, onClose }: { id: number; onClose: () => void }) {
  const { can } = useAuth()
  const q = useGet<Obj>(`/admin/payments/${id}`)
  const [refund, setRefund] = useState(false)
  const p = q.data?.payment as Obj | undefined
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent wide><DialogHeader><DialogTitle>Giao dịch {p?.code}</DialogTitle></DialogHeader>
      {q.isLoading ? <Loading /> : !p ? <ErrorBox error={q.error} /> : (
        <div className="max-h-[70vh] space-y-4 overflow-y-auto">
          <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <div><dt className="text-xs text-muted-foreground">Trạng thái</dt><dd><StatusBadge status={p.status} /></dd></div><div><dt className="text-xs text-muted-foreground">Số tiền</dt><dd className="font-medium">{formatMoney(p.amount)}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Đã hoàn</dt><dd>{formatMoney(p.refunded_amount)}</dd></div><div><dt className="text-xs text-muted-foreground">Cổng</dt><dd>{p.provider} {p.provider_txn_id}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Người thanh toán</dt><dd><Link className="text-primary underline" to={`/admin/users/${p.user_id}`}>{p.user?.email}</Link></dd></div><div><dt className="text-xs text-muted-foreground">Mục đích</dt><dd>{p.purpose}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Tạo</dt><dd>{formatDateTime(p.created_at)}</dd></div><div><dt className="text-xs text-muted-foreground">Thanh toán</dt><dd>{formatDateTime(p.paid_at)}</dd></div>
          </dl>
          {p.failure_reason && <p className="text-sm text-destructive">Lý do lỗi: {p.failure_reason}</p>}
          {q.data?.invoice && <p className="text-sm">Hóa đơn: <b>{(q.data.invoice as Obj).code}</b></p>}
          <div><h3 className="mb-2 text-sm font-semibold">Lịch sử callback / webhook</h3><ObjectTable rows={q.data?.events as Obj[]} keys={['created_at', 'provider', 'event_id', 'signature_valid', 'processed_at', 'error']} empty="Chưa có callback" /></div>
          <div><h3 className="mb-2 text-sm font-semibold">Hoàn tiền</h3><ObjectTable rows={(p.refunds as Obj[]) ?? []} keys={['id', 'created_at', 'amount', 'status', 'reason', 'provider_refund_id']} empty="Chưa có hoàn tiền" /></div>
        </div>
      )}
      <DialogFooter>{p && can('payment.refund') && ['succeeded', 'partially_refunded'].includes(p.status) && <Button variant="destructive" onClick={() => setRefund(true)}><Undo2 />Hoàn tiền</Button>}<Button variant="outline" onClick={onClose}>Đóng</Button></DialogFooter>
      {refund && p && <RefundDialog payment={p} onClose={() => setRefund(false)} />}
    </DialogContent></Dialog>
  )
}

function Transactions() {
  const { can } = useAuth()
  const [page, setPage] = useState(1)
  const [f, setF] = useState<Record<string, string>>({})
  const [open, setOpen] = useState<number | null>(null)
  const params = { ...f, from: f.from ? fromLocalInput(f.from) : undefined, to: f.to ? fromLocalInput(f.to) : undefined }
  const list = usePaged<Obj>('/admin/payments', { page, limit: 20, ...params })
  const set = (k: string, v: string) => { setF((s) => ({ ...s, [k]: v })); setPage(1) }
  const exp = useAction(() => download('/admin/payments/export.csv', params, `giao-dich-${Date.now()}.csv`), { success: 'Đã xuất CSV', noInvalidate: true })
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <Input className="w-44" placeholder="Mã giao dịch…" value={f.code ?? ''} onChange={(e) => set('code', e.target.value)} />
        <Select className="w-44" value={f.status ?? ''} onChange={(e) => set('status', e.target.value)} aria-label="Trạng thái"><option value="">Mọi trạng thái</option>{STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</Select>
        <Select className="w-36" value={f.purpose ?? ''} onChange={(e) => set('purpose', e.target.value)} aria-label="Mục đích"><option value="">Mọi mục đích</option><option value="topup">Nạp tiền</option><option value="membership">Membership</option><option value="chapter">Mua chương</option></Select>
        <Select className="w-32" value={f.provider ?? ''} onChange={(e) => set('provider', e.target.value)} aria-label="Cổng"><option value="">Mọi cổng</option><option value="vnpay">VNPay</option><option value="momo">MoMo</option></Select>
        <Input className="w-28" type="number" placeholder="User ID" value={f.user_id ?? ''} onChange={(e) => set('user_id', e.target.value)} />
        <Input className="w-48" type="datetime-local" aria-label="Từ" value={f.from ?? ''} onChange={(e) => set('from', e.target.value)} /><Input className="w-48" type="datetime-local" aria-label="Đến" value={f.to ?? ''} onChange={(e) => set('to', e.target.value)} />
        {can('payment.export') && <Button variant="outline" loading={exp.isPending} onClick={() => exp.mutate()}><Download />Xuất CSV</Button>}
      </div>
      {list.isLoading ? <Loading /> : list.error ? <ErrorBox error={list.error} retry={() => list.refetch()} /> : !list.data?.rows.length ? <Empty text="Không có giao dịch" /> : (
        <div className="rounded-lg border"><Table><TableHeader><TableRow><TableHead>Mã</TableHead><TableHead>Người dùng</TableHead><TableHead>Mục đích</TableHead><TableHead>Cổng</TableHead><TableHead className="text-right">Số tiền</TableHead><TableHead>Trạng thái</TableHead><TableHead>Thời gian</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>{list.data.rows.map((p) => (
            <TableRow key={p.id}><TableCell className="font-mono text-xs">{p.code}</TableCell><TableCell className="max-w-40 truncate">{p.user?.email}</TableCell><TableCell>{p.purpose}</TableCell><TableCell>{p.provider}</TableCell><TableCell className="text-right tabular-nums">{formatMoney(p.amount)}</TableCell><TableCell><StatusBadge status={p.status} /></TableCell>
              <TableCell className="whitespace-nowrap text-xs">{formatDateTime(p.created_at)}</TableCell><TableCell className="text-right"><Button size="sm" variant="outline" onClick={() => setOpen(p.id)}>Chi tiết</Button></TableCell></TableRow>
          ))}</TableBody></Table></div>
      )}
      <Pager meta={list.data?.meta} onPage={setPage} />
      {open && <Detail id={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

function Refunds() {
  const { can } = useAuth()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('approved')
  const [target, setTarget] = useState<Obj | null>(null)
  const [pid, setPid] = useState('')
  const list = usePaged<Obj>('/admin/payments/refunds', { page, limit: 20, status })
  const done = useAction(() => post(`/admin/payments/refunds/${target!.id}/complete`, { provider_refund_id: pid }), { success: 'Đã đánh dấu hoàn tất', onDone: () => { setTarget(null); setPid('') } })
  return (
    <div className="space-y-4">
      <Select className="w-52" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} aria-label="Trạng thái"><option value="">Tất cả</option><option value="approved">Chờ hoàn qua cổng</option><option value="completed">Đã hoàn tất</option><option value="failed">Thất bại</option></Select>
      {list.isLoading ? <Loading /> : !list.data?.rows.length ? <Empty text="Không có yêu cầu hoàn tiền" /> : (
        <div className="rounded-lg border"><Table><TableHeader><TableRow><TableHead>#</TableHead><TableHead>Giao dịch</TableHead><TableHead className="text-right">Số tiền</TableHead><TableHead>Trạng thái</TableHead><TableHead>Lý do</TableHead><TableHead>Thời gian</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>{list.data.rows.map((r) => <TableRow key={r.id}><TableCell>{r.id}</TableCell><TableCell>#{r.payment_transaction_id}</TableCell><TableCell className="text-right">{formatMoney(r.amount)}</TableCell><TableCell><StatusBadge status={r.status} /></TableCell><TableCell className="max-w-56 truncate">{r.reason}</TableCell><TableCell className="text-xs">{formatDateTime(r.created_at)}</TableCell>
            <TableCell className="text-right">{can('payment.refund') && r.status === 'approved' && <Button size="sm" onClick={() => setTarget(r)}>Đánh dấu đã hoàn</Button>}</TableCell></TableRow>)}</TableBody></Table></div>
      )}
      <Pager meta={list.data?.meta} onPage={setPage} />
      {target && <Dialog open onOpenChange={(o) => !o && setTarget(null)}><DialogContent><DialogHeader><DialogTitle>Hoàn tất hoàn tiền #{target.id}</DialogTitle><DialogDescription>Sau khi đã hoàn tiền trên cổng thanh toán, nhập mã giao dịch hoàn của cổng.</DialogDescription></DialogHeader>
        <Field label="Mã hoàn tiền của cổng *"><Input value={pid} onChange={(e) => setPid(e.target.value)} /></Field><DialogFooter><Button variant="outline" onClick={() => setTarget(null)}>Hủy</Button><Button loading={done.isPending} disabled={!pid} onClick={() => done.mutate()}>Xác nhận</Button></DialogFooter></DialogContent></Dialog>}
    </div>
  )
}

function Reconcile() {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const q = useGet<Obj>('/admin/payments/reconcile', { from: from ? fromLocalInput(from) : undefined, to: to ? fromLocalInput(to) : undefined })
  if (q.isLoading) return <Loading />
  if (!q.data) return <ErrorBox error={q.error} />
  const d = q.data
  const bad = (d.missing_topup_credit as Obj[]).length + (d.missing_membership_activation as Obj[]).length
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-2"><Field label="Từ"><Input type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} /></Field><Field label="Đến"><Input type="datetime-local" value={to} onChange={(e) => setTo(e.target.value)} /></Field><Button variant="outline" onClick={() => { void q.refetch(); toast.info('Đã đối soát lại') }}>Đối soát</Button></div>
      <div className={`rounded-lg border p-4 text-sm ${bad ? 'border-destructive/50 bg-destructive/5' : 'border-emerald-500/40 bg-emerald-500/5'}`}>{bad ? `${bad} giao dịch thành công nhưng thiếu hiệu ứng tiền/membership — cần xử lý.` : 'Không phát hiện sai lệch giữa giao dịch thành công và sổ cái / membership.'}</div>
      <div className="grid gap-3 sm:grid-cols-4">{(d.totals as Obj[]).map((t) => <Stat key={t.status} label={t.status} value={Number(t.count)} hint={formatMoney(t.amount)} />)}</div>
      <div><h3 className="mb-2 text-sm font-semibold">Nạp tiền thành công nhưng chưa có bút toán ví</h3><ObjectTable rows={d.missing_topup_credit} empty="Không có" /></div>
      <div><h3 className="mb-2 text-sm font-semibold">Gói đã trả tiền nhưng chưa kích hoạt</h3><ObjectTable rows={d.missing_membership_activation} empty="Không có" /></div>
      <div><h3 className="mb-2 text-sm font-semibold">Giao dịch treo (pending quá hạn)</h3><ObjectTable rows={d.stuck_pending} empty="Không có" /></div>
    </div>
  )
}

export default function PaymentsAdminPage() {
  const { can } = useAuth()
  return (
    <div>
      <PageHeader title="Giao dịch & thanh toán" description="Giao dịch chỉ được ghi nhận thành công sau webhook có chữ ký hợp lệ từ cổng thanh toán." actions={<Badge variant="outline">Ví: xem trong chi tiết người dùng</Badge>} />
      <Tabs defaultValue="tx"><TabsList><TabsTrigger value="tx">Giao dịch</TabsTrigger><TabsTrigger value="refunds">Hoàn tiền</TabsTrigger>{can('payment.view') && <TabsTrigger value="reconcile">Đối soát</TabsTrigger>}</TabsList>
        <TabsContent value="tx"><Transactions /></TabsContent><TabsContent value="refunds"><Refunds /></TabsContent><TabsContent value="reconcile"><Reconcile /></TabsContent></Tabs>
    </div>
  )
}
