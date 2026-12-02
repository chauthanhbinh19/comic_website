import { Link } from 'react-router-dom'
import { Lock, X } from 'lucide-react'
import { usePaged } from '@/lib/hooks'
import type { ChapterItem } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Loading } from '@/components/common'
import { cn } from '@/lib/utils'

export function ChapterDrawer({ slug, current, onClose }: { slug: string; current: number; onClose: () => void }) {
  const q = usePaged<ChapterItem>(`/books/${slug}/chapters`, { limit: 500 })
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <aside className="absolute left-0 top-0 flex h-full w-80 max-w-full flex-col bg-background text-foreground shadow-xl" aria-label="Danh sách chương">
        <div className="flex items-center justify-between border-b p-4"><h2 className="font-semibold">Danh sách chương</h2><Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Đóng"><X /></Button></div>
        <div className="flex-1 overflow-y-auto p-2">
          {q.isLoading ? <Loading rows={8} /> : q.data?.rows.map((c) => (
            <Link key={c.id} to={`/books/${slug}/chapters/${c.number}`} onClick={onClose} ref={(el) => { if (el && c.number === current) el.scrollIntoView({ block: 'center' }) }}
              className={cn('flex items-center gap-2 rounded px-2 py-2 text-sm hover:bg-accent', c.number === current && 'bg-accent font-medium', c.read && 'text-muted-foreground')}>
              <span className="w-10 shrink-0 text-xs text-muted-foreground">#{c.number}</span><span className="line-clamp-1 flex-1">{c.title || `Chương ${c.number}`}</span>{c.locked && <Lock className="size-3 text-amber-600" />}
            </Link>
          ))}
        </div>
      </aside>
    </div>
  )
}
