import { useCallback, useEffect, useRef } from 'react'
import { put } from '@/lib/api'

function deviceId() {
  let id = localStorage.getItem('device-id')
  if (!id) { id = crypto.randomUUID(); localStorage.setItem('device-id', id) }
  return id
}

// Debounced reading-progress sync: remembers the latest position, flushes every 8s, when the tab hides and on unmount.
export function useProgress(chapterId: number, enabled: boolean) {
  const latest = useRef<{ percent: number; page?: number; scroll?: number } | null>(null)
  const sent = useRef(-1)
  const started = useRef(Date.now())

  const flush = useCallback(() => {
    const l = latest.current
    if (!enabled || !l) return
    if (sent.current >= 0 && Math.abs(l.percent - sent.current) < 1) return
    sent.current = l.percent
    const seconds = Math.min(7200, Math.round((Date.now() - started.current) / 1000))
    started.current = Date.now()
    void put('/me/progress', { chapter_id: chapterId, percent: Math.round(l.percent * 100) / 100, page_number: l.page, scroll_position: l.scroll, device_id: deviceId(), duration_seconds: seconds }).catch(() => {})
  }, [chapterId, enabled])

  useEffect(() => {
    if (!enabled) return
    const t = setInterval(flush, 8000)
    const vis = () => { if (document.visibilityState === 'hidden') flush() }
    document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); flush() }
  }, [enabled, flush])

  return useCallback((percent: number, page?: number, scroll?: number) => {
    latest.current = { percent: Math.min(100, Math.max(0, percent)), page, scroll }
  }, [])
}
