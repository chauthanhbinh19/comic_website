import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { Book } from '@/lib/types'
import { CONTENT_TYPES } from '@/lib/format'

export function BookCard({ book }: { book: Book }) {
  return (
    <Link to={`/books/${book.slug}`} className="group block w-full">
      <div className="relative aspect-[3/4] overflow-hidden rounded-lg border bg-muted">
        {book.cover_url ? <img src={book.cover_url} alt={book.title} loading="lazy" className="size-full object-cover transition-transform group-hover:scale-105" /> : <div className="flex size-full items-center justify-center p-3 text-center text-sm text-muted-foreground">{book.title}</div>}
        <div className="absolute left-1.5 top-1.5 flex flex-col gap-1">
          {book.is_exclusive && <Badge variant="warning">Độc quyền</Badge>}
          {book.age_rating !== 'all' && <Badge variant="destructive">{book.age_rating}+</Badge>}
        </div>
        <div className="absolute bottom-1.5 left-1.5"><Badge variant="secondary">{CONTENT_TYPES[book.content_type] ?? book.content_type}</Badge></div>
      </div>
      <h3 className="mt-2 line-clamp-2 text-sm font-medium leading-snug group-hover:text-primary">{book.title}</h3>
      <p className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-0.5"><Star className="size-3 fill-amber-400 text-amber-400" />{Number(book.rating_avg).toFixed(1)}</span>
        <span>{book.chapter_count} chương</span>
      </p>
    </Link>
  )
}

export function BookRail({ title, books, to }: { title: string; books?: Book[]; to?: string }) {
  if (!books || !books.length) return null
  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between">
        <h2 className="text-lg font-semibold">{title}</h2>
        {to && <Link to={to} className="text-sm text-muted-foreground hover:text-foreground">Xem thêm →</Link>}
      </div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
        {books.slice(0, 6).map((b) => <BookCard key={b.id} book={b} />)}
      </div>
    </section>
  )
}
