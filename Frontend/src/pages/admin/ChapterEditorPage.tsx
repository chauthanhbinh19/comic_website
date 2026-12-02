import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Bold, CheckCircle2, Eye, GripVertical, Heading2, Italic, Quote, Trash2, Upload } from 'lucide-react'
import { del, get, post, put, patch, upload, errMsg } from '@/lib/api'
import { useAction, useGet } from '@/lib/hooks'
import { useAuth } from '@/auth/auth-context'
import { toast } from '@/lib/toast'
import { fromLocalInput, formatDateTime, toLocalInput } from '@/lib/format'
import type { Obj } from '@/lib/types'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { StatusBadge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Empty, ErrorBox, Field, Loading, PageHeader, useConfirm } from '@/components/common'

interface Img { id: number; page_number: number; image_url: string; size_bytes?: number | null }

function Images({ chapterId, canEdit }: { chapterId: number; canEdit: boolean }) {
  const q = useGet<Obj>(`/admin/chapters/${chapterId}`)
  const [list, setList] = useState<Img[]>([])
  const [drag, setDrag] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { if (q.data) setList(q.data.images as Img[]) }, [q.data])
  const order = useAction((ids: number[]) => put(`/admin/chapters/${chapterId}/images/order`, { ids }), { success: 'Đã lưu thứ tự ảnh' })
  const remove = useAction((imageId: number) => del(`/admin/chapters/${chapterId}/images/${imageId}`), { success: 'Đã xóa ảnh' })
  const confirm = useConfirm()
  async function onFiles(files: FileList | null) {
    if (!files?.length) return
    setBusy(true)
    try { await upload(`/admin/chapters/${chapterId}/images`, 'images', Array.from(files)); toast.success(`Đã tải lên ${files.length} ảnh`); await q.refetch() } catch (e) { toast.error(errMsg(e)) } finally { setBusy(false); if (input.current) input.current.value = '' }
  }
  const drop = (i: number) => {
    if (drag === null || drag === i) return
    const n = [...list]; const [x] = n.splice(drag, 1); n.splice(i, 0, x)
    setList(n); setDrag(null); order.mutate(n.map((m) => m.id))
  }
  return (
    <div className="space-y-4">
      {canEdit && <div className="flex items-center gap-3"><Button loading={busy} onClick={() => input.current?.click()}><Upload />Tải nhiều ảnh</Button>
        <input ref={input} type="file" multiple accept="image/*" className="hidden" onChange={(e) => void onFiles(e.target.files)} />
        <span className="text-xs text-muted-foreground">JPEG/PNG/WebP/GIF/AVIF, tối đa theo cấu hình máy chủ. Kéo thả để đổi thứ tự trang.</span></div>}
      {q.isLoading ? <Loading /> : !list.length ? <Empty text="Chương chưa có ảnh" /> : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">{list.map((m, i) => (
          <div key={m.id} draggable={canEdit} onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => drop(i)} className="group relative cursor-grab overflow-hidden rounded-lg border bg-muted">
            <img src={m.image_url} alt={`Trang ${i + 1}`} loading="lazy" className="aspect-[2/3] w-full object-cover" />
            <span className="absolute left-1 top-1 flex items-center gap-1 rounded bg-black/70 px-1.5 py-0.5 text-xs text-white"><GripVertical className="size-3" />{i + 1}</span>
            {canEdit && <Button size="icon-sm" variant="destructive" className="absolute right-1 top-1 opacity-0 group-hover:opacity-100" aria-label="Xóa ảnh" onClick={() => confirm.ask({ title: `Xóa trang ${i + 1}?`, danger: true, confirmText: 'Xóa', run: () => remove.mutate(m.id) })}><Trash2 /></Button>}
          </div>))}</div>
      )}
      {confirm.node}
    </div>
  )
}

