import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { BadgeCheck } from 'lucide-react'
import { useGet, usePaged } from '@/lib/hooks'
import type { Book, Obj } from '@/lib/types'
import { BookCard } from '@/components/BookCard'
import { Empty, ErrorBox, Loading } from '@/components/common'
import { Pager } from '@/components/ui/pagination'

export default function AuthorPage() {
  const { slug = '' } = useParams()
  const [page, setPage] = useState(1)
  const q = useGet<{ author: Obj; books: { rows: Book[] } }>(`/authors/${slug}`)
  const books = usePaged<Book>('/search', { author_id: q.data?.author.id, page, limit: 24 }, { enabled: Boolean(q.data) })
  if (q.isLoading) return <Loading />
  if (q.error || !q.data) return <ErrorBox error={q.error} />
  const a = q.data.author
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        {a.avatar_url ? <img src={a.avatar_url} alt="" className="size-20 rounded-full object-cover" /> : <div className="flex size-20 items-center justify-center rounded-full bg-muted text-2xl">{String(a.name).slice(0, 1)}</div>}
        <div><h1 className="flex items-center gap-2 text-2xl font-bold">{a.name}{a.is_verified && <BadgeCheck className="size-5 text-sky-500" />}</h1>{a.bio && <p className="mt-1 max-w-2xl whitespace-pre-line text-sm text-muted-foreground">{a.bio}</p>}</div>
      </div>
      {!books.data?.rows.length ? <Empty text="Chưa có tác phẩm" /> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">{books.data.rows.map((b) => <BookCard key={b.id} book={b} />)}</div>}
      <Pager meta={books.data?.meta} onPage={setPage} />
    </div>
  )
}
