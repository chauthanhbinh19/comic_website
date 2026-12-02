import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Gift, Lock, LogOut, Trash2, Unlock } from 'lucide-react'
import { del, patch, post, put } from '@/lib/api'
import { useAction, useGet, usePaged } from '@/lib/hooks'
import { useAuth } from '@/auth/auth-context'
import { formatDateTime, formatMoney, fromLocalInput } from '@/lib/format'
import type { Obj } from '@/lib/types'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { ErrorBox, Field, Loading, PageHeader, Stat, useConfirm } from '@/components/common'
import { PagedObjectTable } from '@/components/DataViews'

function StatusDialog({ id, current, onClose }: { id: number; current: string; onClose: () => void }) {
  const [status, setStatus] = useState(current === 'active' ? 'locked' : 'active')
  const [reason, setReason] = useState('')
  const [until, setUntil] = useState('')
  const m = useAction(() => post(`/admin/users/${id}/status`, { status, reason: reason || undefined, until: until ? fromLocalInput(until) : undefined }), { success: 'Đã cập nhật trạng thái', onDone: onClose })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent><DialogHeader><DialogTitle>Đổi trạng thái tài khoản</DialogTitle></DialogHeader>
      <Field label="Trạng thái mới"><Select value={status} onChange={(e) => setStatus(e.target.value)}><option value="active">Mở khóa / hoạt động</option><option value="locked">Khóa tạm thời</option><option value="banned">Cấm vĩnh viễn</option></Select></Field>
      {status !== 'active' && <><Field label="Lý do (hiển thị cho người dùng)"><Textarea value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        {status === 'locked' && <Field label="Khóa đến" help="Để trống = khóa đến khi mở thủ công"><Input type="datetime-local" value={until} onChange={(e) => setUntil(e.target.value)} /></Field>}
        <p className="text-xs text-muted-foreground">Mọi phiên đăng nhập sẽ bị thu hồi ngay.</p></>}
      <DialogFooter><Button variant="outline" onClick={onClose}>Hủy</Button><Button variant={status === 'active' ? 'default' : 'destructive'} loading={m.isPending} onClick={() => m.mutate()}>Xác nhận</Button></DialogFooter></DialogContent></Dialog>
  )
}

function WalletTab({ id }: { id: number }) {
  const { can } = useAuth()
  const w = useGet<Obj>(`/admin/wallets/${id}`)
  const [amount, setAmount] = useState('')
  const [bt, setBt] = useState('main')
  const [type, setType] = useState('adjust')
  const [reason, setReason] = useState('')
  const adj = useAction(() => post(`/admin/wallets/${id}/adjust`, { amount: Number(amount), balance_type: bt, type, reason }), { success: 'Đã điều chỉnh số dư', onDone: () => { setAmount(''); setReason('') } })
  const freeze = useAction((status: string) => post(`/admin/wallets/${id}/status`, { status }), { success: 'Đã cập nhật trạng thái ví' })
  if (w.isLoading) return <Loading />
  if (!w.data) return <ErrorBox error={w.error} />
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-4"><Stat label="Số dư" value={formatMoney(w.data.balance)} /><Stat label="Khuyến mãi" value={formatMoney(w.data.promo_balance)} /><Stat label="Điểm" value={Number(w.data.points)} />
        <Stat label="Trạng thái ví" value={<StatusBadge status={w.data.status} />} hint={can('wallet.freeze') ? <button className="underline" onClick={() => freeze.mutate(w.data!.status === 'frozen' ? 'active' : 'frozen')}>{w.data.status === 'frozen' ? 'Mở khóa ví' : 'Khóa giao dịch'}</button> : undefined} /></div>
      {can('wallet.adjust') && (
        <Card><CardHeader><CardTitle className="text-base">Điều chỉnh số dư (ghi sổ cái)</CardTitle></CardHeader><CardContent className="grid gap-3 sm:grid-cols-4">
          <Field label="Số tiền (+/-)"><Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          <Field label="Loại số dư"><Select value={bt} onChange={(e) => setBt(e.target.value)}><option value="main">Chính</option><option value="promo">Khuyến mãi</option><option value="points">Điểm thưởng</option></Select></Field>
          <Field label="Loại giao dịch"><Select value={type} onChange={(e) => setType(e.target.value)}><option value="adjust">Điều chỉnh</option><option value="gift">Tặng</option><option value="reward">Thưởng</option></Select></Field>
          <Field label="Lý do *"><Input value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <div className="sm:col-span-4"><Button loading={adj.isPending} disabled={!Number(amount) || reason.length < 3} onClick={() => adj.mutate()}>Áp dụng</Button></div></CardContent></Card>
      )}
      <PagedObjectTable url={`/admin/wallets/${id}/transactions`} keys={['created_at', 'type', 'balance_type', 'amount', 'balance_after', 'description', 'reference_type']} empty="Chưa có biến động" />
    </div>
  )
}

