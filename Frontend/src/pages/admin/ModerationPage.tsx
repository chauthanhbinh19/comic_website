import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, EyeOff, Trash2 } from 'lucide-react'
import { del, patch, post } from '@/lib/api'
import { useAction, useGet, usePaged } from '@/lib/hooks'
import { useAuth } from '@/auth/auth-context'
import { formatDateTime, fromLocalInput } from '@/lib/format'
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
import { Empty, ErrorBox, Field, Loading, PageHeader, useConfirm } from '@/components/common'
import { ResourcePage } from '@/components/ResourcePage'

const ACTIONS: Record<string, string> = { none: 'Không hành động', hide_comment: 'Ẩn bình luận', hide_chapter: 'Ẩn chương', hide_book: 'Ẩn truyện', warn_user: 'Cảnh cáo người dùng', mute_user: 'Cấm bình luận', lock_user: 'Khóa tài khoản' }

function HandleDialog({ id, onClose }: { id: number; onClose: () => void }) {
  const q = useGet<Obj>(`/admin/moderation/reports/${id}`)
  const [status, setStatus] = useState('resolved')
  const [action, setAction] = useState('none')
  const [resolution, setResolution] = useState('')
  const [until, setUntil] = useState('')
  const m = useAction(() => post(`/admin/moderation/reports/${id}/handle`, { status, action, resolution: resolution || undefined, until: until ? fromLocalInput(until) : undefined }), { success: 'Đã xử lý báo cáo', onDone: onClose })
  const r = q.data?.report as Obj | undefined
  const t = q.data?.target as Obj | undefined
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent wide><DialogHeader><DialogTitle>Báo cáo #{id}</DialogTitle><DialogDescription>{r && `${r.target_type} #${r.target_id} · lý do: ${r.reason} · ${q.data?.total_reports_on_target} báo cáo cho đối tượng này`}</DialogDescription></DialogHeader>
      {q.isLoading ? <Loading /> : !r ? <ErrorBox error={q.error} /> : (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3 text-sm"><p><b>Người báo cáo:</b> {r.reporter?.display_name} ({r.reporter?.email})</p><p className="whitespace-pre-wrap rounded border p-2">{r.detail || '(không có chi tiết)'}</p>
            <div className="rounded border bg-muted/40 p-2 text-xs"><p className="mb-1 font-semibold">Đối tượng bị báo cáo</p>{t ? <pre className="max-h-48 overflow-auto whitespace-pre-wrap">{JSON.stringify({ id: t.id, title: t.title, number: t.number, content: t.content, status: t.status, email: t.email, display_name: t.display_name, book_id: t.book_id }, null, 2)}</pre> : 'Đã bị xóa'}</div>
            {r.target_type === 'book' && t?.slug && <Link to={`/books/${t.slug}`} className="text-primary underline" target="_blank">Mở trang truyện</Link>}</div>
          <div className="space-y-3">
            <Field label="Kết quả"><Select value={status} onChange={(e) => setStatus(e.target.value)}><option value="reviewing">Đang xem xét</option><option value="resolved">Đã xử lý (báo cáo đúng)</option><option value="rejected">Bác bỏ</option></Select></Field>
            <Field label="Hành động kèm theo"><Select value={action} onChange={(e) => setAction(e.target.value)}>{Object.entries(ACTIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
            {['mute_user', 'lock_user'].includes(action) && <Field label="Đến ngày" help="Để trống = không thời hạn"><Input type="datetime-local" value={until} onChange={(e) => setUntil(e.target.value)} /></Field>}
            <Field label="Ghi chú / phản hồi"><Textarea value={resolution} onChange={(e) => setResolution(e.target.value)} /></Field>
          </div></div>
      )}
      <DialogFooter><Button variant="outline" onClick={onClose}>Đóng</Button><Button loading={m.isPending} onClick={() => m.mutate()}>Lưu xử lý</Button></DialogFooter></DialogContent></Dialog>
  )
}

function Reports() {
  const [page, setPage] = useState(1)
  const [f, setF] = useState<Record<string, string>>({ status: 'open' })
  const [open, setOpen] = useState<number | null>(null)
  const list = usePaged<Obj>('/admin/moderation/reports', { page, limit: 20, ...f })
  const set = (k: string, v: string) => { setF((s) => ({ ...s, [k]: v })); setPage(1) }
  return (
    <div className="space-y-4">
      <div className="flex gap-2"><Select className="w-44" value={f.status ?? ''} onChange={(e) => set('status', e.target.value)} aria-label="Trạng thái"><option value="">Tất cả</option><option value="open">Chờ xử lý</option><option value="reviewing">Đang xem xét</option><option value="resolved">Đã xử lý</option><option value="rejected">Bác bỏ</option></Select>
        <Select className="w-44" value={f.target_type ?? ''} onChange={(e) => set('target_type', e.target.value)} aria-label="Loại"><option value="">Mọi đối tượng</option>{['book', 'chapter', 'comment', 'user', 'copyright'].map((t) => <option key={t} value={t}>{t === 'copyright' ? 'Tranh chấp bản quyền' : t}</option>)}</Select></div>
      {list.isLoading ? <Loading /> : !list.data?.rows.length ? <Empty text="Không có báo cáo" /> : (
        <div className="rounded-lg border"><Table><TableHeader><TableRow><TableHead>#</TableHead><TableHead>Đối tượng</TableHead><TableHead>Lý do</TableHead><TableHead>Người báo cáo</TableHead><TableHead>Trạng thái</TableHead><TableHead>Thời gian</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>{list.data.rows.map((r) => <TableRow key={r.id}><TableCell>{r.id}</TableCell><TableCell><Badge variant="outline">{r.target_type}</Badge> #{r.target_id}</TableCell><TableCell>{r.reason}</TableCell><TableCell>{r.reporter?.display_name}</TableCell><TableCell><StatusBadge status={r.status} /></TableCell><TableCell className="text-xs">{formatDateTime(r.created_at)}</TableCell>
            <TableCell className="text-right"><Button size="sm" variant={r.status === 'open' ? 'default' : 'outline'} onClick={() => setOpen(r.id)}>{r.status === 'open' ? 'Xử lý' : 'Xem'}</Button></TableCell></TableRow>)}</TableBody></Table></div>
      )}
      <Pager meta={list.data?.meta} onPage={setPage} />
      {open && <HandleDialog id={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

function Comments() {
  const { can } = useAuth()
  const [page, setPage] = useState(1)
  const [f, setF] = useState<Record<string, string>>({})
  const list = usePaged<Obj>('/admin/moderation/comments', { page, limit: 20, ...f })
  const setStatus = useAction((v: { id: number; status: string }) => patch(`/admin/moderation/comments/${v.id}`, { status: v.status }), { success: 'Đã cập nhật' })
  const remove = useAction((id: number) => del(`/admin/moderation/comments/${id}`), { success: 'Đã xóa bình luận' })
  const confirm = useConfirm()
  const set = (k: string, v: string) => { setF((s) => ({ ...s, [k]: v })); setPage(1) }
  return (
    <div className="space-y-4">
      <div className="flex gap-2"><Input className="w-56" placeholder="Tìm nội dung…" value={f.q ?? ''} onChange={(e) => set('q', e.target.value)} />
        <Select className="w-40" value={f.status ?? ''} onChange={(e) => set('status', e.target.value)} aria-label="Trạng thái"><option value="">Mọi trạng thái</option><option value="pending">Chờ duyệt</option><option value="visible">Hiển thị</option><option value="hidden">Đã ẩn</option></Select></div>
      {list.isLoading ? <Loading /> : !list.data?.rows.length ? <Empty text="Không có bình luận" /> : (
        <div className="rounded-lg border"><Table><TableHeader><TableRow><TableHead>Người dùng</TableHead><TableHead>Nội dung</TableHead><TableHead>Trạng thái</TableHead><TableHead>Thời gian</TableHead><TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader>
          <TableBody>{list.data.rows.map((c) => <TableRow key={c.id}><TableCell><Link className="hover:text-primary" to={`/admin/users/${c.user_id}`}>{c.user?.display_name}</Link></TableCell><TableCell className="max-w-md"><p className="line-clamp-2 whitespace-pre-wrap">{c.content}</p></TableCell><TableCell><StatusBadge status={c.status} /></TableCell><TableCell className="text-xs">{formatDateTime(c.created_at)}</TableCell>
            <TableCell className="space-x-1 whitespace-nowrap text-right">{can('moderation.handle') && <>
              {c.status !== 'visible' && <Button size="icon-sm" variant="ghost" aria-label="Duyệt" onClick={() => setStatus.mutate({ id: c.id, status: 'visible' })}><Check /></Button>}
              {c.status !== 'hidden' && <Button size="icon-sm" variant="ghost" aria-label="Ẩn" onClick={() => setStatus.mutate({ id: c.id, status: 'hidden' })}><EyeOff /></Button>}
              <Button size="icon-sm" variant="ghost" aria-label="Xóa" onClick={() => confirm.ask({ title: 'Xóa bình luận?', danger: true, confirmText: 'Xóa', run: () => remove.mutate(c.id) })}><Trash2 /></Button></>}</TableCell></TableRow>)}</TableBody></Table></div>
      )}
      <Pager meta={list.data?.meta} onPage={setPage} />{confirm.node}
    </div>
  )
}

function Ratings() {
  const { can } = useAuth()
  const [page, setPage] = useState(1)
  const list = usePaged<Obj>('/admin/moderation/ratings', { page, limit: 20 })
  const setStatus = useAction((v: { id: number; status: string }) => patch(`/admin/moderation/ratings/${v.id}`, { status: v.status }), { success: 'Đã cập nhật (điểm trung bình được tính lại)' })
  return (
    <div className="space-y-4">
      {list.isLoading ? <Loading /> : !list.data?.rows.length ? <Empty text="Không có đánh giá" /> : (
        <div className="rounded-lg border"><Table><TableHeader><TableRow><TableHead>Người dùng</TableHead><TableHead>Truyện #</TableHead><TableHead>Điểm</TableHead><TableHead>Nhận xét</TableHead><TableHead>Trạng thái</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>{list.data.rows.map((r) => <TableRow key={r.id}><TableCell>{r.user?.display_name}</TableCell><TableCell>{r.book_id}</TableCell><TableCell>{r.score}</TableCell><TableCell className="max-w-sm truncate">{r.review}</TableCell><TableCell><StatusBadge status={r.status} /></TableCell>
            <TableCell className="text-right">{can('moderation.handle') && (r.status === 'visible' ? <Button size="sm" variant="outline" onClick={() => setStatus.mutate({ id: r.id, status: 'hidden' })}>Ẩn</Button> : <Button size="sm" onClick={() => setStatus.mutate({ id: r.id, status: 'visible' })}>Hiện</Button>)}</TableCell></TableRow>)}</TableBody></Table></div>
      )}
      <Pager meta={list.data?.meta} onPage={setPage} />
    </div>
  )
}

export default function ModerationPage() {
  return (
    <div>
      <PageHeader title="Kiểm duyệt nội dung" description="Báo cáo vi phạm, bình luận, đánh giá, từ khóa cấm và tranh chấp bản quyền" />
      <Tabs defaultValue="reports"><TabsList><TabsTrigger value="reports">Báo cáo vi phạm</TabsTrigger><TabsTrigger value="comments">Bình luận</TabsTrigger><TabsTrigger value="ratings">Đánh giá</TabsTrigger><TabsTrigger value="keywords">Từ khóa cấm</TabsTrigger></TabsList>
        <TabsContent value="reports"><Reports /></TabsContent><TabsContent value="comments"><Comments /></TabsContent><TabsContent value="ratings"><Ratings /></TabsContent>
        <TabsContent value="keywords">
          <ResourcePage endpoint="/admin/banned-keywords" restorable={false} dialogTitle="từ khóa" perms={{ create: 'moderation.handle', update: 'moderation.handle', delete: 'moderation.handle' }}
            fields={[{ name: 'keyword', label: 'Từ khóa', type: 'text', required: true }, { name: 'action', label: 'Hành động', type: 'select', required: true, defaultValue: 'flag', options: [{ value: 'flag', label: 'Gắn cờ (chờ duyệt)' }, { value: 'block', label: 'Chặn đăng' }, { value: 'mask', label: 'Che bằng *' }] }, { name: 'is_active', label: 'Đang bật', type: 'switch', defaultValue: true }]}
            columns={[{ header: 'Từ khóa', cell: (r) => <span className="font-mono">{r.keyword}</span> }, { header: 'Hành động', cell: (r) => <Badge variant="outline">{r.action}</Badge> }, { header: 'Trạng thái', cell: (r) => <Badge variant={r.is_active ? 'success' : 'secondary'}>{r.is_active ? 'Bật' : 'Tắt'}</Badge> }]} />
        </TabsContent></Tabs>
    </div>
  )
}
