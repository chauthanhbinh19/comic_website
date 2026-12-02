import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, FileText, Pencil, Plus, RotateCcw, Search, Star, Trash2 } from 'lucide-react'
import { del, patch, post } from '@/lib/api'
import { useAction, usePaged } from '@/lib/hooks'
import { useDebounce } from '@/hooks/use-debounce'
import { useAuth } from '@/auth/auth-context'
import { ACCESS_TYPE, BOOK_STATUS, CONTENT_TYPES, formatDateTime, formatNumber } from '@/lib/format'
import type { Obj } from '@/lib/types'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Pager } from '@/components/ui/pagination'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Empty, ErrorBox, Loading, PageHeader, useConfirm } from '@/components/common'

export default function BooksPage() {
  const { can } = useAuth()
  const nav = useNavigate()
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [f, setF] = useState<Record<string, string>>({})
  const [deleted, setDeleted] = useState(false)
  const dq = useDebounce(q)
  const list = usePaged<Obj>('/admin/books', { page, limit: 20, q: dq, deleted: deleted || undefined, ...f })
  const confirm = useConfirm()
  useEffect(() => setPage(1), [dq, f, deleted])
  const useAct = (path: (id: number) => string, success: string, method: 'post' | 'patch' | 'delete' = 'post') =>
    useAction((v: { id: number; body?: Obj }) => (method === 'delete' ? del(path(v.id)) : method === 'patch' ? patch(path(v.id), v.body) : post(path(v.id))), { success })
  const publish = useAct((id) => `/admin/books/${id}/publish`, 'Đã xuất bản')
  const unpublish = useAct((id) => `/admin/books/${id}/unpublish`, 'Đã ngừng xuất bản')
  const flags = useAct((id) => `/admin/books/${id}/flags`, 'Đã cập nhật', 'patch')
  const remove = useAct((id) => `/admin/books/${id}`, 'Đã xóa truyện (có thể khôi phục)', 'delete')
  const restore = useAct((id) => `/admin/books/${id}/restore`, 'Đã khôi phục')
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }))
  return (
    <div>
      <PageHeader title="Truyện" description="Quản lý toàn bộ truyện, trạng thái xuất bản và nhãn nổi bật" actions={can('book.create') && <Button onClick={() => nav('/admin/books/new')}><Plus />Thêm truyện</Button>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative"><Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" /><Input className="w-56 pl-8" placeholder="Tìm tên truyện…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select className="w-40" value={f.content_type ?? ''} onChange={(e) => set('content_type', e.target.value)} aria-label="Loại"><option value="">Mọi loại</option>{Object.entries(CONTENT_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
        <Select className="w-40" value={f.publish_status ?? ''} onChange={(e) => set('publish_status', e.target.value)} aria-label="Xuất bản"><option value="">Mọi trạng thái xuất bản</option><option value="draft">Nháp</option><option value="scheduled">Hẹn giờ</option><option value="published">Đã xuất bản</option><option value="unpublished">Ngừng xuất bản</option></Select>
        <Select className="w-36" value={f.status ?? ''} onChange={(e) => set('status', e.target.value)} aria-label="Tình trạng"><option value="">Mọi tình trạng</option>{Object.entries(BOOK_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
        <Select className="w-36" value={f.access_type ?? ''} onChange={(e) => set('access_type', e.target.value)} aria-label="Giá"><option value="">Mọi loại giá</option>{Object.entries(ACCESS_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
        <Select className="w-36" value={f.is_featured ?? ''} onChange={(e) => set('is_featured', e.target.value)} aria-label="Nổi bật"><option value="">Nổi bật: tất cả</option><option value="true">Nổi bật</option></Select>
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={deleted} onChange={(e) => setDeleted(e.target.checked)} />Đã xóa</label>
      </div>
      {list.isLoading ? <Loading /> : list.error ? <ErrorBox error={list.error} retry={() => list.refetch()} /> : !list.data?.rows.length ? <Empty text="Không có truyện" /> : (
        <div className={`rounded-lg border ${list.isPlaceholderData ? 'opacity-60' : ''}`}>
          <Table><TableHeader><TableRow><TableHead>Truyện</TableHead><TableHead>Loại</TableHead><TableHead>Xuất bản</TableHead><TableHead>Chương</TableHead><TableHead>Lượt đọc</TableHead><TableHead>Cập nhật</TableHead><TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader>
            <TableBody>{list.data.rows.map((b) => (
              <TableRow key={b.id}>
                <TableCell><div className="flex items-center gap-3">{b.cover_url ? <img src={b.cover_url} alt="" className="h-14 w-10 rounded object-cover" loading="lazy" /> : <div className="h-14 w-10 rounded bg-muted" />}
                  <div className="min-w-0"><Link to={`/admin/books/${b.id}`} className="line-clamp-1 font-medium hover:text-primary">{b.title}</Link><p className="line-clamp-1 text-xs text-muted-foreground">{(b.authors as Obj[] | undefined)?.map((a) => a.name).join(', ')}</p>
                    <div className="mt-1 flex flex-wrap gap-1">{b.is_featured && <Badge variant="info">Nổi bật</Badge>}{b.is_recommended && <Badge variant="info">Đề xuất</Badge>}{b.is_exclusive && <Badge variant="warning">Độc quyền</Badge>}{b.is_hidden && <Badge variant="secondary">Ẩn</Badge>}{b.access_type !== 'free' && <Badge variant="outline">{ACCESS_TYPE[b.access_type]}</Badge>}</div></div></div></TableCell>
                <TableCell>{CONTENT_TYPES[b.content_type]}<p className="text-xs text-muted-foreground">{BOOK_STATUS[b.status]}</p></TableCell>
                <TableCell><StatusBadge status={b.publish_status} /></TableCell><TableCell>{b.chapter_count}</TableCell><TableCell>{formatNumber(b.view_count)}</TableCell><TableCell className="whitespace-nowrap text-xs">{formatDateTime(b.updated_at)}</TableCell>
                <TableCell className="whitespace-nowrap text-right">
                  {b.deleted_at ? (can('book.delete') && <Button size="icon-sm" variant="ghost" aria-label="Khôi phục" onClick={() => restore.mutate({ id: b.id })}><RotateCcw /></Button>) : (<>
                    <Link to={`/admin/books/${b.id}/chapters`} className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })} aria-label="Quản lý chương" title="Quản lý chương"><FileText /></Link>
                    {can('book.update') && <><Link to={`/admin/books/${b.id}`} className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })} aria-label="Sửa"><Pencil /></Link>
                      <Button size="icon-sm" variant="ghost" aria-label="Nổi bật" title="Bật/tắt nổi bật" onClick={() => flags.mutate({ id: b.id, body: { is_featured: !b.is_featured } })}><Star className={b.is_featured ? 'fill-amber-400 text-amber-400' : ''} /></Button>
                      <Button size="icon-sm" variant="ghost" aria-label="Ẩn/hiện" title="Ẩn/hiện" onClick={() => flags.mutate({ id: b.id, body: { is_hidden: !b.is_hidden } })}>{b.is_hidden ? <EyeOff /> : <Eye />}</Button></>}
                    {can('book.publish') && (b.publish_status === 'published' ? <Button size="sm" variant="outline" onClick={() => unpublish.mutate({ id: b.id })}>Ngừng</Button> : <Button size="sm" onClick={() => publish.mutate({ id: b.id })}>Xuất bản</Button>)}
                    {can('book.delete') && <Button size="icon-sm" variant="ghost" aria-label="Xóa" onClick={() => confirm.ask({ title: `Xóa “${b.title}”?`, description: 'Các chương cũng bị ẩn. Có thể khôi phục từ bộ lọc “Đã xóa”.', danger: true, confirmText: 'Xóa', run: () => remove.mutate({ id: b.id }) })}><Trash2 /></Button>}
                  </>)}
                </TableCell>
              </TableRow>
            ))}</TableBody></Table>
        </div>
      )}
      <div className="mt-3"><Pager meta={list.data?.meta} onPage={setPage} /></div>
      {confirm.node}
    </div>
  )
}
