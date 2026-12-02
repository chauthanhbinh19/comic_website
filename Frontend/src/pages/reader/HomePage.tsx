import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Crown, Sparkles, Timer } from 'lucide-react'
import { useAuth } from '@/auth/auth-context'
import { post } from '@/lib/api'
import { useGet } from '@/lib/hooks'
import { formatDate } from '@/lib/format'
import type { Book, Category, Obj } from '@/lib/types'
import { Button, buttonVariants } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { BookRail } from '@/components/BookCard'
import { ErrorBox } from '@/components/common'

function SmartLink({ href, children, className, onClick }: { href: string; children: React.ReactNode; className?: string; onClick?: () => void }) {
  return href.startsWith('/') ? <Link to={href} className={className} onClick={onClick}>{children}</Link> : <a href={href} className={className} onClick={onClick} target="_blank" rel="noopener noreferrer">{children}</a>
}

function Hero({ banners, featured }: { banners: Obj[]; featured?: Book }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (banners.length < 2) return
    const t = setInterval(() => setI((x) => (x + 1) % banners.length), 6000)
    return () => clearInterval(t)
  }, [banners.length])
  const current = banners[i]
  const id = current?.id as number | undefined
  useEffect(() => { if (id) void post(`/banners/${id}/track`, { kind: 'impression' }).catch(() => {}) }, [id])

  if (current) {
    const body = (
      <>
        <img src={current.image_url} alt={current.title} className="size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
        <p className="absolute bottom-4 left-5 right-16 text-lg font-semibold text-white drop-shadow sm:text-2xl">{current.title}</p>
      </>
    )
    return (
      <div className="relative aspect-[16/7] overflow-hidden rounded-xl bg-muted sm:aspect-[16/6]">
        {current.link_url ? <SmartLink href={current.link_url} className="block size-full" onClick={() => void post(`/banners/${current.id}/track`, { kind: 'click' }).catch(() => {})}>{body}</SmartLink> : body}
        {banners.length > 1 && (
          <div className="absolute bottom-3 right-3 flex gap-1">
            <Button size="icon-sm" variant="secondary" aria-label="Banner trước" onClick={() => setI((i - 1 + banners.length) % banners.length)}><ChevronLeft /></Button>
            <Button size="icon-sm" variant="secondary" aria-label="Banner sau" onClick={() => setI((i + 1) % banners.length)}><ChevronRight /></Button>
          </div>
        )}
      </div>
    )
  }
  if (!featured) return null
  return (
    <div className="relative overflow-hidden rounded-xl border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-10">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        {featured.cover_url && <img src={featured.cover_url} alt="" className="h-48 w-36 rounded-lg object-cover shadow-lg" />}
        <div className="space-y-3">
          <Badge variant="info"><Sparkles className="size-3" />Nổi bật</Badge>
          <h2 className="text-2xl font-bold sm:text-3xl">{featured.title}</h2>
          <p className="line-clamp-3 max-w-xl text-sm text-muted-foreground">{featured.authors?.map((a) => a.name).join(', ')}</p>
          <Link to={`/books/${featured.slug}`} className={buttonVariants({})}>Đọc ngay</Link>
        </div>
      </div>
    </div>
  )
}

export default function HomePage() {
  const { user } = useAuth()
  const q = useGet<Obj>('/home')
  if (q.isLoading) return (
    <div className="space-y-8"><Skeleton className="aspect-[16/6] w-full" />{[0, 1].map((k) => <div key={k} className="grid grid-cols-3 gap-3 md:grid-cols-6">{Array.from({ length: 6 }, (_, j) => <Skeleton key={j} className="aspect-[3/4]" />)}</div>)}</div>
  )
  if (q.error || !q.data) return <ErrorBox error={q.error} retry={() => q.refetch()} />
  const d = q.data
  const cont = (d.continue_reading as Obj[] | undefined) ?? []
  const cats = (d.categories as Category[] | undefined) ?? []
  const promos = (d.promotions as Obj[] | undefined) ?? []
  return (
    <div className="space-y-10">
      <Hero banners={(d.banners as Obj[]) ?? []} featured={(d.featured as Book[] | undefined)?.[0]} />
      {promos.length > 0 && (
        <div className="flex flex-wrap gap-2">{promos.map((p) => (
          <div key={p.id} className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm"><Timer className="size-4 text-amber-600" /><span className="font-medium">{p.name}</span><span className="text-muted-foreground">đến {formatDate(p.ends_at)}</span></div>
        ))}</div>
      )}
      {cats.length > 0 && (
        <div className="flex flex-wrap gap-2">{cats.map((c) => <Link key={c.id} to={`/search?category_ids=${c.id}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>{c.name}</Link>)}</div>
      )}
      {user && cont.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Tiếp tục đọc</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cont.map((it) => (
              <Link key={it.id} to={it.last_chapter ? `/books/${it.book.slug}/chapters/${it.last_chapter.number}` : `/books/${it.book.slug}`} className="flex gap-3 rounded-lg border p-3 transition-colors hover:bg-accent">
                {it.book.cover_url && <img src={it.book.cover_url} alt="" className="h-20 w-14 rounded object-cover" loading="lazy" />}
                <div className="min-w-0"><p className="line-clamp-2 text-sm font-medium">{it.book.title}</p><p className="mt-1 text-xs text-muted-foreground">{it.last_chapter ? `Đọc tiếp chương ${it.last_chapter.number}` : 'Bắt đầu đọc'}</p></div>
              </Link>
            ))}
          </div>
        </section>
      )}
      <BookRail title="Mới cập nhật" books={d.latest_updates} to="/search?sort=updated" />
      <BookRail title="Đang thịnh hành" books={d.trending} to="/search?sort=views" />
      {user && <BookRail title="Dành riêng cho bạn" books={d.recommended_for_you} />}
      <BookRail title="Đề xuất" books={d.recommended} />
      <BookRail title="Mới phát hành" books={d.new_releases} to="/search?sort=released" />
      <section className="flex flex-col items-start justify-between gap-4 rounded-xl border bg-gradient-to-r from-amber-500/15 to-transparent p-6 sm:flex-row sm:items-center">
        <div><h2 className="flex items-center gap-2 text-lg font-semibold"><Crown className="size-5 text-amber-500" />Trở thành thành viên</h2><p className="mt-1 text-sm text-muted-foreground">Mở khóa truyện độc quyền, chương trả phí và nhiều ưu đãi khác.</p></div>
        <Link to="/membership" className={buttonVariants({})}>Xem các gói</Link>
      </section>
      <BookRail title="Truyện độc quyền thành viên" books={d.members_only} to="/search?is_exclusive=true" />
      <BookRail title="Được đọc nhiều nhất" books={d.most_read} to="/search?sort=views" />
      <BookRail title="Đánh giá cao" books={d.top_rated} to="/search?sort=rating" />
      <BookRail title="Đã hoàn thành" books={d.completed} to="/search?status=completed" />
      <BookRail title="Đọc miễn phí" books={d.free} to="/search?free=true" />
      {!(d.latest_updates as Book[] | undefined)?.length && (
        <div className="py-16 text-center text-muted-foreground">Chưa có truyện nào được xuất bản.</div>
      )}
    </div>
  )
}
