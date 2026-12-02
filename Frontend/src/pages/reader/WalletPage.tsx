import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CreditCard, Gift, Plus, Receipt, Wallet as WalletIcon } from 'lucide-react'
import { post } from '@/lib/api'
import { useAction, useGet, usePaged } from '@/lib/hooks'
import { formatDateTime, formatMoney } from '@/lib/format'
import type { Obj, Wallet } from '@/lib/types'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Pager } from '@/components/ui/pagination'
import { Empty, ErrorBox, Loading, PageHeader, Stat } from '@/components/common'
import { TopupDialog } from './PaymentDialog'
import { cn } from '@/lib/utils'

const TYPES: Record<string, string> = { topup: 'Nạp tiền', spend: 'Chi tiêu', refund: 'Hoàn tiền', gift: 'Tặng', adjust: 'Điều chỉnh', reward: 'Thưởng', reversal: 'Thu hồi' }
const PURPOSE: Record<string, string> = { topup: 'Nạp tiền', membership: 'Membership', chapter: 'Mua chương', other: 'Khác' }

function Ledger() {
  const [page, setPage] = useState(1)
  const [type, setType] = useState('')
  const q = usePaged<Obj>('/me/wallet/transactions', { page, limit: 20, type })
  return (
    <div className="space-y-3">
      <Select className="w-44" value={type} onChange={(e) => { setType(e.target.value); setPage(1) }} aria-label="Loại biến động"><option value="">Tất cả loại</option>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} /> : !q.data?.rows.length ? <Empty text="Chưa có biến động số dư" /> : (
        <div className="rounded-lg border"><Table><TableHeader><TableRow><TableHead>Thời gian</TableHead><TableHead>Loại</TableHead><TableHead>Nội dung</TableHead><TableHead className="text-right">Số tiền</TableHead><TableHead className="text-right">Số dư sau</TableHead></TableRow></TableHeader>
          <TableBody>{q.data.rows.map((t) => (
            <TableRow key={t.id}><TableCell className="whitespace-nowrap">{formatDateTime(t.created_at)}</TableCell><TableCell><Badge variant="outline">{TYPES[t.type] ?? t.type}{t.balance_type !== 'main' ? ` · ${t.balance_type}` : ''}</Badge></TableCell>
              <TableCell className="max-w-64 truncate" title={t.description}>{t.description ?? '—'}</TableCell>
              <TableCell className={cn('text-right font-medium tabular-nums', Number(t.amount) > 0 ? 'text-emerald-600' : 'text-rose-600')}>{Number(t.amount) > 0 ? '+' : ''}{formatMoney(t.amount)}</TableCell>
              <TableCell className="text-right tabular-nums text-muted-foreground">{formatMoney(t.balance_after)}</TableCell></TableRow>
          ))}</TableBody></Table></div>
      )}
      <Pager meta={q.data?.meta} onPage={setPage} />
    </div>
  )
}

function PaymentDetail({ code, onClose }: { code: string; onClose: () => void }) {
  const q = useGet<Obj>(`/payments/${code}`)
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent><DialogHeader><DialogTitle>Giao dịch {code}</DialogTitle></DialogHeader>
        {q.isLoading ? <Loading rows={4} /> : q.error ? <ErrorBox error={q.error} /> : q.data && (
          <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
            <dt className="text-muted-foreground">Trạng thái</dt><dd><StatusBadge status={q.data.status} /></dd>
            <dt className="text-muted-foreground">Mục đích</dt><dd>{PURPOSE[q.data.purpose] ?? q.data.purpose}</dd>
            <dt className="text-muted-foreground">Nội dung</dt><dd>{q.data.description}</dd>
            <dt className="text-muted-foreground">Cổng</dt><dd>{q.data.provider}{q.data.provider_txn_id ? ` · ${q.data.provider_txn_id}` : ''}</dd>
            <dt className="text-muted-foreground">Số tiền</dt><dd className="font-medium">{formatMoney(q.data.amount)}{Number(q.data.discount_amount) > 0 && <span className="ml-2 text-xs text-emerald-600">(đã giảm {formatMoney(q.data.discount_amount)})</span>}</dd>
            {Number(q.data.refunded_amount) > 0 && <><dt className="text-muted-foreground">Đã hoàn</dt><dd>{formatMoney(q.data.refunded_amount)}</dd></>}
            <dt className="text-muted-foreground">Tạo lúc</dt><dd>{formatDateTime(q.data.created_at)}</dd>
            <dt className="text-muted-foreground">Thanh toán lúc</dt><dd>{formatDateTime(q.data.paid_at)}</dd>
            {q.data.failure_reason && <><dt className="text-muted-foreground">Lý do lỗi</dt><dd className="text-destructive">{q.data.failure_reason}</dd></>}
            {q.data.invoice && <><dt className="text-muted-foreground">Hóa đơn</dt><dd>{q.data.invoice.code}</dd></>}
          </dl>
        )}
        <p className="text-xs text-muted-foreground">Cần hỗ trợ về giao dịch này? Hãy liên hệ bộ phận hỗ trợ kèm mã giao dịch ở trên.</p>
      </DialogContent>
    </Dialog>
  )
}

