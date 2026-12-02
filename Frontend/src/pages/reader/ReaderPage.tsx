import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Bookmark, ChevronLeft, ChevronRight, Crown, List, Lock, Maximize, MessageSquare, Minimize, Settings2, Wallet } from 'lucide-react'
import { useAuth } from '@/auth/auth-context'
import { get, post, toApiError } from '@/lib/api'
import { useAction } from '@/lib/hooks'
import { formatMoney } from '@/lib/format'
import { toast } from '@/lib/toast'
import { useReaderPrefs } from '@/hooks/use-reader-prefs'
import type { Obj } from '@/lib/types'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Comments } from '@/components/Comments'
import { ReportDialog } from '@/components/ReportDialog'
import { ErrorBox } from '@/components/common'
import { cn } from '@/lib/utils'
import { useProgress } from './reader/useProgress'
import { TextReader, themeStyle } from './reader/TextReader'
import { ImageReader, type Page } from './reader/ImageReader'
import { ReaderSettings } from './reader/ReaderSettings'
import { ChapterDrawer } from './reader/ChapterDrawer'

interface Nav { id: number; number: number; title: string | null }
interface LockedDetails { access: Obj; chapter: Obj; book: Obj; prev: Nav | null; next: Nav | null; login_required: boolean }

function LockedPanel({ d, slug }: { d: LockedDetails; slug: string }) {
  const { user } = useAuth()
  const a = d.access
  const unlock = useAction((useFree: boolean) => post(`/chapters/${d.chapter.id}/unlock`, { use_free_unlock: useFree }), { success: 'Đã mở khóa chương' })
  return (
    <div className="mx-auto max-w-lg space-y-5 py-12 text-center">
      <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-amber-500/15"><Lock className="size-7 text-amber-600" /></div>
      <div><p className="text-sm text-muted-foreground">{d.book.title}</p><h1 className="text-xl font-semibold">Chương {d.chapter.number}{d.chapter.title ? `: ${d.chapter.title}` : ''}</h1></div>
      {a.reason === 'payment_required' ? (
        <>
          <p className="text-sm text-muted-foreground">Chương này cần mở khóa để đọc.</p>
          <p className="text-3xl font-bold">{formatMoney(a.unlock.final_price)}{a.unlock.discount_percent > 0 && <span className="ml-2 text-base font-normal text-muted-foreground line-through">{formatMoney(a.unlock.price)}</span>}</p>
          {a.unlock.discount_percent > 0 && <p className="text-xs text-emerald-600">Đã giảm {a.unlock.discount_percent}% nhờ Membership</p>}
          {!user ? <Link to="/login" state={{ from: `/books/${slug}/chapters/${d.chapter.number}` }} className={buttonVariants({ size: 'lg' })}>Đăng nhập để mở khóa</Link> : (
            <div className="flex flex-col gap-2">
              <Button size="lg" loading={unlock.isPending} onClick={() => unlock.mutate(false)}><Wallet />Mở khóa bằng ví</Button>
              {a.unlock.free_unlock_available && <Button size="lg" variant="secondary" loading={unlock.isPending} onClick={() => unlock.mutate(true)}><Crown />Dùng lượt mở khóa miễn phí</Button>}
              <Link to="/wallet" className="text-sm text-primary underline">Nạp tiền vào ví</Link>
            </div>
          )}
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{d.login_required && !user ? 'Vui lòng đăng nhập để tiếp tục.' : `Nội dung dành cho thành viên${a.required_tier > 1 ? ` (từ cấp ${a.required_tier})` : ''}.`}</p>
          <div className="flex flex-col gap-2">
            {!user && <Link to="/login" state={{ from: `/books/${slug}/chapters/${d.chapter.number}` }} className={buttonVariants({ size: 'lg', variant: 'outline' })}>Đăng nhập</Link>}
            <Link to="/membership" className={buttonVariants({ size: 'lg' })}><Crown />Xem các gói Membership</Link>
          </div>
        </>
      )}
      <div className="flex justify-center gap-2 pt-4">
        <Link to={`/books/${slug}`} className={buttonVariants({ variant: 'ghost' })}><ArrowLeft />Về trang truyện</Link>
        {d.next && <Link to={`/books/${slug}/chapters/${d.next.number}`} className={buttonVariants({ variant: 'ghost' })}>Chương sau<ChevronRight /></Link>}
      </div>
    </div>
  )
}