function Versions({ chapterId, onRestored }: { chapterId: number; onRestored: () => void }) {
  const q = useGet<Obj[]>(`/admin/chapters/${chapterId}/versions`)
  const [view, setView] = useState<number | null>(null)
  const one = useGet<Obj>(view ? `/admin/chapters/${chapterId}/versions/${view}` : null)
  const restore = useAction((v: number) => post(`/admin/chapters/${chapterId}/versions/${v}/restore`), { success: 'Đã khôi phục phiên bản', onDone: onRestored })
  if (q.isLoading) return <Loading />
  return (
    <>
      <div className="rounded-lg border"><Table><TableHeader><TableRow><TableHead>Phiên bản</TableHead><TableHead>Tiêu đề</TableHead><TableHead>Ghi chú</TableHead><TableHead>Thời gian</TableHead><TableHead className="text-right" /></TableRow></TableHeader>
        <TableBody>{q.data?.map((v) => <TableRow key={v.id}><TableCell>v{v.version}</TableCell><TableCell>{v.title}</TableCell><TableCell className="text-muted-foreground">{v.note}</TableCell><TableCell>{formatDateTime(v.created_at)}</TableCell>
          <TableCell className="space-x-1 text-right"><Button size="sm" variant="ghost" onClick={() => setView(v.version)}>Xem</Button><Button size="sm" variant="outline" loading={restore.isPending} onClick={() => restore.mutate(v.version)}>Khôi phục</Button></TableCell></TableRow>)}</TableBody></Table></div>
      {view && <Dialog open onOpenChange={(o) => !o && setView(null)}><DialogContent wide><DialogHeader><DialogTitle>Phiên bản {view}</DialogTitle></DialogHeader>
        {one.isLoading ? <Loading /> : <pre className="max-h-[60vh] overflow-auto whitespace-pre-wrap rounded bg-muted p-3 text-xs">{one.data?.body ?? '(trống)'}</pre>}</DialogContent></Dialog>}
    </>
  )
}

