import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FileText, Plus, X } from 'lucide-react'
import { patch, post } from '@/lib/api'
import { useAction, useGet, usePaged } from '@/lib/hooks'
import { useAuth } from '@/auth/auth-context'
import { useDebounce } from '@/hooks/use-debounce'
import { fromLocalInput, toLocalInput, CONTENT_TYPES, BOOK_STATUS, ACCESS_TYPE } from '@/lib/format'
import type { Category, Obj } from '@/lib/types'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { ErrorBox, Field, Loading, PageHeader } from '@/components/common'
import { ImageField } from '@/components/ImageField'

interface AuthorRow { author_id: number; name: string; role: string }
const ROLES = [{ value: 'author', label: 'Tác giả' }, { value: 'translator', label: 'Dịch giả' }, { value: 'artist', label: 'Họa sĩ' }, { value: 'publisher', label: 'NXB' }]
const flat = (cs: Category[]): Category[] => cs.flatMap((c) => [c, ...flat(c.children ?? [])])

function Picker({ endpoint, placeholder, onPick }: { endpoint: string; placeholder: string; onPick: (o: Obj) => void }) {
  const [q, setQ] = useState('')
  const dq = useDebounce(q, 300)
  const res = usePaged<Obj>(dq.trim() ? endpoint : null, { q: dq, limit: 8 })
  return (
    <div className="relative">
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} />
      {q.trim() && res.data && (
        <div className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-md border bg-popover p-1 shadow-lg">
          {res.data.rows.length ? res.data.rows.map((o) => <button key={o.id} type="button" className="block w-full rounded px-2 py-1.5 text-left text-sm hover:bg-accent" onClick={() => { onPick(o); setQ('') }}>{o.name}</button>) : <p className="p-2 text-sm text-muted-foreground">Không có kết quả</p>}
        </div>
      )}
    </div>
  )
}

