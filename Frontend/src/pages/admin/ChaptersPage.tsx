import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, GripVertical, ListOrdered, ListPlus, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { del, post, put } from '@/lib/api'
import { useAction, useGet, usePaged } from '@/lib/hooks'
import { useAuth } from '@/auth/auth-context'
import { ACCESS_TYPE, formatDateTime, formatMoney, formatNumber } from '@/lib/format'
import type { Obj } from '@/lib/types'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Pager } from '@/components/ui/pagination'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { Empty, ErrorBox, Loading, PageHeader, useConfirm } from '@/components/common'

function BulkDialog({ bookId, onClose }: { bookId: string; onClose: () => void }) {
  const [text, setText] = useState('')
  const parsed = text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const [number, title, access, price] = l.split('|').map((s) => s.trim())
    return { number: Number(number), title: title || undefined, access_type: (access || 'free') as string, price: price ? Number(price) : undefined }
  })
  const bad = parsed.some((p) => !Number.isFinite(p.number) || !['free', 'paid', 'membership'].includes(p.access_type) || (p.access_type === 'paid' && !(p.price && p.price > 0)))
  const m = useAction(() => post(`/admin/books/${bookId}/chapters/bulk`, { chapters: parsed }), { success: 'Đã tạo các chương nháp', onDone: onClose })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent><DialogHeader><DialogTitle>Tạo nhiều chương</DialogTitle><DialogDescription>Mỗi dòng một chương: <code>số | tên chương | free/paid/membership | giá</code>. Nội dung thêm sau trong trình soạn thảo.</DialogDescription></DialogHeader>
        <Textarea rows={10} className="font-mono text-xs" placeholder={'1 | Khởi đầu | free\n2 | Gặp gỡ | free\n3 | Bí mật | paid | 1000'} value={text} onChange={(e) => setText(e.target.value)} />
        <p className="text-xs text-muted-foreground">{parsed.length} chương{bad && <span className="text-destructive"> · có dòng không hợp lệ (chương trả phí cần giá &gt; 0)</span>}</p>
        <DialogFooter><Button variant="outline" onClick={onClose}>Hủy</Button><Button loading={m.isPending} disabled={!parsed.length || bad} onClick={() => m.mutate()}>Tạo {parsed.length} chương</Button></DialogFooter></DialogContent>
    </Dialog>
  )
}

// drag & drop ordering of the chapters on the current page
function ReorderDialog({ bookId, rows, onClose }: { bookId: string; rows: Obj[]; onClose: () => void }) {
  const [items, setItems] = useState(rows)
  const [drag, setDrag] = useState<number | null>(null)
  const orders = rows.map((r) => Number(r.sort_order)).sort((a, b) => a - b)
  const m = useAction(() => put(`/admin/books/${bookId}/chapters/order`, { items: items.map((c, i) => ({ id: c.id, sort_order: orders[i] })) }), { success: 'Đã lưu thứ tự', onDone: onClose })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent><DialogHeader><DialogTitle>Sắp xếp thứ tự chương</DialogTitle><DialogDescription>Kéo thả để đổi vị trí (áp dụng cho các chương trong trang hiện tại).</DialogDescription></DialogHeader>
        <ul className="max-h-[55vh] space-y-1 overflow-y-auto">{items.map((c, i) => (
          <li key={c.id} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()}
            onDrop={() => { if (drag === null || drag === i) return; setItems((s) => { const n = [...s]; const [x] = n.splice(drag, 1); n.splice(i, 0, x); return n }); setDrag(null) }}
            className="flex cursor-grab items-center gap-2 rounded border bg-card px-2 py-1.5 text-sm active:cursor-grabbing"><GripVertical className="size-4 text-muted-foreground" /><span className="w-12 text-xs text-muted-foreground">#{c.number}</span><span className="truncate">{c.title || `Chương ${c.number}`}</span></li>
        ))}</ul>
        <DialogFooter><Button variant="outline" onClick={onClose}>Hủy</Button><Button loading={m.isPending} onClick={() => m.mutate()}>Lưu thứ tự</Button></DialogFooter></DialogContent>
    </Dialog>
  )
}

