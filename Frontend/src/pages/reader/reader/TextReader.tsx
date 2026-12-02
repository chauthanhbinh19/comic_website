import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { FONT_FAMILIES, type NovelPrefs } from '@/hooks/use-reader-prefs'
import { Button } from '@/components/ui/button'

interface Props {
  body: string
  format: string
  prefs: NovelPrefs
  initialPercent: number
  onProgress: (percent: number, page?: number, scroll?: number) => void
  onTap: () => void
  onChapterEnd: (dir: 'prev' | 'next') => void
}

// body is sanitised by the API (allow-list); plain/markdown text is rendered as escaped paragraphs
const HTML_STYLE = '[&_p]:mb-[1em] [&_h1]:mb-3 [&_h1]:text-[1.6em] [&_h1]:font-bold [&_h2]:mb-3 [&_h2]:text-[1.4em] [&_h2]:font-semibold [&_h3]:mb-2 [&_h3]:text-[1.2em] [&_h3]:font-semibold [&_blockquote]:my-4 [&_blockquote]:border-l-4 [&_blockquote]:pl-4 [&_blockquote]:italic [&_img]:mx-auto [&_img]:my-4 [&_img]:max-w-full [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_hr]:my-6 [&_a]:underline'

function Content({ body, format }: { body: string; format: string }) {
  if (format === 'html') return <div className={HTML_STYLE} dangerouslySetInnerHTML={{ __html: body }} />
  return <>{body.split(/\n{2,}/).map((p, i) => <p key={i} className="mb-[1em] whitespace-pre-wrap">{p}</p>)}</>
}

export function themeStyle(p: NovelPrefs): React.CSSProperties {
  if (p.theme === 'dark') return { background: '#0b0b0c', color: '#d4d4d8' }
  if (p.theme === 'sepia') return { background: '#f4ecd8', color: '#5b4636' }
  if (p.theme === 'custom') return { background: p.background, color: p.text_color }
  return { background: '#ffffff', color: '#1a1a1a' }
}

function ScrollText({ body, format, prefs, initialPercent, onProgress, onTap }: Props) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (initialPercent > 1) window.scrollTo({ top: el.offsetTop + (el.offsetHeight * initialPercent) / 100 - window.innerHeight * 0.3 })
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const total = el.offsetHeight - window.innerHeight * 0.5
        const seen = window.scrollY - el.offsetTop + window.innerHeight * 0.5
        onProgress(total > 0 ? (seen / total) * 100 : 100, undefined, Math.round(window.scrollY))
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [body])
  return (
    <article ref={ref} onClick={onTap} className="mx-auto py-8" style={{ fontFamily: FONT_FAMILIES[prefs.font_family] ?? FONT_FAMILIES.serif, fontSize: prefs.font_size, lineHeight: prefs.line_height, maxWidth: prefs.content_width, padding: `2rem ${prefs.margin}px` }}>
      <Content body={body} format={format} />
    </article>
  )
}

// CSS-columns pagination: a fixed-height box whose overflow columns are the pages
function PagedText({ body, format, prefs, initialPercent, onProgress, onChapterEnd }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState(0)
  const [pages, setPages] = useState(1)
  const restored = useRef(false)

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const measure = () => {
      const n = Math.max(1, Math.round(el.scrollWidth / el.clientWidth))
      setPages(n)
      if (!restored.current && initialPercent > 1) { restored.current = true; setPage(Math.min(n - 1, Math.floor((initialPercent / 100) * n))) }
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [body, prefs.font_size, prefs.line_height, prefs.font_family, prefs.content_width, prefs.margin, initialPercent])

  useEffect(() => {
    const el = box.current
    if (!el) return
    el.scrollTo({ left: page * el.clientWidth })
    onProgress(pages > 1 ? ((page + 1) / pages) * 100 : 100, page + 1)
  }, [page, pages, onProgress])

  const go = (d: number) => {
    const n = page + d
    if (n < 0) onChapterEnd('prev'); else if (n >= pages) onChapterEnd('next'); else setPage(n)
  }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); go(1) }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(-1) }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })
  const touch = useRef(0)
  return (
    <div className="mx-auto" style={{ maxWidth: prefs.content_width, padding: `0 ${prefs.margin}px` }}>
      <div ref={box} onTouchStart={(e) => { touch.current = e.touches[0].clientX }} onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1) }}
        className="overflow-hidden" style={{ height: 'calc(100svh - 9rem)', columnCount: 1, columnGap: 0, columnFill: 'auto', fontFamily: FONT_FAMILIES[prefs.font_family] ?? FONT_FAMILIES.serif, fontSize: prefs.font_size, lineHeight: prefs.line_height }}>
        <Content body={body} format={format} />
      </div>
      <div className="mt-3 flex items-center justify-between text-xs opacity-80">
        <Button variant="ghost" size="sm" onClick={() => go(-1)}><ChevronLeft />Trước</Button>
        <span>Trang {page + 1}/{pages}</span>
        <Button variant="ghost" size="sm" onClick={() => go(1)}>Sau<ChevronRight /></Button>
      </div>
    </div>
  )
}

export function TextReader(props: Props) {
  return props.prefs.mode === 'paged' ? <PagedText {...props} /> : <ScrollText {...props} />
}