function ReaderView({ data, slug }: { data: Obj; slug: string }) {
  const nav = useNavigate()
  const { user } = useAuth()
  const { prefs, update } = useReaderPrefs()
  const chapter = data.chapter as Obj
  const book = data.book as Obj
  const prev = data.prev as Nav | null
  const next = data.next as Nav | null
  const images = (data.images as Page[]) ?? []
  const body = (data.content as { body: string; format: string } | null)?.body ?? ''
  const format = (data.content as { format: string } | null)?.format ?? 'html'
  const hasText = Boolean(body.trim())
  const isComic = images.length > 0
  const progress = data.progress as { percent: number; completed_at: string | null } | null
  const initial = progress && !progress.completed_at ? Number(progress.percent) : 0

  const [percent, setPercent] = useState(0)
  const [barVisible, setBarVisible] = useState(true)
  const [settings, setSettings] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [comments, setComments] = useState(false)
  const [report, setReport] = useState(false)
  const [full, setFull] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const report_ = useProgress(chapter.id, Boolean(user))
  const onProgress = useCallback((p: number, page?: number, scroll?: number) => { report_(p, page, scroll); setPercent(p) }, [report_])

  const goChapter = useCallback((dir: 'prev' | 'next') => {
    const t = dir === 'prev' ? prev : next
    if (t) nav(`/books/${slug}/chapters/${t.number}`)
    else toast.info(dir === 'next' ? 'Đây là chương mới nhất' : 'Đây là chương đầu tiên')
  }, [prev, next, nav, slug])

  useEffect(() => { document.title = `${book.title} - Chương ${chapter.number}`; window.scrollTo(0, 0) }, [book.title, chapter.number])
  useEffect(() => { if (initial > 1) toast.info('Đã khôi phục vị trí đọc gần nhất') }, [initial])
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => { const y = window.scrollY; if (Math.abs(y - last) > 12) { setBarVisible(y < last || y < 80); last = y } }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === '[') goChapter('prev')
      if (e.key === ']') goChapter('next')
      if (e.key === 'f') void toggleFull()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })
  useEffect(() => {
    const h = () => setFull(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', h)
    return () => document.removeEventListener('fullscreenchange', h)
  }, [])
  async function toggleFull() {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await root.current?.requestFullscreen().catch(() => toast.error('Trình duyệt không hỗ trợ toàn màn hình'))
  }
  const addBookmark = useAction(() => post('/me/bookmarks', { chapter_id: chapter.id, scroll_position: Math.round(window.scrollY) }), { success: 'Đã đánh dấu vị trí đọc', noInvalidate: true })

  const dark = isComic && !hasText ? true : prefs.novel.theme === 'dark'
  const style: React.CSSProperties = isComic && !hasText ? { background: '#0a0a0a', color: '#e5e5e5' } : themeStyle(prefs.novel)
  const tap = () => setBarVisible((v) => !v)
  const common = { onProgress, onTap: tap, onChapterEnd: goChapter, initialPercent: initial }

  return (
    <div ref={root} className={cn('min-h-svh', dark && 'dark')} style={style}>
      <div className="fixed left-0 top-0 z-40 h-0.5 bg-primary transition-[width]" style={{ width: `${percent}%` }} />
      <header className={cn('fixed inset-x-0 top-0 z-30 border-b bg-background/95 text-foreground backdrop-blur transition-transform', !barVisible && '-translate-y-full')}>
        <div className="mx-auto flex h-12 max-w-5xl items-center gap-1 px-2">
          <Link to={`/books/${slug}`} className={buttonVariants({ variant: 'ghost', size: 'icon' })} aria-label="Về trang truyện"><ArrowLeft /></Link>
          <div className="min-w-0 flex-1 px-1"><p className="truncate text-sm font-medium">{book.title}</p><p className="truncate text-xs text-muted-foreground">Chương {chapter.number}{chapter.title ? `: ${chapter.title}` : ''}</p></div>
          <Button variant="ghost" size="icon" disabled={!prev} onClick={() => goChapter('prev')} aria-label="Chương trước"><ChevronLeft /></Button>
          <Button variant="ghost" size="icon" disabled={!next} onClick={() => goChapter('next')} aria-label="Chương sau"><ChevronRight /></Button>
          <Button variant="ghost" size="icon" onClick={() => setDrawer(true)} aria-label="Danh sách chương"><List /></Button>
          {user && <Button variant="ghost" size="icon" onClick={() => addBookmark.mutate()} aria-label="Đánh dấu vị trí"><Bookmark /></Button>}
          <Button variant="ghost" size="icon" onClick={() => void toggleFull()} aria-label="Toàn màn hình">{full ? <Minimize /> : <Maximize />}</Button>
          <Button variant="ghost" size="icon" onClick={() => setSettings(true)} aria-label="Cài đặt đọc"><Settings2 /></Button>
        </div>
      </header>

      <main className="px-4 pb-8 pt-14">
        {hasText && <TextReader body={body} format={format} prefs={prefs.novel} {...common} />}
        {isComic && <ImageReader images={images} prefs={prefs.comic} {...common} />}
        {!hasText && !isComic && <p className="py-24 text-center opacity-70">Chương này chưa có nội dung.</p>}

        <div className="mx-auto mt-10 flex max-w-2xl flex-col gap-4 border-t pt-6 text-foreground" style={{ borderColor: 'currentColor', opacity: 1 }}>
          <div className="flex items-center justify-between gap-2">
            <Button variant="outline" disabled={!prev} onClick={() => goChapter('prev')}><ChevronLeft />Chương trước</Button>
            <span className="hidden text-xs opacity-70 sm:block">~{data.estimated_read_minutes} phút đọc · phím [ ] đổi chương</span>
            <Button disabled={!next} onClick={() => goChapter('next')}>Chương sau<ChevronRight /></Button>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setComments((c) => !c)}><MessageSquare />{comments ? 'Ẩn bình luận' : 'Bình luận chương'}</Button>
            {user && <Button variant="ghost" size="sm" onClick={() => setReport(true)}>Báo cáo lỗi chương</Button>}
          </div>
          {comments && <div className="rounded-lg bg-background p-4 text-foreground"><Comments bookId={book.id} chapterId={chapter.id} /></div>}
        </div>
      </main>

      {settings && <ReaderSettings prefs={prefs} update={update} text={hasText || !isComic} comic={isComic} onClose={() => setSettings(false)} />}
      {drawer && <ChapterDrawer slug={slug} current={Number(chapter.number)} onClose={() => setDrawer(false)} />}
      <ReportDialog open={report} onClose={() => setReport(false)} targetType="chapter" targetId={chapter.id} />
    </div>
  )
}

export default function ReaderPage() {
  const { slug = '', number = '' } = useParams()
  const { user } = useAuth()
  const q = useQuery({ queryKey: ['read', slug, number, user?.id], queryFn: () => get<Obj>(`/books/${slug}/chapters/${number}`), retry: false, staleTime: 60_000, refetchOnWindowFocus: false })
  if (q.isLoading) return <div className="mx-auto max-w-2xl space-y-3 px-4 py-10">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-5 w-full" />)}</div>
  if (q.error) {
    const e = toApiError(q.error)
    if (e.code === 'CHAPTER_LOCKED') return <div className="px-4"><LockedPanel d={e.details as LockedDetails} slug={slug} /></div>
    return (
      <div className="mx-auto max-w-lg space-y-4 px-4 py-16 text-center">
        <ErrorBox error={e} />
        {e.code === 'LOGIN_REQUIRED' && <Link to="/login" className={buttonVariants({})}>Đăng nhập</Link>}
        <Link to={`/books/${slug}`} className={buttonVariants({ variant: 'ghost' })}>Về trang truyện</Link>
      </div>
    )
  }
  return <ReaderView key={`${slug}-${number}`} data={q.data as Obj} slug={slug} />
}