export default function ChaptersPage() {
  const { id = '' } = useParams()
  const { can } = useAuth()
  const book = useGet<Obj>(`/admin/books/${id}`)
  const [page, setPage] = useState(1)
  const [f, setF] = useState<Record<string, string>>({})
  const [deleted, setDeleted] = useState(false)
  const [sel, setSel] = useState<number[]>([])
  const [bulk, setBulk] = useState(false)
  const [order, setOrder] = useState(false)
  const list = usePaged<Obj>(`/admin/books/${id}/chapters`, { page, limit: 50, deleted: deleted || undefined, ...f })
  const confirm = useConfirm()
  useEffect(() => { setPage(1); setSel([]) }, [f, deleted])
  const publish = useAction((cid: number) => post(`/admin/chapters/${cid}/publish`), { success: 'Đã xuất bản chương' })
  const unpublish = useAction((cid: number) => post(`/admin/chapters/${cid}/unpublish`), { success: 'Đã ẩn chương' })
  const remove = useAction((cid: number) => del(`/admin/chapters/${cid}`), { success: 'Đã xóa chương' })
  const restore = useAction((cid: number) => post(`/admin/chapters/${cid}/restore`), { success: 'Đã khôi phục' })
  const bulkPublish = useAction(async () => { for (const cid of sel) await post(`/admin/chapters/${cid}/publish`) }, { success: 'Đã xuất bản các chương đã chọn', onDone: () => setSel([]) })
  const bulkDelete = useAction(async () => { for (const cid of sel) await del(`/admin/chapters/${cid}`) }, { success: 'Đã xóa các chương đã chọn', onDone: () => setSel([]) })
  const rows = list.data?.rows ?? []
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }))
  return (
    <div>
      <PageHeader title={<span className="flex items-center gap-2"><Link to="/admin/books" aria-label="Quay lại" className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}><ArrowLeft /></Link>Chương: {book.data?.title ?? '…'}</span>}
        description={book.data && `${book.data.chapter_count} chương đã xuất bản · định dạng ${book.data.chapter_format}`}
        actions={<>
          {can('chapter.update') && <Button variant="outline" onClick={() => setOrder(true)} disabled={!rows.length}><ListOrdered />Sắp xếp</Button>}
          {can('chapter.create') && <><Button variant="outline" onClick={() => setBulk(true)}><ListPlus />Tạo nhiều</Button><Link to={`/admin/books/${id}/chapters/new`} className={buttonVariants({})}><Plus />Thêm chương</Link></>}
        </>} />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input className="w-52" placeholder="Tìm theo tên chương…" value={f.q ?? ''} onChange={(e) => set('q', e.target.value)} />
        <Select className="w-40" value={f.status ?? ''} onChange={(e) => set('status', e.target.value)} aria-label="Trạng thái"><option value="">Mọi trạng thái</option><option value="draft">Nháp</option><option value="scheduled">Hẹn giờ</option><option value="published">Đã xuất bản</option><option value="hidden">Đang ẩn</option></Select>
        <Select className="w-40" value={f.access_type ?? ''} onChange={(e) => set('access_type', e.target.value)} aria-label="Hình thức"><option value="">Mọi hình thức</option>{Object.entries(ACCESS_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={f.reported === 'true'} onChange={(e) => set('reported', e.target.checked ? 'true' : '')} />Bị báo cáo</label>
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={deleted} onChange={(e) => setDeleted(e.target.checked)} />Đã xóa</label>
        {sel.length > 0 && <div className="ml-auto flex items-center gap-2 text-sm">{sel.length} đã chọn{can('chapter.publish') && <Button size="sm" onClick={() => bulkPublish.mutate()} loading={bulkPublish.isPending}>Xuất bản</Button>}
          {can('chapter.delete') && <Button size="sm" variant="destructive" onClick={() => confirm.ask({ title: `Xóa ${sel.length} chương?`, danger: true, confirmText: 'Xóa', run: () => bulkDelete.mutate() })}>Xóa</Button>}</div>}
      </div>
      {list.isLoading ? <Loading /> : list.error ? <ErrorBox error={list.error} retry={() => list.refetch()} /> : !rows.length ? <Empty text="Chưa có chương nào" /> : (
        <div className="rounded-lg border"><Table><TableHeader><TableRow><TableHead className="w-8"><Checkbox checked={sel.length === rows.length} onChange={(e) => setSel(e.target.checked ? rows.map((r) => r.id) : [])} aria-label="Chọn tất cả" /></TableHead><TableHead>#</TableHead><TableHead>Tên chương</TableHead><TableHead>Quyền đọc</TableHead><TableHead>Trạng thái</TableHead><TableHead>Nội dung</TableHead><TableHead>Lượt đọc</TableHead><TableHead>Xuất bản</TableHead><TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader>
          <TableBody>{rows.map((c) => (
            <TableRow key={c.id}>
              <TableCell><Checkbox checked={sel.includes(c.id)} onChange={(e) => setSel((s) => (e.target.checked ? [...s, c.id] : s.filter((x) => x !== c.id)))} aria-label={`Chọn chương ${c.number}`} /></TableCell>
              <TableCell className="font-medium">{c.number}</TableCell>
              <TableCell><Link to={`/admin/chapters/${c.id}`} className="line-clamp-1 hover:text-primary">{c.title || <span className="text-muted-foreground">(không tên)</span>}</Link>{c.is_reported && <Badge variant="destructive">Bị báo cáo</Badge>}</TableCell>
              <TableCell><Badge variant="outline">{ACCESS_TYPE[c.access_type]}</Badge>{c.access_type === 'paid' && <span className="ml-1 text-xs">{formatMoney(c.price)}</span>}{c.access_type === 'membership' && c.required_tier > 0 && <span className="ml-1 text-xs">cấp {c.required_tier}+</span>}</TableCell>
              <TableCell><StatusBadge status={c.status} />{c.status === 'scheduled' && <p className="text-xs text-muted-foreground">{formatDateTime(c.publish_at)}</p>}</TableCell>
              <TableCell className="text-xs text-muted-foreground">{c.word_count ? `${formatNumber(c.word_count)} từ` : ''}{c.page_count ? ` ${c.page_count} trang` : ''}</TableCell>
              <TableCell>{formatNumber(c.view_count)}</TableCell><TableCell className="whitespace-nowrap text-xs">{formatDateTime(c.published_at)}</TableCell>
              <TableCell className="whitespace-nowrap text-right">
                {c.deleted_at ? <Button size="icon-sm" variant="ghost" aria-label="Khôi phục" onClick={() => restore.mutate(c.id)}><RotateCcw /></Button> : (<>
                  <Link to={`/admin/chapters/${c.id}`} className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })} aria-label="Sửa"><Pencil /></Link>
                  {can('chapter.publish') && (c.status === 'published' ? <Button size="sm" variant="outline" onClick={() => unpublish.mutate(c.id)}>Ẩn</Button> : <Button size="sm" onClick={() => publish.mutate(c.id)}>Xuất bản</Button>)}
                  {can('chapter.delete') && <Button size="icon-sm" variant="ghost" aria-label="Xóa" onClick={() => confirm.ask({ title: `Xóa chương ${c.number}?`, danger: true, confirmText: 'Xóa', run: () => remove.mutate(c.id) })}><Trash2 /></Button>}
                </>)}</TableCell>
            </TableRow>
          ))}</TableBody></Table></div>
      )}
      <div className="mt-3"><Pager meta={list.data?.meta} onPage={setPage} /></div>
      {confirm.node}
      {bulk && <BulkDialog bookId={id} onClose={() => setBulk(false)} />}
      {order && <ReorderDialog bookId={id} rows={rows} onClose={() => setOrder(false)} />}
    </div>
  )
}
