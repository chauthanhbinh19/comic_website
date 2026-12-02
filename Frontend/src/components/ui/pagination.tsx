import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from './button'
import type { Meta } from '@/lib/types'

export function Pager({ meta, onPage }: { meta?: Meta; onPage: (p: number) => void }) {
  if (!meta || !meta.total_pages || meta.total_pages <= 1) return meta?.total !== undefined ? <p className="text-xs text-muted-foreground">{meta.total} kết quả</p> : null
  const page = meta.page ?? 1
  return (
    <div className="flex items-center justify-between gap-2">
      <p className="text-xs text-muted-foreground">Trang {page}/{meta.total_pages} · {meta.total} kết quả</p>
      <div className="flex gap-1">
        <Button variant="outline" size="icon-sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Trang trước"><ChevronLeft /></Button>
        <Button variant="outline" size="icon-sm" disabled={page >= meta.total_pages} onClick={() => onPage(page + 1)} aria-label="Trang sau"><ChevronRight /></Button>
      </div>
    </div>
  )
}