export default function ChapterEditorPage() {
  const params = useParams()
  const nav = useNavigate()
  const { can } = useAuth()
  const chapterId = params.id ? Number(params.id) : null
  const ch = useGet<Obj>(chapterId ? `/admin/chapters/${chapterId}` : null)
  const bookId = chapterId ? ch.data?.book_id : Number(params.bookId)
  const book = useGet<Obj>(bookId ? `/admin/books/${bookId}` : null)
  const [v, setV] = useState<Obj>({ number: '', title: '', access_type: 'free', price: 0, required_tier: 0, content_format: 'html', content: '', note: '' })
  const [schedule, setSchedule] = useState('')
  const [preview, setPreview] = useState<Obj | null>(null)
  const [dirty, setDirty] = useState(false)
  const ta = useRef<HTMLTextAreaElement>(null)
  const confirm = useConfirm()

  useEffect(() => {
    const c = ch.data
    if (!c) return
    setV({ number: c.number, title: c.title ?? '', sort_order: c.sort_order, access_type: c.access_type, price: c.price, required_tier: c.required_tier, content_format: c.content?.format ?? 'html', content: c.content?.body ?? '', note: '' })
    setSchedule(toLocalInput(c.publish_at)); setDirty(false)
  }, [ch.data])
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault() }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  const set = (k: string, val: unknown) => { setV((s) => ({ ...s, [k]: val })); setDirty(true) }
  const payload = (publish?: boolean): Obj => ({
    number: Number(v.number), title: v.title || undefined, sort_order: v.sort_order === '' || v.sort_order === undefined ? undefined : Number(v.sort_order), access_type: v.access_type,
    price: v.access_type === 'paid' ? Number(v.price) : 0, required_tier: v.access_type === 'membership' ? Number(v.required_tier || 0) : 0,
    ...(v.content ? { content: v.content, content_format: v.content_format } : {}), ...(v.note ? { note: v.note } : {}), ...(publish ? { publish: true } : {}),
  })
  const save = useAction((publish: boolean) => (chapterId ? patch<Obj>(`/admin/chapters/${chapterId}`, payload()).then(async (r) => { if (publish) await post(`/admin/chapters/${chapterId}/publish`); return r }) : post<Obj>(`/admin/books/${bookId}/chapters`, payload(publish))),
    { success: 'Đã lưu chương', onDone: (r) => { setDirty(false); if (!chapterId) nav(`/admin/chapters/${r.id}`, { replace: true }) } })
  const act = useAction((path: string) => post(`/admin/chapters/${chapterId}/${path}`), { success: 'Đã cập nhật' })
  const doSchedule = useAction(() => post(`/admin/chapters/${chapterId}/schedule`, { publish_at: fromLocalInput(schedule) }), { success: 'Đã hẹn giờ xuất bản' })
  const lock = useAction((hidden: boolean) => post(`/admin/chapters/${chapterId}/lock`, { hidden }), { success: 'Đã cập nhật trạng thái chương' })
  const remove = useAction(() => del(`/admin/chapters/${chapterId}`), { success: 'Đã xóa chương', onDone: () => nav(`/admin/books/${bookId}/chapters`) })
  const check = useAction(() => get<{ ok: boolean; problems: string[] }>(`/admin/chapters/${chapterId}/check`), { noInvalidate: true, onDone: (r) => (r.ok ? toast.success('Chương đủ điều kiện xuất bản') : toast.error(r.problems.join('; '))) })
  const prev = useAction(() => get<Obj>(`/admin/chapters/${chapterId}/preview`), { noInvalidate: true, onDone: setPreview })

  function wrap(open: string, close: string) {
    const el = ta.current
    if (!el) return
    const { selectionStart: s, selectionEnd: e, value } = el
    set('content', `${value.slice(0, s)}${open}${value.slice(s, e) || 'văn bản'}${close}${value.slice(e)}`)
  }
  if (chapterId && ch.isLoading) return <Loading rows={8} />
  if (chapterId && ch.error) return <ErrorBox error={ch.error} />
  const status = ch.data?.status as string | undefined
  const isImage = book.data?.chapter_format === 'image' || book.data?.chapter_format === 'mixed'
  const canEdit = can(chapterId ? 'chapter.update' : 'chapter.create')

  return (
    <div className="space-y-6">
      <PageHeader title={<span className="flex items-center gap-2"><Link to={`/admin/books/${bookId}/chapters`} aria-label="Quay lại" className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}><ArrowLeft /></Link>{chapterId ? `Chương ${v.number || ''}` : 'Thêm chương'}{dirty && <span className="text-xs font-normal text-amber-600">• chưa lưu</span>}</span>}
        description={book.data && <>Truyện: <b>{book.data.title}</b> · định dạng {book.data.chapter_format} {status && <StatusBadge status={status} />}</>}
        actions={<>
          {chapterId && <><Button variant="outline" onClick={() => check.mutate()} loading={check.isPending}><CheckCircle2 />Kiểm tra</Button><Button variant="outline" onClick={() => prev.mutate()} loading={prev.isPending}><Eye />Xem trước</Button></>}
          {canEdit && <Button variant="outline" loading={save.isPending} disabled={!v.number && v.number !== 0} onClick={() => save.mutate(false)}>Lưu nháp</Button>}
          {can('chapter.publish') && canEdit && <Button loading={save.isPending} disabled={!v.number && v.number !== 0} onClick={() => save.mutate(true)}>Lưu & xuất bản</Button>}
        </>} />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Tabs defaultValue="content">
          <TabsList><TabsTrigger value="content">Nội dung</TabsTrigger>{chapterId && isImage && <TabsTrigger value="images">Ảnh chương</TabsTrigger>}{chapterId && <TabsTrigger value="versions">Lịch sử phiên bản</TabsTrigger>}</TabsList>
          <TabsContent value="content" className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[8rem_1fr]"><Field label="Số chương *"><Input type="number" step="0.5" value={v.number} onChange={(e) => set('number', e.target.value)} /></Field><Field label="Tên chương"><Input value={v.title} onChange={(e) => set('title', e.target.value)} /></Field></div>
            {book.data?.chapter_format !== 'image' && (
              <Field label="Nội dung">
                <div className="flex flex-wrap items-center gap-1 rounded-t-md border border-b-0 p-1">
                  <Select className="h-8 w-32" value={v.content_format} onChange={(e) => set('content_format', e.target.value)} aria-label="Định dạng"><option value="html">HTML</option><option value="plain">Văn bản thường</option><option value="markdown">Markdown</option></Select>
                  {v.content_format === 'html' && <><Button size="icon-sm" variant="ghost" aria-label="Đậm" onClick={() => wrap('<strong>', '</strong>')}><Bold /></Button><Button size="icon-sm" variant="ghost" aria-label="Nghiêng" onClick={() => wrap('<em>', '</em>')}><Italic /></Button>
                    <Button size="icon-sm" variant="ghost" aria-label="Tiêu đề" onClick={() => wrap('<h2>', '</h2>')}><Heading2 /></Button><Button size="icon-sm" variant="ghost" aria-label="Trích dẫn" onClick={() => wrap('<blockquote>', '</blockquote>')}><Quote /></Button>
                    <Button size="sm" variant="ghost" onClick={() => wrap('<p>', '</p>')}>¶</Button></>}
                  <span className="ml-auto pr-2 text-xs text-muted-foreground">{String(v.content ?? '').replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length} từ</span>
                </div>
                <Textarea ref={ta} rows={22} className="rounded-t-none font-mono text-sm" value={v.content} onChange={(e) => set('content', e.target.value)} placeholder={v.content_format === 'html' ? '<p>Nội dung chương…</p>' : 'Mỗi đoạn cách nhau một dòng trống.'} />
              </Field>
            )}
            {book.data?.chapter_format === 'image' && !chapterId && <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">Chương ảnh: hãy lưu chương trước, sau đó tải ảnh ở thẻ “Ảnh chương”.</p>}
            {chapterId && <Field label="Ghi chú phiên bản" help="Lưu cùng lịch sử chỉnh sửa"><Input value={v.note} onChange={(e) => set('note', e.target.value)} /></Field>}
          </TabsContent>
          {chapterId && isImage && <TabsContent value="images"><Images chapterId={chapterId} canEdit={canEdit} /></TabsContent>}
          {chapterId && <TabsContent value="versions"><Versions chapterId={chapterId} onRestored={() => void ch.refetch()} /></TabsContent>}
        </Tabs>
        <div className="space-y-4">
          <Card><CardHeader><CardTitle className="text-base">Quyền đọc & giá</CardTitle></CardHeader><CardContent className="space-y-3">
            <Field label="Hình thức"><Select value={v.access_type} onChange={(e) => set('access_type', e.target.value)}><option value="free">Miễn phí</option><option value="paid">Trả phí (mở khóa bằng ví)</option><option value="membership">Yêu cầu Membership</option></Select></Field>
            {v.access_type === 'paid' && <Field label="Giá mở khóa (VND)"><Input type="number" min={1} value={v.price} onChange={(e) => set('price', e.target.value)} /></Field>}
            {v.access_type === 'membership' && <Field label="Cấp Membership tối thiểu" help="0 = bất kỳ gói nào"><Input type="number" min={0} value={v.required_tier} onChange={(e) => set('required_tier', e.target.value)} /></Field>}
            <Field label="Thứ tự sắp xếp" help="Để trống: theo số chương"><Input type="number" value={v.sort_order ?? ''} onChange={(e) => set('sort_order', e.target.value)} /></Field>
          </CardContent></Card>
          {chapterId && can('chapter.publish') && (
            <Card><CardHeader><CardTitle className="text-base">Xuất bản</CardTitle></CardHeader><CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">{status !== 'published' ? <Button size="sm" loading={act.isPending} onClick={() => act.mutate('publish')}>Xuất bản ngay</Button> : <Button size="sm" variant="outline" onClick={() => act.mutate('unpublish')}>Gỡ xuất bản</Button>}
                <Button size="sm" variant="outline" onClick={() => lock.mutate(status !== 'hidden')}>{status === 'hidden' ? 'Hiện chương' : 'Khóa / ẩn chương'}</Button></div>
              <Field label="Hẹn giờ xuất bản"><Input type="datetime-local" value={schedule} onChange={(e) => setSchedule(e.target.value)} /></Field>
              <Button size="sm" variant="secondary" disabled={!schedule} loading={doSchedule.isPending} onClick={() => doSchedule.mutate()}>Đặt lịch</Button>
              {ch.data?.published_at && <p className="text-xs text-muted-foreground">Đã xuất bản {formatDateTime(ch.data.published_at)}</p>}
            </CardContent></Card>
          )}
          {chapterId && can('chapter.delete') && <Button variant="destructive" className="w-full" onClick={() => confirm.ask({ title: 'Xóa chương này?', danger: true, confirmText: 'Xóa', run: () => remove.mutate() })}><Trash2 />Xóa chương</Button>}
        </div>
      </div>
      {confirm.node}
      {preview && (
        <Dialog open onOpenChange={(o) => !o && setPreview(null)}><DialogContent wide><DialogHeader><DialogTitle>Xem trước: {preview.book.title} — chương {preview.chapter.number}</DialogTitle>
          <DialogDescription>{(preview.precheck as string[]).length ? <span className="text-destructive">Chưa đủ điều kiện xuất bản: {(preview.precheck as string[]).join('; ')}</span> : 'Nội dung đủ điều kiện xuất bản.'}</DialogDescription></DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto rounded-md border p-4">
            {preview.chapter.content?.body ? (preview.chapter.content.format === 'html' ? <div className="space-y-3 text-[15px] leading-7" dangerouslySetInnerHTML={{ __html: preview.chapter.content.body }} /> : <p className="whitespace-pre-wrap leading-7">{preview.chapter.content.body}</p>) : null}
            {(preview.chapter.images as Img[] | undefined)?.map((m) => <img key={m.id} src={m.image_url} alt="" loading="lazy" className="mx-auto max-w-full" />)}
          </div>
          <DialogFooter><Button onClick={() => setPreview(null)}>Đóng</Button></DialogFooter></DialogContent></Dialog>
      )}
    </div>
  )
}