function Payments() {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const q = usePaged<Obj>('/payments', { page, limit: 20, status })
  const cancel = useAction((code: string) => post(`/payments/${code}/cancel`), { success: 'Đã hủy giao dịch' })
  return (
    <div className="space-y-3">
      <Select className="w-52" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} aria-label="Trạng thái"><option value="">Mọi trạng thái</option>{['pending', 'succeeded', 'failed', 'cancelled', 'expired', 'refunded', 'partially_refunded'].map((s) => <option key={s} value={s}>{s}</option>)}</Select>
      {q.isLoading ? <Loading /> : !q.data?.rows.length ? <Empty text="Chưa có giao dịch" /> : (
        <div className="rounded-lg border"><Table><TableHeader><TableRow><TableHead>Mã</TableHead><TableHead>Thời gian</TableHead><TableHead>Mục đích</TableHead><TableHead>Cổng</TableHead><TableHead className="text-right">Số tiền</TableHead><TableHead>Trạng thái</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>{q.data.rows.map((p) => (
            <TableRow key={p.id}><TableCell className="font-mono text-xs">{p.code}</TableCell><TableCell className="whitespace-nowrap">{formatDateTime(p.created_at)}</TableCell><TableCell>{PURPOSE[p.purpose] ?? p.purpose}</TableCell><TableCell>{p.provider}</TableCell>
              <TableCell className="text-right tabular-nums">{formatMoney(p.amount)}</TableCell><TableCell><StatusBadge status={p.status} /></TableCell>
              <TableCell className="space-x-1 text-right"><Button size="sm" variant="ghost" onClick={() => setOpen(p.code)}>Chi tiết</Button>{p.status === 'pending' && <Button size="sm" variant="ghost" onClick={() => cancel.mutate(p.code)}>Hủy</Button>}</TableCell></TableRow>
          ))}</TableBody></Table></div>
      )}
      <Pager meta={q.data?.meta} onPage={setPage} />
      {open && <PaymentDetail code={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

function Invoices() {
  const q = usePaged<Obj>('/payments/invoices', { limit: 30 })
  return q.isLoading ? <Loading /> : !q.data?.rows.length ? <Empty text="Chưa có hóa đơn" /> : (
    <div className="rounded-lg border"><Table><TableHeader><TableRow><TableHead>Hóa đơn</TableHead><TableHead>Ngày</TableHead><TableHead>Nội dung</TableHead><TableHead className="text-right">Số tiền</TableHead></TableRow></TableHeader>
      <TableBody>{q.data.rows.map((i) => <TableRow key={i.id}><TableCell className="font-mono text-xs">{i.code}</TableCell><TableCell>{formatDateTime(i.issued_at)}</TableCell><TableCell>{i.payment?.description}</TableCell><TableCell className="text-right">{formatMoney(i.amount)}</TableCell></TableRow>)}</TableBody></Table></div>
  )
}

export default function WalletPage() {
  const w = useGet<Wallet>('/me/wallet')
  const [topup, setTopup] = useState(false)
  return (
    <div className="space-y-6">
      <PageHeader title="Ví & giao dịch" actions={<Button onClick={() => setTopup(true)}><Plus />Nạp tiền</Button>} />
      {w.isLoading ? <Loading rows={1} /> : w.error ? <ErrorBox error={w.error} /> : w.data && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Số dư khả dụng" value={<span className="flex items-center gap-2"><WalletIcon className="size-5 text-primary" />{formatMoney(w.data.balance)}</span>} hint={w.data.status === 'frozen' ? 'Ví đang bị khóa giao dịch' : undefined} />
          <Stat label="Số dư khuyến mãi" value={<span className="flex items-center gap-2"><Gift className="size-5 text-amber-500" />{formatMoney(w.data.promo_balance)}</span>} hint="Được dùng trước khi trừ số dư chính" />
          <Stat label="Điểm thưởng" value={Number(w.data.points).toLocaleString('vi-VN')} />
        </div>
      )}
      <Tabs defaultValue="ledger">
        <TabsList><TabsTrigger value="ledger"><WalletIcon className="size-4" />Biến động số dư</TabsTrigger><TabsTrigger value="payments"><CreditCard className="size-4" />Giao dịch thanh toán</TabsTrigger><TabsTrigger value="invoices"><Receipt className="size-4" />Hóa đơn</TabsTrigger></TabsList>
        <TabsContent value="ledger"><Ledger /></TabsContent><TabsContent value="payments"><Payments /></TabsContent><TabsContent value="invoices"><Invoices /></TabsContent>
      </Tabs>
      <p className="text-xs text-muted-foreground">Chương đã mở khóa nằm ở <Link to="/library" className="text-primary underline">Thư viện → Đã mở khóa</Link>.</p>
      <TopupDialog open={topup} onClose={() => setTopup(false)} />
    </div>
  )
}