function MembershipTab({ id, current }: { id: number; current: Obj | null }) {
  const { can } = useAuth()
  const plans = usePaged<Obj>('/admin/membership/plans', { limit: 50 })
  const [planId, setPlanId] = useState('')
  const [days, setDays] = useState('')
  const [note, setNote] = useState('')
  const gift = useAction(() => post(`/admin/membership/users/${id}/gift`, { plan_id: Number(planId), days: days ? Number(days) : undefined, note: note || undefined }), { success: 'Đã tặng membership' })
  const extend = useAction(() => post(`/admin/membership/users/${id}/extend`, { days: Number(days), note: note || undefined }), { success: 'Đã gia hạn' })
  const cancel = useAction(() => post(`/admin/membership/users/${id}/cancel`), { success: 'Đã hủy membership' })
  const confirm = useConfirm()
  return (
    <div className="space-y-6">
      <Card><CardHeader><CardTitle className="text-base">Membership hiện tại</CardTitle></CardHeader><CardContent className="text-sm">
        {current ? <div className="flex flex-wrap items-center gap-3"><b>{current.plan.name}</b><StatusBadge status={current.status} /><span>đến {formatDateTime(current.expires_at)}</span><span className="text-muted-foreground">nguồn: {current.source}</span>
          {can('membership.manage') && <Button size="sm" variant="destructive" onClick={() => confirm.ask({ title: 'Hủy membership của người dùng?', danger: true, confirmText: 'Hủy gói', run: () => cancel.mutate() })}>Hủy gói</Button>}</div> : 'Không có gói đang hoạt động.'}</CardContent></Card>
      {can('membership.gift') && <Card><CardHeader><CardTitle className="text-base">Tặng / gia hạn thủ công</CardTitle></CardHeader><CardContent className="grid gap-3 sm:grid-cols-4">
        <Field label="Gói"><Select value={planId} onChange={(e) => setPlanId(e.target.value)}><option value="">Chọn gói…</option>{plans.data?.rows.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
        <Field label="Số ngày" help="Để trống khi tặng = mặc định theo gói"><Input type="number" value={days} onChange={(e) => setDays(e.target.value)} /></Field>
        <Field label="Ghi chú" className="sm:col-span-2"><Input value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        <div className="flex gap-2 sm:col-span-4"><Button loading={gift.isPending} disabled={!planId} onClick={() => gift.mutate()}><Gift />Tặng gói</Button><Button variant="outline" loading={extend.isPending} disabled={!Number(days) || !current} onClick={() => extend.mutate()}>Cộng thêm ngày vào gói hiện tại</Button></div></CardContent></Card>}
      <PagedObjectTable url={`/admin/users/${id}/memberships`} keys={['created_at', 'action', 'plan_id', 'from_plan_id', 'amount', 'note']} empty="Chưa có lịch sử" />
      {confirm.node}
    </div>
  )
}

export default function UserDetailPage() {
  const { id = '' } = useParams()
  const uid = Number(id)
  const { can } = useAuth()
  const q = useGet<Obj>(`/admin/users/${id}`)
  const note = useGet<Obj>(can('user.view') ? `/admin/users/${id}/note` : null)
  const [statusDlg, setStatusDlg] = useState(false)
  const [form, setForm] = useState<Obj>({})
  const [noteText, setNoteText] = useState('')
  const confirm = useConfirm()
  useEffect(() => { if (q.data) setForm({ display_name: q.data.user.display_name ?? '', email: q.data.user.email, phone: q.data.user.phone ?? '', username: q.data.user.username ?? '' }) }, [q.data])
  useEffect(() => { if (note.data) setNoteText(note.data.admin_note ?? '') }, [note.data])
  const save = useAction(() => patch(`/admin/users/${id}`, { display_name: form.display_name || undefined, email: form.email || undefined, phone: form.phone || null, username: form.username || null }), { success: 'Đã lưu' })
  const verify = useAction(() => patch(`/admin/users/${id}`, { email_verified: true }), { success: 'Đã xác minh email' })
  const logout = useAction(() => post(`/admin/users/${id}/force-logout`), { success: 'Đã đăng xuất từ xa mọi thiết bị' })
  const remove = useAction(() => del(`/admin/users/${id}`), { success: 'Đã xóa tài khoản' })
  const restore = useAction(() => post(`/admin/users/${id}/restore`), { success: 'Đã khôi phục' })
  const saveNote = useAction(() => put(`/admin/users/${id}/note`, { note: noteText }), { success: 'Đã lưu ghi chú nội bộ' })
  if (q.isLoading) return <Loading rows={6} />
  if (q.error || !q.data) return <ErrorBox error={q.error} />
  const { user, wallet, membership, active_sessions: sessions, stats } = q.data as { user: Obj; wallet: Obj | null; membership: Obj | null; active_sessions: number; stats: Obj }
  const TABS: [string, string][] = [['reading', 'Lịch sử đọc'], ['favorites', 'Yêu thích'], ['ratings', 'Đánh giá'], ['comments', 'Bình luận'], ['payments', 'Giao dịch'], ['logins', 'Lịch sử đăng nhập'], ['sessions', 'Phiên & thiết bị'], ['violations', 'Vi phạm']]
  return (
    <div className="space-y-6">
      <PageHeader title={<span className="flex items-center gap-2"><Link to="/admin/users" aria-label="Quay lại" className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}><ArrowLeft /></Link>{user.display_name}</span>}
        description={<span className="flex flex-wrap items-center gap-2">{user.email} <StatusBadge status={user.deleted_at ? 'deleted' : user.status} /><Badge variant="outline">{user.role?.name}</Badge>{user.locked_reason && <span className="text-destructive">Lý do: {user.locked_reason}</span>}</span>}
        actions={<>
          {can('user.lock') && !user.deleted_at && <Button variant="outline" onClick={() => setStatusDlg(true)}>{user.status === 'active' ? <><Lock />Khóa / cấm</> : <><Unlock />Mở khóa</>}</Button>}
          {can('user.lock') && <Button variant="outline" onClick={() => logout.mutate()}><LogOut />Đăng xuất từ xa</Button>}
          {can('user.delete') && (user.deleted_at ? <Button variant="outline" onClick={() => restore.mutate()}>Khôi phục</Button> : <Button variant="destructive" onClick={() => confirm.ask({ title: 'Xóa tài khoản này?', danger: true, confirmText: 'Xóa', run: () => remove.mutate() })}><Trash2 />Xóa</Button>)}
        </>} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label="Số dư ví" value={formatMoney(wallet?.balance)} /><Stat label="Lượt đọc" value={stats.reads} /><Stat label="Yêu thích" value={stats.favorites} /><Stat label="Bình luận / đánh giá" value={`${stats.comments} / ${stats.ratings}`} /><Stat label="Phiên đang hoạt động" value={sessions} />
      </div>
      <Tabs defaultValue="info">
        <TabsList><TabsTrigger value="info">Hồ sơ</TabsTrigger><TabsTrigger value="wallet">Ví</TabsTrigger><TabsTrigger value="membership">Membership</TabsTrigger>{TABS.map(([k, l]) => <TabsTrigger key={k} value={k}>{l}</TabsTrigger>)}</TabsList>
        <TabsContent value="info"><div className="grid gap-6 lg:grid-cols-2">
          <Card><CardHeader><CardTitle className="text-base">Chỉnh sửa thông tin</CardTitle></CardHeader><CardContent className="space-y-3">
            <Field label="Tên hiển thị"><Input value={form.display_name ?? ''} onChange={(e) => setForm({ ...form, display_name: e.target.value })} /></Field><Field label="Email"><Input value={form.email ?? ''} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Tên đăng nhập"><Input value={form.username ?? ''} onChange={(e) => setForm({ ...form, username: e.target.value })} /></Field><Field label="Số điện thoại"><Input value={form.phone ?? ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            <div className="flex gap-2">{can('user.update') && <Button loading={save.isPending} onClick={() => save.mutate()}>Lưu</Button>}{can('user.update') && !user.email_verified_at && <Button variant="outline" onClick={() => verify.mutate()}>Xác minh email thủ công</Button>}</div>
            <p className="text-xs text-muted-foreground">Đăng ký {formatDateTime(user.created_at)} · đăng nhập cuối {formatDateTime(user.last_login_at)} ({user.last_login_ip ?? '—'})</p></CardContent></Card>
          <Card><CardHeader><CardTitle className="text-base">Ghi chú nội bộ</CardTitle></CardHeader><CardContent className="space-y-3"><Textarea rows={8} value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Chỉ nhân viên nhìn thấy" />{can('user.note') && <Button loading={saveNote.isPending} onClick={() => saveNote.mutate()}>Lưu ghi chú</Button>}</CardContent></Card>
        </div></TabsContent>
        <TabsContent value="wallet">{can('wallet.view') ? <WalletTab id={uid} /> : <p className="text-sm text-muted-foreground">Bạn không có quyền xem ví.</p>}</TabsContent>
        <TabsContent value="membership">{can('membership.view') ? <MembershipTab id={uid} current={membership} /> : <p className="text-sm text-muted-foreground">Bạn không có quyền xem membership.</p>}</TabsContent>
        {TABS.map(([k]) => <TabsContent key={k} value={k}><PagedObjectTable url={`/admin/users/${id}/${k}`} /></TabsContent>)}
      </Tabs>
      {statusDlg && <StatusDialog id={uid} current={user.status} onClose={() => setStatusDlg(false)} />}
      {confirm.node}
    </div>
  )
}
