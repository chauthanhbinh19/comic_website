import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, MessageSquare, Trash2, Flag } from 'lucide-react'
import { del, post } from '@/lib/api'
import { useAction, usePaged } from '@/lib/hooks'
import { timeAgo } from '@/lib/format'
import { useAuth } from '@/auth/auth-context'
import type { Obj } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Empty, Loading, ErrorBox, useConfirm } from '@/components/common'
import { Pager } from '@/components/ui/pagination'
import { ReportDialog } from '@/components/ReportDialog'
import { Select } from '@/components/ui/select'

function Avatar({ u }: { u?: Obj }) {
  return u?.avatar_url ? <img src={u.avatar_url} alt="" className="size-8 shrink-0 rounded-full object-cover" /> : <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">{(u?.display_name ?? '?').slice(0, 1).toUpperCase()}</div>
}

function Composer({ placeholder, onSubmit, busy, autoFocus }: { placeholder: string; onSubmit: (text: string) => void; busy?: boolean; autoFocus?: boolean }) {
  const [text, setText] = useState('')
  return (
    <div className="space-y-2">
      <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} maxLength={3000} autoFocus={autoFocus} />
      <div className="flex justify-end"><Button size="sm" loading={busy} disabled={!text.trim()} onClick={() => { onSubmit(text.trim()); setText('') }}>Gửi</Button></div>
    </div>
  )
}

export function Comments({ bookId, bookSlug, chapterId }: { bookId: number; bookSlug?: string; chapterId?: number }) {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState('newest')
  const [replyTo, setReplyTo] = useState<number | null>(null)
  const [report, setReport] = useState<number | null>(null)
  const url = chapterId ? `/chapters/${chapterId}/comments` : `/books/${bookSlug}/comments`
  const q = usePaged<Obj>(url, { page, limit: 10, sort })
  const confirm = useConfirm()
  const add = useAction((v: { content: string; parent_id?: number }) => post('/comments', { ...(chapterId ? { chapter_id: chapterId } : { book_id: bookId }), ...v }), { success: 'Đã gửi bình luận', onDone: () => setReplyTo(null) })
  const like = useAction((id: number) => post(`/comments/${id}/like`))
  const remove = useAction((id: number) => del(`/comments/${id}`), { success: 'Đã xóa bình luận' })

  const row = (c: Obj, reply = false) => (
    <div key={c.id} className="flex gap-3">
      <Avatar u={c.user} />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-sm"><span className="font-medium">{c.user?.display_name ?? 'Ẩn danh'}</span> <span className="text-xs text-muted-foreground">· {timeAgo(c.created_at)}{c.edited_at ? ' · đã sửa' : ''}</span></p>
        <p className="whitespace-pre-wrap break-words text-sm">{c.content}</p>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Button variant="ghost" size="sm" className={c.liked ? 'text-rose-500' : ''} disabled={!user} onClick={() => like.mutate(c.id)}><Heart className={c.liked ? 'fill-current' : ''} />{c.like_count}</Button>
          {!reply && user && <Button variant="ghost" size="sm" onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}><MessageSquare />Trả lời</Button>}
          {user && <Button variant="ghost" size="sm" onClick={() => setReport(c.id)}><Flag />Báo cáo</Button>}
          {user?.id === c.user_id && <Button variant="ghost" size="sm" onClick={() => confirm.ask({ title: 'Xóa bình luận?', danger: true, confirmText: 'Xóa', run: () => remove.mutate(c.id) })}><Trash2 />Xóa</Button>}
        </div>
        {replyTo === c.id && <Composer placeholder="Viết phản hồi…" autoFocus busy={add.isPending} onSubmit={(content) => add.mutate({ content, parent_id: c.id })} />}
        {(c.replies as Obj[] | undefined)?.length ? <div className="mt-3 space-y-4 border-l pl-4">{(c.replies as Obj[]).map((r) => row(r, true))}</div> : null}
      </div>
    </div>
  )

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Bình luận {q.data?.meta.total ? `(${q.data.meta.total})` : ''}</h3>
        <Select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }} className="w-36" aria-label="Sắp xếp bình luận">
          <option value="newest">Mới nhất</option><option value="oldest">Cũ nhất</option><option value="likes">Nhiều thích</option>
        </Select>
      </div>
      {user ? <Composer placeholder="Chia sẻ cảm nghĩ của bạn…" busy={add.isPending} onSubmit={(content) => add.mutate({ content })} />
        : <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground"><Link to="/login" className="text-primary underline">Đăng nhập</Link> để bình luận.</p>}
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} retry={() => q.refetch()} /> : !q.data?.rows.length ? <Empty text="Chưa có bình luận nào" /> : (
        <div className="space-y-5">{q.data.rows.map((c) => row(c))}</div>
      )}
      <Pager meta={q.data?.meta} onPage={setPage} />
      {confirm.node}
      <ReportDialog open={report !== null} onClose={() => setReport(null)} targetType="comment" targetId={report ?? 0} />
    </section>
  )
}