export default function BookFormPage() {
  const { id } = useParams()
  const isNew = !id
  const nav = useNavigate()
  const { can } = useAuth()
  const existing = useGet<Obj>(isNew ? null : `/admin/books/${id}`)
  const cats = useGet<Category[]>('/categories')
  const [v, setV] = useState<Obj>({ title: '', content_type: 'novel', language: 'vi', age_rating: 'all', audience: 'all', status: 'ongoing', access_type: 'free', is_hidden: false, is_featured: false, is_recommended: false, is_exclusive: false })
  const [authors, setAuthors] = useState<AuthorRow[]>([])
  const [catIds, setCatIds] = useState<number[]>([])
  const [tags, setTags] = useState<{ id: number; name: string }[]>([])
  const [alts, setAlts] = useState('')
  const [schedule, setSchedule] = useState('')

  useEffect(() => {
    const b = existing.data
    if (!b) return
    setV({ ...b, released_at: toLocalInput(b.released_at) })
    setAuthors(((b.authors as Obj[]) ?? []).map((a) => ({ author_id: a.id, name: a.name, role: a.BookAuthor?.role ?? 'author' })))
    setCatIds(((b.categories as Obj[]) ?? []).map((c) => c.id))
    setTags(((b.tags as Obj[]) ?? []).map((t) => ({ id: t.id, name: t.name })))
    setAlts(((b.alt_titles as Obj[]) ?? []).map((a) => a.title).join('\n'))
  }, [existing.data])

  const set = (k: string, val: unknown) => setV((s) => ({ ...s, [k]: val }))
  const NULLABLE = ['original_title', 'description', 'cover_url', 'background_url', 'banner_url', 'country', 'source', 'publisher', 'copyright_info']
  const body = () => {
    const out: Obj = {}
    for (const k of ['title', 'original_title', 'slug', 'description', 'content_type', 'chapter_format', 'cover_url', 'background_url', 'banner_url', 'language', 'country', 'source', 'publisher', 'age_rating', 'audience', 'status', 'access_type', 'copyright_info']) {
      const val = v[k]
      if (val === '' || val === undefined || val === null) { if (!isNew && NULLABLE.includes(k)) out[k] = null } else out[k] = val
    }
    for (const k of ['is_hidden', 'is_featured', 'is_recommended', 'is_exclusive']) out[k] = Boolean(v[k])
    out.released_at = v.released_at ? fromLocalInput(v.released_at) : isNew ? undefined : null
    out.authors = authors.map((a) => ({ author_id: a.author_id, role: a.role }))
    out.category_ids = catIds
    out.tag_ids = tags.map((t) => t.id)
    out.alt_titles = alts.split('\n').map((s) => s.trim()).filter(Boolean)
    return out
  }
  const save = useAction(() => (isNew ? post<Obj>('/admin/books', body()) : patch<Obj>(`/admin/books/${id}`, body())), {
    success: isNew ? 'Đã tạo truyện' : 'Đã lưu thay đổi', onDone: (b) => { if (isNew) nav(`/admin/books/${b.id}`, { replace: true }) },
  })
  const pub = useAction((a: 'publish' | 'unpublish' | 'schedule') => post(`/admin/books/${id}/${a}`, a === 'schedule' ? { publish_at: fromLocalInput(schedule) } : undefined), { success: 'Đã cập nhật trạng thái xuất bản' })

  if (!isNew && existing.isLoading) return <Loading rows={8} />
  if (!isNew && existing.error) return <ErrorBox error={existing.error} />
  const canSave = can(isNew ? 'book.create' : 'book.update')
  const textField = (k: string, label: string, props: { help?: string; required?: boolean; placeholder?: string } = {}) => <Field label={label} help={props.help}><Input value={v[k] ?? ''} placeholder={props.placeholder} onChange={(e) => set(k, e.target.value)} /></Field>
  const sel = (k: string, label: string, opts: Record<string, string>) => <Field label={label}><Select value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)}>{Object.entries(opts).map(([a, b]) => <option key={a} value={a}>{b}</option>)}</Select></Field>

  return (
    <div className="space-y-6">
      <PageHeader title={isNew ? 'Thêm truyện' : v.title || 'Sửa truyện'} description={!isNew && <span className="flex items-center gap-2">ID #{id} · <StatusBadge status={v.publish_status} /></span>}
        actions={<>
          {!isNew && <Link to={`/admin/books/${id}/chapters`} className={buttonVariants({ variant: 'outline' })}><FileText />Quản lý chương</Link>}
          {canSave && <Button loading={save.isPending} disabled={!v.title?.trim()} onClick={() => save.mutate()}>{isNew ? 'Tạo truyện' : 'Lưu thay đổi'}</Button>}
        </>} />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Card><CardHeader><CardTitle>Thông tin chính</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">{textField('title', 'Tên truyện *')}</div>{textField('original_title', 'Tên gốc')}{textField('slug', 'Slug', { help: 'Để trống để tự tạo' })}
            <div className="sm:col-span-2"><Field label="Tên khác / tên thay thế" help="Mỗi dòng một tên (dùng cho tìm kiếm)"><Textarea rows={3} value={alts} onChange={(e) => setAlts(e.target.value)} /></Field></div>
            <div className="sm:col-span-2"><Field label="Giới thiệu"><Textarea rows={6} value={v.description ?? ''} onChange={(e) => set('description', e.target.value)} /></Field></div>
            {sel('content_type', 'Loại nội dung', CONTENT_TYPES)}
            <Field label="Định dạng chương" help="Để trống: tự chọn theo loại nội dung"><Select value={v.chapter_format ?? ''} onChange={(e) => set('chapter_format', e.target.value)}><option value="">Tự động</option><option value="text">Văn bản</option><option value="image">Hình ảnh</option><option value="mixed">Kết hợp</option></Select></Field>
            {sel('status', 'Tình trạng', BOOK_STATUS)}{sel('access_type', 'Hình thức', ACCESS_TYPE)}
            {sel('age_rating', 'Độ tuổi', { all: 'Mọi lứa tuổi', '13': '13+', '16': '16+', '18': '18+' })}{sel('audience', 'Đối tượng', { all: 'Tất cả', male: 'Nam', female: 'Nữ', teen: 'Thiếu niên' })}
            {textField('language', 'Ngôn ngữ (mã)', { placeholder: 'vi' })}{textField('country', 'Quốc gia')}{textField('publisher', 'Nhà xuất bản')}{textField('source', 'Nguồn truyện')}
            <Field label="Ngày phát hành"><Input type="datetime-local" value={v.released_at ?? ''} onChange={(e) => set('released_at', e.target.value)} /></Field>
            <div className="sm:col-span-2"><Field label="Thông tin bản quyền"><Textarea rows={3} value={v.copyright_info ?? ''} onChange={(e) => set('copyright_info', e.target.value)} /></Field></div>
          </CardContent></Card>
          <Card><CardHeader><CardTitle>Tác giả & người sáng tạo</CardTitle></CardHeader><CardContent className="space-y-3">
            {authors.map((a, i) => (
              <div key={`${a.author_id}-${i}`} className="flex items-center gap-2"><span className="flex-1 truncate text-sm font-medium">{a.name}</span>
                <Select className="w-36" value={a.role} onChange={(e) => setAuthors((s) => s.map((x, j) => (j === i ? { ...x, role: e.target.value } : x)))}>{ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</Select>
                <Button variant="ghost" size="icon-sm" aria-label="Gỡ" onClick={() => setAuthors((s) => s.filter((_, j) => j !== i))}><X /></Button></div>
            ))}
            <Picker endpoint="/admin/authors" placeholder="Tìm tác giả / dịch giả / họa sĩ để thêm…" onPick={(o) => setAuthors((s) => [...s, { author_id: o.id, name: o.name, role: o.type === 'group' ? 'translator' : (o.type as string) }])} />
            <p className="text-xs text-muted-foreground">Chưa có hồ sơ? Tạo ở mục <Link to="/admin/authors" className="text-primary underline">Tác giả</Link>.</p>
          </CardContent></Card>
          <Card><CardHeader><CardTitle>Thể loại & tag</CardTitle></CardHeader><CardContent className="space-y-4">
            <div className="grid max-h-56 gap-2 overflow-y-auto sm:grid-cols-3">{flat(cats.data ?? []).map((c) => <label key={c.id} className="flex items-center gap-2 text-sm"><Checkbox checked={catIds.includes(c.id)} onChange={(e) => setCatIds((s) => (e.target.checked ? [...s, c.id] : s.filter((x) => x !== c.id)))} />{c.name}</label>)}</div>
            <div className="flex flex-wrap gap-1.5">{tags.map((t) => <Badge key={t.id} variant="secondary" className="gap-1">#{t.name}<button aria-label="Gỡ tag" onClick={() => setTags((s) => s.filter((x) => x.id !== t.id))}><X className="size-3" /></button></Badge>)}</div>
            <Picker endpoint="/admin/tags" placeholder="Tìm tag để thêm…" onPick={(o) => setTags((s) => (s.some((x) => x.id === o.id) ? s : [...s, { id: o.id, name: o.name }]))} />
          </CardContent></Card>
        </div>
        <div className="space-y-6">
          {!isNew && can('book.publish') && (
            <Card><CardHeader><CardTitle>Xuất bản</CardTitle></CardHeader><CardContent className="space-y-3">
              <p className="text-sm">Trạng thái: <StatusBadge status={v.publish_status} /></p>
              <p className="text-xs text-muted-foreground">Cần có ảnh bìa và phần giới thiệu trước khi xuất bản.</p>
              <div className="flex gap-2"><Button size="sm" loading={pub.isPending} disabled={v.publish_status === 'published'} onClick={() => pub.mutate('publish')}>Xuất bản ngay</Button>
                <Button size="sm" variant="outline" disabled={v.publish_status !== 'published'} onClick={() => pub.mutate('unpublish')}>Ngừng xuất bản</Button></div>
              <Field label="Hẹn giờ xuất bản"><div className="flex gap-2"><Input type="datetime-local" value={schedule} onChange={(e) => setSchedule(e.target.value)} /><Button size="sm" variant="outline" disabled={!schedule} onClick={() => pub.mutate('schedule')}><Plus />Hẹn</Button></div></Field>
            </CardContent></Card>
          )}
          <Card><CardHeader><CardTitle>Nhãn hiển thị</CardTitle></CardHeader><CardContent className="space-y-3">
            {([['is_featured', 'Truyện nổi bật'], ['is_recommended', 'Truyện đề xuất'], ['is_exclusive', 'Truyện độc quyền (chỉ thành viên)'], ['is_hidden', 'Ẩn khỏi độc giả']] as const).map(([k, label]) => (
              <label key={k} className="flex items-center justify-between gap-3 text-sm">{label}<Switch checked={Boolean(v[k])} onCheckedChange={(x) => set(k, x)} /></label>))}
          </CardContent></Card>
          <Card><CardHeader><CardTitle>Hình ảnh</CardTitle></CardHeader><CardContent className="space-y-4">
            <Field label="Ảnh bìa"><ImageField value={v.cover_url} onChange={(u) => set('cover_url', u)} /></Field>
            <Field label="Ảnh nền"><ImageField value={v.background_url} onChange={(u) => set('background_url', u)} /></Field>
            <Field label="Banner"><ImageField value={v.banner_url} onChange={(u) => set('banner_url', u)} /></Field>
          </CardContent></Card>
        </div>
      </div>
    </div>
  )
}
