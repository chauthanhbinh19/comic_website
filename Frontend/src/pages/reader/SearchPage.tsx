import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, X } from 'lucide-react'
import { usePaged, useGet } from '@/lib/hooks'
import { BOOK_STATUS, CONTENT_TYPES } from '@/lib/format'
import type { Book, Category } from '@/lib/types'
import { BookCard } from '@/components/BookCard'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Pager } from '@/components/ui/pagination'
import { Empty, ErrorBox, PageHeader } from '@/components/common'

const SORTS: Record<string, string> = { updated: 'Mới cập nhật', views: 'Lượt đọc', rating: 'Đánh giá', favorites: 'Yêu thích', released: 'Mới phát hành', chapters: 'Số chương', title: 'Tên A-Z' }

function flatten(cats: Category[]): Category[] { return cats.flatMap((c) => [c, ...flatten(c.children ?? [])]) }

export default function SearchPage() {
  const [sp, setSp] = useSearchParams()
  const [showFilters, setShowFilters] = useState(false)
  const params = useMemo(() => Object.fromEntries(sp.entries()), [sp])
  const cats = useGet<Category[]>('/categories')
  const flat = useMemo(() => flatten(cats.data ?? []), [cats.data])
  const selected = useMemo(() => (params.category_ids ? params.category_ids.split(',') : []), [params.category_ids])
  const q = usePaged<Book>('/search', { limit: 24, ...params })

  const set = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(sp)
    for (const [k, v] of Object.entries(patch)) { if (v) next.set(k, v); else next.delete(k) }
    if (!('page' in patch)) next.delete('page')
    setSp(next)
  }
  const toggleCat = (id: string) => set({ category_ids: (selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]).join(',') || undefined })
  const active = Object.keys(params).filter((k) => !['page', 'sort'].includes(k))

  const filters = (
    <div className="space-y-5">
      <div className="grid gap-1.5"><Label>Loại truyện</Label>
        <Select value={params.content_type ?? ''} onChange={(e) => set({ content_type: e.target.value || undefined })}><option value="">Tất cả</option>{Object.entries(CONTENT_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></div>
      <div className="grid gap-1.5"><Label>Tình trạng</Label>
        <Select value={params.status ?? ''} onChange={(e) => set({ status: e.target.value || undefined })}><option value="">Tất cả</option>{Object.entries(BOOK_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></div>
      <div className="grid gap-1.5"><Label>Giá</Label>
        <Select value={params.free ?? ''} onChange={(e) => set({ free: e.target.value || undefined })}><option value="">Tất cả</option><option value="true">Miễn phí</option><option value="false">Trả phí / Membership</option></Select></div>
      <div className="grid gap-1.5"><Label>Độ tuổi</Label>
        <Select value={params.age_rating ?? ''} onChange={(e) => set({ age_rating: e.target.value || undefined })}><option value="">Tất cả</option><option value="all">Mọi lứa tuổi</option><option value="13">13+</option><option value="16">16+</option><option value="18">18+</option></Select></div>
      <div className="grid gap-1.5"><Label>Ngôn ngữ</Label>
        <Select value={params.language ?? ''} onChange={(e) => set({ language: e.target.value || undefined })}><option value="">Tất cả</option><option value="vi">Tiếng Việt</option><option value="en">English</option><option value="zh">中文</option><option value="ko">한국어</option><option value="ja">日本語</option></Select></div>
      <div className="grid gap-2"><Label>Thể loại</Label>
        <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">{flat.map((c) => (
          <label key={c.id} className="flex cursor-pointer items-center gap-2 text-sm"><Checkbox checked={selected.includes(String(c.id))} onChange={() => toggleCat(String(c.id))} />{c.name}</label>
        ))}{!flat.length && <p className="text-xs text-muted-foreground">Chưa có thể loại</p>}</div></div>
    </div>
  )

  return (
    <div>
      <PageHeader title={params.q ? `Kết quả cho “${params.q}”` : 'Khám phá truyện'} description={q.data?.meta.total !== undefined ? `${q.data.meta.total} truyện` : undefined}
        actions={<>
          <Button variant="outline" className="lg:hidden" onClick={() => setShowFilters((s) => !s)}><SlidersHorizontal />Bộ lọc</Button>
          <Select className="w-44" value={params.sort ?? ''} onChange={(e) => set({ sort: e.target.value || undefined })} aria-label="Sắp xếp">
            <option value="">{params.q ? 'Liên quan nhất' : 'Mới cập nhật'}</option>{Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select></>} />
      {active.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {active.map((k) => <Badge key={k} variant="secondary" className="gap-1">{k === 'category_ids' ? selected.map((id) => flat.find((c) => String(c.id) === id)?.name ?? id).join(', ') : `${k}: ${params[k]}`}
            <button aria-label={`Bỏ lọc ${k}`} onClick={() => set({ [k]: undefined })}><X className="size-3" /></button></Badge>)}
          <Button variant="link" size="sm" onClick={() => setSp(new URLSearchParams(params.q ? { q: params.q } : {}))}>Xóa bộ lọc</Button>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[14rem_1fr]">
        <aside className={showFilters ? 'block' : 'hidden lg:block'}>{filters}</aside>
        <div className="min-w-0 space-y-6">
          {q.isLoading ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">{Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="aspect-[3/4]" />)}</div>
            : q.error ? <ErrorBox error={q.error} retry={() => q.refetch()} />
            : !q.data?.rows.length ? <Empty text="Không tìm thấy truyện phù hợp"><Link to="/search" className="text-primary underline">Xem tất cả truyện</Link></Empty>
            : <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 ${q.isPlaceholderData ? 'opacity-60' : ''}`}>{q.data.rows.map((b) => <BookCard key={b.id} book={b} />)}</div>}
          <Pager meta={q.data?.meta} onPage={(p) => set({ page: String(p) })} />
        </div>
      </div>
    </div>
  )
}
