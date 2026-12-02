import { useState } from 'react'
import { Plus, Send } from 'lucide-react'
import { post } from '@/lib/api'
import { useAction, usePaged } from '@/lib/hooks'
import { useAuth } from '@/auth/auth-context'
import { formatDateTime, fromLocalInput } from '@/lib/format'
import type { Obj } from '@/lib/types'
import { StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Pager } from '@/components/ui/pagination'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { Empty, Field, Loading, PageHeader } from '@/components/common'

const TYPES = [['system', 'Hệ thống'], ['promotion', 'Khuyến mãi'], ['event', 'Sự kiện'], ['membership', 'Membership'], ['payment', 'Thanh toán']]
const AUD: Record<string, string> = { all: 'Toàn bộ người dùng', members: 'Thành viên trả phí', free: 'Người dùng miễn phí', users: 'Danh sách ID cụ thể' }

function Create({ onClose }: { onClose: () => void }) {
  const [v, setV] = useState({ title: '', body: '', type: 'system', link_url: '', audience: 'all', scheduled_at: '', user_ids: '' })
  const [ch, setCh] = useState({ in_app: true, email: false })
  const [now, setNow] = useState(false)
  const ids = v.user_ids.split(/[\s,]+/).map(Number).filter((n) => Number.isInteger(n) && n > 0)
  const m = useAction(() => post('/admin/notifications/campaigns', {
    title: v.title, body: v.body || undefined, type: v.type, link_url: v.link_url || undefined, audience: v.audience, channels: ['in_app', ...(ch.email ? ['email'] : [])].join(','),
    scheduled_at: v.scheduled_at ? fromLocalInput(v.scheduled_at) : undefined, send_now: now && !v.scheduled_at, user_ids: v.audience === 'users' ? ids : undefined,
  }), { success: 'Đã tạo chiến dịch thông báo', onDone: onClose })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent wide><DialogHeader><DialogTitle>Tạo thông báo</DialogTitle></DialogHeader>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Tiêu đề *" className="sm:col-span-2"><Input value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} /></Field>
        <Field label="Nội dung" className="sm:col-span-2"><Textarea value={v.body} onChange={(e) => setV({ ...v, body: e.target.value })} /></Field>
        <Field label="Loại"><Select value={v.type} onChange={(e) => setV({ ...v, type: e.target.value })}>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
        <Field label="Liên kết khi nhấn"><Input placeholder="/books/ten-truyen" value={v.link_url} onChange={(e) => setV({ ...v, link_url: e.target.value })} /></Field>
        <Field label="Đối tượng"><Select value={v.audience} onChange={(e) => setV({ ...v, audience: e.target.value })}>{Object.entries(AUD).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
        <Field label="Hẹn giờ gửi" help="Để trống để gửi thủ công / ngay"><Input type="datetime-local" value={v.scheduled_at} onChange={(e) => setV({ ...v, scheduled_at: e.target.value })} /></Field>
        {v.audience === 'users' && <Field label={`ID người dùng (${ids.length})`} className="sm:col-span-2"><Textarea placeholder="1, 2, 3 …" value={v.user_ids} onChange={(e) => setV({ ...v, user_ids: e.target.value })} /></Field>}
        <div className="flex flex-wrap gap-4 text-sm sm:col-span-2"><label className="flex items-center gap-2"><Checkbox checked disabled />Trong ứng dụng</label><label className="flex items-center gap-2"><Checkbox checked={ch.email} onChange={(e) => setCh({ ...ch, email: e.target.checked })} />Email (cần cấu hình SMTP)</label>
          {!v.scheduled_at && <label className="flex items-center gap-2"><Checkbox checked={now} onChange={(e) => setNow(e.target.checked)} />Gửi ngay khi tạo</label>}</div>
      </div>
      <DialogFooter><Button variant="outline" onClick={onClose}>Hủy</Button><Button loading={m.isPending} disabled={!v.title || (v.audience === 'users' && !ids.length)} onClick={() => m.mutate()}>Tạo</Button></DialogFooter></DialogContent></Dialog>
  )
}

export default function NotificationsAdminPage() {
  const { can } = useAuth()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [create, setCreate] = useState(false)
  const list = usePaged<Obj>('/admin/notifications/campaigns', { page, limit: 20, status })
  const send = useAction((id: number) => post(`/admin/notifications/campaigns/${id}/send`), { success: 'Đã gửi thông báo' })
  const cancel = useAction((id: number) => post(`/admin/notifications/campaigns/${id}/cancel`), { success: 'Đã hủy' })
  return (
    <div>
      <PageHeader title="Thông báo" description="Gửi thông báo trong ứng dụng / email tới toàn bộ, nhóm hoặc từng người; theo dõi trạng thái gửi." actions={can('notification.manage') && <Button onClick={() => setCreate(true)}><Plus />Tạo thông báo</Button>} />
      <Select className="mb-4 w-48" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} aria-label="Trạng thái"><option value="">Mọi trạng thái</option>{['draft', 'scheduled', 'sending', 'sent', 'failed', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}</Select>
      {list.isLoading ? <Loading /> : !list.data?.rows.length ? <Empty text="Chưa có chiến dịch" /> : (
        <div className="rounded-lg border"><Table><TableHeader><TableRow><TableHead>Tiêu đề</TableHead><TableHead>Đối tượng</TableHead><TableHead>Kênh</TableHead><TableHead>Trạng thái</TableHead><TableHead>Đã gửi</TableHead><TableHead>Lịch</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>{list.data.rows.map((c) => <TableRow key={c.id}><TableCell><p className="font-medium">{c.title}</p><p className="line-clamp-1 text-xs text-muted-foreground">{c.body}</p></TableCell><TableCell>{AUD[c.audience]}</TableCell><TableCell>{c.channels}</TableCell><TableCell><StatusBadge status={c.status} /></TableCell><TableCell>{c.sent_count}</TableCell><TableCell className="text-xs">{formatDateTime(c.scheduled_at ?? c.created_at)}</TableCell>
            <TableCell className="space-x-1 whitespace-nowrap text-right">{can('notification.manage') && ['draft', 'scheduled'].includes(c.status) && <><Button size="sm" disabled={c.audience === 'users'} onClick={() => send.mutate(c.id)}><Send />Gửi</Button><Button size="sm" variant="ghost" onClick={() => cancel.mutate(c.id)}>Hủy</Button></>}</TableCell></TableRow>)}</TableBody></Table></div>
      )}
      <div className="mt-3"><Pager meta={list.data?.meta} onPage={setPage} /></div>
      {create && <Create onClose={() => setCreate(false)} />}
    </div>
  )
}
