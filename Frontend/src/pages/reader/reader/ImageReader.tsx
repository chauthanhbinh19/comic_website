import { useEffect, useMemo, useRef, useState } from 'react'
import { ImageOff } from 'lucide-react'
import type { ComicPrefs } from '@/hooks/use-reader-prefs'
import { Button } from '@/components/ui/button'

export interface Page { id: number; page_number: number; image_url: string; width?: number | null; height?: number | null }
interface Props {
  images: Page[]
  prefs: ComicPrefs
  initialPercent: number
  onProgress: (percent: number, page?: number, scroll?: number) => void
  onTap: () => void
  onChapterEnd: (dir: 'prev' | 'next') => void
}

function fitStyle(fit: ComicPrefs['fit']): React.CSSProperties {
  if (fit === 'height') return { maxHeight: 'calc(100svh - 4rem)', width: 'auto', maxWidth: '100%' }
  if (fit === 'original') return { maxWidth: 'none', width: 'auto' }
  return { width: '100%', maxWidth: 900 }
}

function ComicImage({ page, prefs, eager }: { page: Page; prefs: ComicPrefs; eager?: boolean }) {
  const [failed, setFailed] = useState(0)
  const [ok, setOk] = useState(true)
  const src = failed ? `${page.image_url}${page.image_url.includes('?') ? '&' : '?'}r=${failed}` : page.image_url
  const ratio = page.width && page.height ? `${page.width} / ${page.height}` : undefined
  if (!ok) return (
    <div className="flex min-h-48 w-full max-w-[900px] flex-col items-center justify-center gap-2 rounded border border-dashed text-sm opacity-80">
      <ImageOff className="size-6" />Không tải được trang {page.page_number}
      <Button size="sm" variant="outline" onClick={() => { setFailed((n) => n + 1); setOk(true) }}>Thử lại</Button>
    </div>
  )
  return <img src={src} alt={`Trang ${page.page_number}`} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setOk(false)} className="mx-auto block select-none bg-neutral-800/30" style={{ ...fitStyle(prefs.fit), aspectRatio: ratio }} />
}

function Vertical({ images, prefs, initialPercent, onProgress, onTap }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (initialPercent > 1) window.scrollTo({ top: el.offsetTop + (el.offsetHeight * initialPercent) / 100 })
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const total = el.offsetHeight - window.innerHeight * 0.5
        const seen = window.scrollY - el.offsetTop + window.innerHeight * 0.5
        const pct = total > 0 ? (seen / total) * 100 : 100
        onProgress(pct, Math.min(images.length, Math.max(1, Math.ceil((pct / 100) * images.length))), Math.round(window.scrollY))
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images.length])
  return <div ref={ref} onClick={onTap} className="flex flex-col items-center" style={{ gap: prefs.page_gap }}>{images.map((p, i) => <ComicImage key={p.id} page={p} prefs={prefs} eager={i < 2} />)}</div>
}

function Paged({ images, prefs, initialPercent, onProgress, onChapterEnd, double }: Props & { double: boolean }) {
  const step = double ? 2 : 1
  const [idx, setIdx] = useState(() => Math.min(images.length - 1, Math.floor((initialPercent / 100) * images.length)))
  const rtl = prefs.direction === 'rtl'
  const shown = useMemo(() => { const arr = images.slice(idx, idx + step); return rtl ? [...arr].reverse() : arr }, [images, idx, step, rtl])
  const go = (d: number) => {
    const n = idx + d * step
    if (n < 0) onChapterEnd('prev'); else if (n >= images.length) onChapterEnd('next'); else setIdx(n)
  }
  useEffect(() => {
    onProgress(((Math.min(images.length, idx + step)) / images.length) * 100, idx + 1)
    for (let k = 1; k <= 2; k += 1) { const nxt = images[idx + step * k]; if (nxt) new Image().src = nxt.image_url } // preload
  }, [idx, images, step, onProgress])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(rtl ? -1 : 1)
      if (e.key === 'ArrowLeft') go(rtl ? 1 : -1)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })
  const touch = useRef(0)
  return (
    <div className="relative flex min-h-[calc(100svh-4rem)] items-center justify-center" onTouchStart={(e) => { touch.current = e.touches[0].clientX }}
      onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 50) go((dx < 0 ? 1 : -1) * (rtl ? -1 : 1)) }}>
      <div className="flex items-center justify-center" style={{ gap: prefs.page_gap }}>{shown.map((p) => <ComicImage key={p.id} page={p} prefs={prefs} eager />)}</div>
      <button aria-label="Trang trước" className="absolute inset-y-0 left-0 w-1/3 cursor-w-resize" onClick={() => go(rtl ? 1 : -1)} />
      <button aria-label="Trang sau" className="absolute inset-y-0 right-0 w-1/3 cursor-e-resize" onClick={() => go(rtl ? -1 : 1)} />
      <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs text-white">{idx + 1}{double && idx + 2 <= images.length ? `-${idx + 2}` : ''} / {images.length}</span>
    </div>
  )
}

export function ImageReader(props: Props) {
  if (!props.images.length) return <p className="py-20 text-center text-sm opacity-70">Chương này chưa có ảnh.</p>
  if (props.prefs.mode === 'vertical') return <Vertical {...props} />
  return <Paged {...props} double={props.prefs.mode === 'double'} />
}
