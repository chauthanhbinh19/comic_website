import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowDownUp, BookOpen, Bookmark, Crown, Eye, Flag, Heart, Lock, Share2, Star, Unlock } from 'lucide-react'
import { useAuth } from '@/auth/auth-context'
import { del, put } from '@/lib/api'
import { useAction, useGet, usePaged } from '@/lib/hooks'
import { toast } from '@/lib/toast'
import { ACCESS_TYPE, BOOK_STATUS, CONTENT_TYPES, formatDate, formatMoney, formatNumber, timeAgo } from '@/lib/format'
import type { Book, ChapterItem, Obj } from '@/lib/types'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Pager } from '@/components/ui/pagination'
import { Comments } from '@/components/Comments'
import { ReportDialog } from '@/components/ReportDialog'
import { BookRail } from '@/components/BookCard'
import { Empty, ErrorBox, Loading } from '@/components/common'
import { cn } from '@/lib/utils'

const SHELVES: Record<string, string> = { reading: 'Đang đọc', plan: 'Muốn đọc', completed: 'Đã đọc xong', paused: 'Tạm dừng', dropped: 'Bỏ dở' }

function ChapterList({ slug }: { slug: string }) {
  const [page, setPage] = useState(1)
  const [order, setOrder] = useState<'asc' | 'desc'>('asc')
  const q = usePaged<ChapterItem>(`/books/${slug}/chapters`, { page, limit: 100, order })
  return (
    <div className="space-y-3">
      <div className="flex justify-between">
        <p className="text-sm text-muted-foreground">{q.data?.meta.total ?? 0} chương</p>
        <Button variant="outline" size="sm" onClick={() => { setOrder((o) => (o === 'asc' ? 'desc' : 'asc')); setPage(1) }}><ArrowDownUp />{order === 'asc' ? 'Cũ → mới' : 'Mới → cũ'}</Button>
      </div>
      {q.isLoading ? <Loading rows={6} /> : q.error ? <ErrorBox error={q.error} retry={() => q.refetch()} /> : !q.data?.rows.length ? <Empty text="Truyện chưa có chương nào" /> : (
        <ul className="grid gap-x-6 sm:grid-cols-2">
          {q.data.rows.map((c) => (
            <li key={c.id}>
              <Link to={`/books/${slug}/chapters/${c.number}`} className={cn('flex items-center gap-2 border-b py-2.5 text-sm hover:text-primary', c.read && 'text-muted-foreground')}>
                <span className="w-12 shrink-0 text-xs text-muted-foreground">#{c.number}</span>
                <span className="line-clamp-1 flex-1">{c.title || `Chương ${c.number}`}</span>
                {c.locked ? <span className="inline-flex items-center gap-1 text-xs text-amber-600"><Lock className="size-3" />{c.access_type === 'paid' ? formatMoney(c.price) : 'VIP'}</span> : c.access_type !== 'free' ? <Unlock className="size-3 text-emerald-600" /> : null}
                <span className="hidden text-xs text-muted-foreground sm:inline">{timeAgo(c.published_at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pager meta={q.data?.meta} onPage={setPage} />
    </div>
  )
}

function Ratings({ book, slug, mine }: { book: Book; slug: string; mine?: Obj | null }) {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const [score, setScore] = useState<number>(mine?.score ?? 0)
  const [review, setReview] = useState<string>(mine?.review ?? '')
  const q = usePaged<Obj>(`/books/${slug}/ratings`, { page, limit: 10 })
  const dist = (q.data?.meta.distribution ?? {}) as Record<string, number>
  const total = Object.values(dist).reduce((a, b) => a + b, 0) || 1
  const save = useAction(() => put(`/books/${book.id}/rating`, { score, review: review || undefined }), { success: 'Đã lưu đánh giá' })
  const remove = useAction(() => del(`/books/${book.id}/rating`), { success: 'Đã xóa đánh giá', onDone: () => { setScore(0); setReview('') } })
  return (
    <div className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-[10rem_1fr]">
        <div className="text-center"><p className="text-4xl font-bold">{Number(book.rating_avg).toFixed(1)}</p><p className="text-xs text-muted-foreground">/ 10 · {book.rating_count} đánh giá</p></div>
        <div className="space-y-1">{[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((s) => (
          <div key={s} className="flex items-center gap-2 text-xs"><span className="w-4 text-right">{s}</span><div className="h-1.5 flex-1 rounded-full bg-muted"><div className="h-1.5 rounded-full bg-amber-400" style={{ width: `${((dist[s] ?? 0) / total) * 100}%` }} /></div><span className="w-6 text-muted-foreground">{dist[s] ?? 0}</span></div>
        ))}</div>
      </div>
      {user ? (
        <div className="space-y-3 rounded-lg border p-4">
          <p className="text-sm font-medium">{mine ? 'Đánh giá của bạn' : 'Đánh giá truyện này'}</p>
          <div className="flex flex-wrap gap-1">{Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <button key={n} onClick={() => setScore(n)} aria-label={`${n} điểm`} className={cn('size-8 rounded-md border text-sm', score === n ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-accent')}>{n}</button>
          ))}</div>
          <Textarea placeholder="Nhận xét (không bắt buộc)" value={review} maxLength={5000} onChange={(e) => setReview(e.target.value)} />
          <div className="flex gap-2"><Button disabled={!score} loading={save.isPending} onClick={() => save.mutate()}>Gửi đánh giá</Button>{mine && <Button variant="outline" onClick={() => remove.mutate()}>Xóa</Button>}</div>
        </div>
      ) : <p className="text-sm text-muted-foreground"><Link to="/login" className="text-primary underline">Đăng nhập</Link> để đánh giá.</p>}
      {q.isLoading ? <Loading /> : !q.data?.rows.length ? <Empty text="Chưa có nhận xét" /> : (
        <ul className="space-y-4">{q.data.rows.filter((r) => r.review).map((r) => (
          <li key={r.id} className="border-b pb-3 text-sm"><p className="mb-1 flex items-center gap-2"><span className="font-medium">{r.user?.display_name}</span><Badge variant="warning"><Star className="size-3" />{r.score}</Badge><span className="text-xs text-muted-foreground">{timeAgo(r.created_at)}</span></p><p className="whitespace-pre-wrap">{r.review}</p></li>
        ))}</ul>
      )}
      <Pager meta={q.data?.meta} onPage={setPage} />
    </div>
  )
}

export default function BookPage() {
  const { slug = '' } = useParams()
  const { user } = useAuth()
  const q = useGet<Obj>(`/books/${slug}`)
  const similar = useGet<Book[]>(`/books/${slug}/similar`)
  const [report, setReport] = useState(false)
  const lib = useAction((patch: Obj) => put(`/me/library/${q.data?.id}`, patch), { success: 'Đã cập nhật thư viện' })
  const unlib = useAction(() => del(`/me/library/${q.data?.id}`), { success: 'Đã xóa khỏi thư viện' })

  if (q.isLoading) return <div className="grid gap-6 md:grid-cols-[14rem_1fr]"><Skeleton className="aspect-[3/4]" /><div className="space-y-3"><Skeleton className="h-8 w-2/3" /><Skeleton className="h-24" /></div></div>
  if (q.error || !q.data) return <ErrorBox error={q.error} retry={() => q.refetch()} />
  const b = q.data as Book & Obj
  const me = b.me as Obj | undefined
  const item = me?.library as Obj | null | undefined
  const cont = me?.continue_from as Obj | null | undefined
  const firstNo = (b.first_chapter as Obj | null)?.number
  const readHref = cont?.chapter ? `/books/${b.slug}/chapters/${cont.chapter.number}` : firstNo !== undefined ? `/books/${b.slug}/chapters/${firstNo}` : null
  const needLogin = () => { if (!user) { toast.info('Vui lòng đăng nhập'); return true } return false }
  const share = async () => {
    const url = window.location.href
    if (navigator.share) { try { await navigator.share({ title: b.title, url }) } catch { /* cancelled */ } } else { await navigator.clipboard.writeText(url); toast.success('Đã sao chép liên kết') }
  }
  return (
    <div className="space-y-8">
      <div className="grid gap-6 md:grid-cols-[14rem_1fr]">
        <div className="mx-auto w-48 md:w-full">
          <div className="aspect-[3/4] overflow-hidden rounded-xl border bg-muted shadow-md">{b.cover_url ? <img src={b.cover_url} alt={b.title} className="size-full object-cover" /> : <div className="flex size-full items-center justify-center p-4 text-center text-sm">{b.title}</div>}</div>
        </div>
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="secondary">{CONTENT_TYPES[b.content_type] ?? b.content_type}</Badge><Badge variant={b.status === 'completed' ? 'success' : 'info'}>{BOOK_STATUS[b.status] ?? b.status}</Badge>
              {b.is_exclusive && <Badge variant="warning"><Crown className="size-3" />Độc quyền</Badge>}{b.access_type !== 'free' && <Badge variant="outline">{ACCESS_TYPE[b.access_type]}</Badge>}{b.age_rating !== 'all' && <Badge variant="destructive">{b.age_rating}+</Badge>}
            </div>
            <h1 className="text-2xl font-bold leading-tight sm:text-3xl">{b.title}</h1>
            {b.original_title && <p className="text-sm text-muted-foreground">{b.original_title}</p>}
            {(b.alt_titles as Obj[] | undefined)?.length ? <p className="text-xs text-muted-foreground">Tên khác: {(b.alt_titles as Obj[]).map((a) => a.title).join(' · ')}</p> : null}
            <p className="text-sm">{(b.authors ?? []).map((a, i) => <span key={`${a.id}${a.role}`}>{i > 0 && ', '}<Link to={`/authors/${a.slug}`} className="hover:text-primary hover:underline">{a.name}</Link>{a.role && a.role !== 'author' && <span className="text-xs text-muted-foreground"> ({a.role})</span>}</span>)}</p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1"><Eye className="size-4" />{formatNumber(b.view_count)} lượt đọc</span>
            <span className="inline-flex items-center gap-1"><Heart className="size-4" />{formatNumber(b.favorite_count)} yêu thích</span>
            <span className="inline-flex items-center gap-1"><Star className="size-4 fill-amber-400 text-amber-400" />{Number(b.rating_avg).toFixed(1)} ({b.rating_count})</span>
            <span>{b.chapter_count} chương</span><span>Cập nhật {timeAgo(b.last_chapter_at)}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(b.categories as Obj[] | undefined)?.map((c) => <Link key={c.id} to={`/search?category_ids=${c.id}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>{c.name}</Link>)}
            {(b.tags as Obj[] | undefined)?.map((t) => <Link key={t.id} to={`/search?tag_ids=${t.id}`} className="rounded-full bg-muted px-2.5 py-1 text-xs hover:bg-accent">#{t.name}</Link>)}
          </div>
          <div className="flex flex-wrap gap-2">
            {readHref ? <Link to={readHref} className={buttonVariants({ size: 'lg' })}><BookOpen />{cont?.chapter ? `Đọc tiếp chương ${cont.chapter.number}` : 'Đọc ngay'}</Link> : <Button size="lg" disabled>Chưa có chương</Button>}
            <Button variant={item?.is_following ? 'secondary' : 'outline'} size="lg" loading={lib.isPending} onClick={() => !needLogin() && lib.mutate({ is_following: !item?.is_following })}><Bookmark className={item?.is_following ? 'fill-current' : ''} />{item?.is_following ? 'Đang theo dõi' : 'Theo dõi'}</Button>
            <Button variant={item?.is_favorite ? 'secondary' : 'outline'} size="lg" onClick={() => !needLogin() && lib.mutate({ is_favorite: !item?.is_favorite })}><Heart className={item?.is_favorite ? 'fill-current text-rose-500' : ''} />Yêu thích</Button>
            <Button variant="ghost" size="lg" onClick={() => void share()}><Share2 />Chia sẻ</Button>
            {user && <Button variant="ghost" size="lg" onClick={() => setReport(true)}><Flag />Báo cáo</Button>}
          </div>
          {user && (
            <div className="flex max-w-xs items-center gap-2"><Select value={item?.shelf ?? ''} onChange={(e) => e.target.value ? lib.mutate({ shelf: e.target.value }) : unlib.mutate()} aria-label="Tủ sách">
              <option value="">{item ? 'Gỡ khỏi thư viện' : 'Thêm vào thư viện…'}</option>{Object.entries(SHELVES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></div>
          )}
        </div>
      </div>
      {b.description && <section><h2 className="mb-2 font-semibold">Giới thiệu</h2><p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{b.description}</p></section>}
      {(b.is_exclusive || b.access_type !== 'free') && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
          <span><Crown className="mr-1 inline size-4 text-amber-500" />{b.is_exclusive ? 'Truyện độc quyền dành cho thành viên. ' : 'Một số chương cần trả phí hoặc có Membership. '}{(b.chapter_counts as Obj | undefined)?.free ? `${b.chapter_counts.free} chương đọc miễn phí.` : ''}</span>
          <Link to="/membership" className={buttonVariants({ size: 'sm' })}>Xem gói Membership</Link>
        </div>
      )}
      <Tabs defaultValue="chapters">
        <TabsList><TabsTrigger value="chapters">Danh sách chương</TabsTrigger><TabsTrigger value="ratings">Đánh giá</TabsTrigger><TabsTrigger value="comments">Bình luận</TabsTrigger></TabsList>
        <TabsContent value="chapters"><ChapterList slug={b.slug} /></TabsContent>
        <TabsContent value="ratings"><Ratings book={b} slug={b.slug} mine={me?.rating as Obj | null | undefined} /></TabsContent>
        <TabsContent value="comments"><Comments bookId={b.id} bookSlug={b.slug} /></TabsContent>
      </Tabs>
      <BookRail title="Có thể bạn thích" books={similar.data} />
      <p className="text-xs text-muted-foreground">{b.copyright_info ? `Bản quyền: ${b.copyright_info}` : null}{b.released_at ? ` · Phát hành ${formatDate(b.released_at)}` : null}</p>
      <ReportDialog open={report} onClose={() => setReport(false)} targetType="book" targetId={b.id} />
    </div>
  )
}
