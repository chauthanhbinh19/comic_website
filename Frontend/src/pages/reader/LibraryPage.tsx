import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark as BookmarkIcon, Heart, Trash2 } from 'lucide-react'
import { del, put } from '@/lib/api'
import { useAction, usePaged } from '@/lib/hooks'
import { formatDateTime, formatMoney, timeAgo } from '@/lib/format'
import type { Obj } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Pager } from '@/components/ui/pagination'
import { Empty, ErrorBox, Loading, PageHeader, useConfirm } from '@/components/common'
import { Input } from '@/components/ui/input'
import { useDebounce } from '@/hooks/use-debounce'
import { Badge } from '@/components/ui/badge'

const SHELVES: Record<string, string> = { reading: 'Đang đọc', plan: 'Muốn đọc', completed: 'Đã đọc xong', paused: 'Tạm dừng', dropped: 'Bỏ dở' }

function Shelf({ filter }: { filter: Obj }) {
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const dq = useDebounce(q)
  const list = usePaged<Obj>('/me/library', { page, limit: 20, q: dq, ...filter })
  const upd = useAction((v: { bookId: number; patch: Obj }) => put(`/me/library/${v.bookId}`, v.patch), { success: 'Đã cập nhật' })
  const rem = useAction((bookId: number) => del(`/me/library/${bookId}`), { success: 'Đã xóa khỏi thư viện' })
  const confirm = useConfirm()
  return (
    <div className="space-y-4">
      <Input placeholder="Tìm trong thư viện…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} className="max-w-xs" />
      {list.isLoading ? <Loading /> : list.error ? <ErrorBox error={list.error} retry={() => list.refetch()} /> : !list.data?.rows.length ? <Empty text="Chưa có truyện nào ở đây"><Link to="/search" className="text-primary underline">Khám phá truyện</Link></Empty> : (
        <ul className="divide-y rounded-lg border">{list.data.rows.map((it) => (
          <li key={it.id} className="flex gap-3 p-3">
            <Link to={`/books/${it.book.slug}`} className="shrink-0">{it.book.cover_url ? <img src={it.book.cover_url} alt="" loading="lazy" className="h-24 w-16 rounded object-cover" /> : <div className="h-24 w-16 rounded bg-muted" />}</Link>
            <div className="min-w-0 flex-1 space-y-1.5">
              <Link to={`/books/${it.book.slug}`} className="line-clamp-1 font-medium hover:text-primary">{it.book.title}</Link>
              <p className="text-xs text-muted-foreground">{it.book.chapter_count} chương · cập nhật {timeAgo(it.book.last_chapter_at)}{it.last_read_at ? ` · đọc ${timeAgo(it.last_read_at)}` : ''}</p>
              <div className="flex flex-wrap items-center gap-2">
                {it.last_chapter && <Link to={`/books/${it.book.slug}/chapters/${it.last_chapter.number}`} className="text-xs text-primary hover:underline">Đọc tiếp chương {it.last_chapter.number}</Link>}
                <Select className="h-8 w-36 text-xs" value={it.shelf} onChange={(e) => upd.mutate({ bookId: it.book_id, patch: { shelf: e.target.value } })} aria-label="Kệ sách">{Object.entries(SHELVES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
                <Button size="icon-sm" variant="ghost" aria-label="Theo dõi" onClick={() => upd.mutate({ bookId: it.book_id, patch: { is_following: !it.is_following } })}><BookmarkIcon className={it.is_following ? 'fill-current text-primary' : ''} /></Button>
                <Button size="icon-sm" variant="ghost" aria-label="Yêu thích" onClick={() => upd.mutate({ bookId: it.book_id, patch: { is_favorite: !it.is_favorite } })}><Heart className={it.is_favorite ? 'fill-current text-rose-500' : ''} /></Button>
                <Button size="icon-sm" variant="ghost" aria-label="Xóa" onClick={() => confirm.ask({ title: `Xóa “${it.book.title}” khỏi thư viện?`, danger: true, confirmText: 'Xóa', run: () => rem.mutate(it.book_id) })}><Trash2 /></Button>
              </div>
            </div>
          </li>
        ))}</ul>
      )}
      <Pager meta={list.data?.meta} onPage={setPage} />
      {confirm.node}
    </div>
  )
}

function History() {
  const [page, setPage] = useState(1)
  const q = usePaged<Obj>('/me/history', { page, limit: 30 })
  const clear = useAction(() => del('/me/history'), { success: 'Đã xóa lịch sử đọc' })
  const confirm = useConfirm()
  return (
    <div className="space-y-4">
      <div className="flex justify-end"><Button variant="outline" size="sm" disabled={!q.data?.rows.length} onClick={() => confirm.ask({ title: 'Xóa toàn bộ lịch sử đọc?', danger: true, confirmText: 'Xóa', run: () => clear.mutate() })}><Trash2 />Xóa lịch sử</Button></div>
      {q.isLoading ? <Loading /> : !q.data?.rows.length ? <Empty text="Chưa có lịch sử đọc" /> : (
        <ul className="divide-y rounded-lg border">{q.data.rows.map((h) => (
          <li key={h.id}><Link to={`/books/${h.book.slug}/chapters/${h.chapter.number}`} className="flex items-center gap-3 p-3 text-sm hover:bg-accent">
            {h.book.cover_url && <img src={h.book.cover_url} alt="" loading="lazy" className="h-12 w-9 rounded object-cover" />}
            <div className="min-w-0 flex-1"><p className="line-clamp-1 font-medium">{h.book.title}</p><p className="text-xs text-muted-foreground">Chương {h.chapter.number}{h.chapter.title ? `: ${h.chapter.title}` : ''}</p></div>
            <span className="text-xs text-muted-foreground">{formatDateTime(h.created_at)}</span></Link></li>
        ))}</ul>
      )}
      <Pager meta={q.data?.meta} onPage={setPage} />
      {confirm.node}
    </div>
  )
}

function Bookmarks() {
  const q = usePaged<Obj>('/me/bookmarks')
  const rem = useAction((id: number) => del(`/me/bookmarks/${id}`), { success: 'Đã xóa bookmark' })
  return q.isLoading ? <Loading /> : !q.data?.rows.length ? <Empty text="Chưa có bookmark. Nhấn biểu tượng đánh dấu khi đang đọc." /> : (
    <ul className="divide-y rounded-lg border">{q.data.rows.map((b) => (
      <li key={b.id} className="flex items-center gap-3 p-3 text-sm">
        <Link to={`/books/${b.book.slug}/chapters/${b.chapter.number}`} className="min-w-0 flex-1 hover:text-primary"><p className="line-clamp-1 font-medium">{b.book.title}</p><p className="text-xs text-muted-foreground">Chương {b.chapter.number}{b.note ? ` · ${b.note}` : ''} · {formatDateTime(b.created_at)}</p></Link>
        <Button size="icon-sm" variant="ghost" aria-label="Xóa bookmark" onClick={() => rem.mutate(b.id)}><Trash2 /></Button>
      </li>
    ))}</ul>
  )
}

function Purchases() {
  const [page, setPage] = useState(1)
  const q = usePaged<Obj>('/me/purchases', { page, limit: 30 })
  return (
    <div className="space-y-4">
      {q.isLoading ? <Loading /> : !q.data?.rows.length ? <Empty text="Bạn chưa mở khóa chương nào" /> : (
        <ul className="divide-y rounded-lg border">{q.data.rows.map((p) => (
          <li key={p.id}><Link to={`/books/${p.book.slug}/chapters/${p.chapter.number}`} className="flex items-center gap-3 p-3 text-sm hover:bg-accent">
            <div className="min-w-0 flex-1"><p className="line-clamp-1 font-medium">{p.book.title}</p><p className="text-xs text-muted-foreground">Chương {p.chapter.number} · {formatDateTime(p.created_at)}</p></div>
            <Badge variant="secondary">{p.source === 'membership_unlock' ? 'Lượt miễn phí' : formatMoney(p.price_paid)}</Badge></Link></li>
        ))}</ul>
      )}
      <Pager meta={q.data?.meta} onPage={setPage} />
    </div>
  )
}

export default function LibraryPage() {
  return (
    <div>
      <PageHeader title="Thư viện của tôi" />
      <Tabs defaultValue="reading">
        <TabsList>
          {Object.entries(SHELVES).map(([k, v]) => <TabsTrigger key={k} value={k}>{v}</TabsTrigger>)}
          <TabsTrigger value="following">Theo dõi</TabsTrigger><TabsTrigger value="favorite">Yêu thích</TabsTrigger>
          <TabsTrigger value="history">Lịch sử</TabsTrigger><TabsTrigger value="bookmarks">Bookmark</TabsTrigger><TabsTrigger value="purchases">Đã mở khóa</TabsTrigger>
        </TabsList>
        {Object.keys(SHELVES).map((k) => <TabsContent key={k} value={k}><Shelf filter={{ shelf: k }} /></TabsContent>)}
        <TabsContent value="following"><Shelf filter={{ following: true }} /></TabsContent>
        <TabsContent value="favorite"><Shelf filter={{ favorite: true }} /></TabsContent>
        <TabsContent value="history"><History /></TabsContent>
        <TabsContent value="bookmarks"><Bookmarks /></TabsContent>
        <TabsContent value="purchases"><Purchases /></TabsContent>
      </Tabs>
    </div>
  )
}
