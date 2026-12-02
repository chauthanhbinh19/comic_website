import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { API_URL, getAccessToken } from '@/lib/api'
import { toast } from '@/lib/toast'

// Server-Sent Events over fetch (EventSource cannot send the Authorization header).
export function useNotificationStream(enabled: boolean) {
  const qc = useQueryClient()
  useEffect(() => {
    if (!enabled) return
    const ctrl = new AbortController()
    let delay = 2000
    async function run() {
      while (!ctrl.signal.aborted) {
        try {
          const res = await fetch(`${API_URL}/me/notifications/stream`, { headers: { Authorization: `Bearer ${getAccessToken() ?? ''}` }, signal: ctrl.signal })
          if (!res.ok || !res.body) throw new Error(String(res.status))
          delay = 2000
          const reader = res.body.getReader()
          const dec = new TextDecoder()
          let buf = ''
          for (;;) {
            const { value, done } = await reader.read()
            if (done) break
            buf += dec.decode(value, { stream: true })
            const parts = buf.split('\n\n')
            buf = parts.pop() ?? ''
            for (const part of parts) {
              const data = part.split('\n').find((l) => l.startsWith('data: '))
              if (!data) continue
              try { toast.info((JSON.parse(data.slice(6)) as { title: string }).title) } catch { /* ignore malformed frame */ }
              void qc.invalidateQueries({ queryKey: ['unread'] })
              void qc.invalidateQueries({ queryKey: ['/me/notifications'] })
            }
          }
        } catch {
          if (ctrl.signal.aborted) return
        }
        await new Promise((r) => setTimeout(r, delay))
        delay = Math.min(delay * 2, 60000)
      }
    }
    void run()
    return () => ctrl.abort()
  }, [enabled, qc])
}
