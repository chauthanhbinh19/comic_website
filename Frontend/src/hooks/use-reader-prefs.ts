import { useCallback, useEffect, useRef, useState } from 'react'
import { get, put } from '@/lib/api'
import { useAuth } from '@/auth/auth-context'

export interface NovelPrefs { font_family: string; font_size: number; line_height: number; content_width: number; margin: number; theme: 'light' | 'dark' | 'sepia' | 'custom'; background: string; text_color: string; mode: 'scroll' | 'paged' }
export interface ComicPrefs { mode: 'vertical' | 'single' | 'double'; direction: 'ltr' | 'rtl'; page_gap: number; fit: 'width' | 'height' | 'original' }
export interface ReaderPrefs { novel: NovelPrefs; comic: ComicPrefs }

export const DEFAULT_PREFS: ReaderPrefs = {
  novel: { font_family: 'serif', font_size: 18, line_height: 1.8, content_width: 720, margin: 16, theme: 'light', background: '#ffffff', text_color: '#1a1a1a', mode: 'scroll' },
  comic: { mode: 'vertical', direction: 'ltr', page_gap: 0, fit: 'width' },
}
export const FONT_FAMILIES: Record<string, string> = {
  serif: 'Georgia, "Times New Roman", serif',
  sans: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
}
const KEY = 'reader-prefs'

function load(): ReaderPrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<ReaderPrefs> | null
    return { novel: { ...DEFAULT_PREFS.novel, ...raw?.novel }, comic: { ...DEFAULT_PREFS.comic, ...raw?.comic } }
  } catch { return DEFAULT_PREFS }
}

// local-first preferences, synced to /me/reader-settings for signed-in users (so they follow the reader across devices)
export function useReaderPrefs() {
  const { user } = useAuth()
  const [prefs, setPrefs] = useState<ReaderPrefs>(load)
  const synced = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    if (!user || synced.current) return
    synced.current = true
    get<{ novel: Partial<NovelPrefs> | null; comic: Partial<ComicPrefs> | null }>('/me/reader-settings')
      .then((s) => { if (s.novel || s.comic) setPrefs((p) => ({ novel: { ...p.novel, ...s.novel }, comic: { ...p.comic, ...s.comic } })) })
      .catch(() => {})
  }, [user])

  const update = useCallback(<K extends keyof ReaderPrefs>(kind: K, patch: Partial<ReaderPrefs[K]>) => {
    setPrefs((prev) => {
      const next = { ...prev, [kind]: { ...prev[kind], ...patch } } as ReaderPrefs
      localStorage.setItem(KEY, JSON.stringify(next))
      if (user) {
        clearTimeout(timer.current)
        timer.current = setTimeout(() => { void put('/me/reader-settings', { [kind]: next[kind] }).catch(() => {}) }, 800)
      }
      return next
    })
  }, [user])
  return { prefs, update }
}
