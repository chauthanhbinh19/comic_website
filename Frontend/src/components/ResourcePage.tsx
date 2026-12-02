import { useEffect, useState, type ReactNode } from 'react'
import { Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react'
import { del, post, patch } from '@/lib/api'
import { useAction, usePaged } from '@/lib/hooks'
import { fromLocalInput, toLocalInput } from '@/lib/format'
import { useDebounce } from '@/hooks/use-debounce'
import { useAuth } from '@/auth/auth-context'
import type { Obj } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Pager } from '@/components/ui/pagination'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { Empty, ErrorBox, Field, Loading, useConfirm } from '@/components/common'
import { ImageField } from '@/components/ImageField'

type Opt = { value: string | number; label: string }
export interface FieldDef {
  name: string; label: string; help?: string; placeholder?: string; required?: boolean; nullable?: boolean; wide?: boolean
  type: 'text' | 'textarea' | 'number' | 'select' | 'switch' | 'datetime' | 'date' | 'lines' | 'image' | 'password' | 'code'
  options?: Opt[]; defaultValue?: unknown; hideOnEdit?: boolean
}
export interface ColumnDef { header: string; cell: (row: Obj) => ReactNode; className?: string }
export interface FilterDef { name: string; label: string; options: Opt[] }
interface Props {
  title?: string; endpoint: string; columns: ColumnDef[]; fields: FieldDef[]
  perms: { create?: string; update?: string; delete?: string }
  filters?: FilterDef[]; restorable?: boolean; searchable?: boolean; createLabel?: string
  toForm?: (row: Obj) => Obj; toPayload?: (values: Obj) => Obj; rowActions?: (row: Obj) => ReactNode; dialogTitle?: string
}

function initial(fields: FieldDef[], row?: Obj, toForm?: (r: Obj) => Obj): Obj {
  const src = row ? (toForm ? toForm(row) : row) : {}
  const v: Obj = {}
  for (const f of fields) {
    const raw = src[f.name]
    if (f.type === 'switch') v[f.name] = raw ?? (f.defaultValue ?? false)
    else if (f.type === 'datetime') v[f.name] = toLocalInput(raw)
    else if (f.type === 'date') v[f.name] = raw ? String(raw).slice(0, 10) : ''
    else if (f.type === 'lines') v[f.name] = Array.isArray(raw) ? raw.join('\n') : (raw ?? '')
    else v[f.name] = raw ?? f.defaultValue ?? ''
  }
  return v
}

function toBody(fields: FieldDef[], values: Obj, editing: boolean): Obj {
  const out: Obj = {}
  for (const f of fields) {
    if (editing && f.hideOnEdit) continue
    const v = values[f.name]
    const empty = v === '' || v === undefined || v === null
    if (f.type === 'switch') { out[f.name] = Boolean(v); continue }
    if (empty) { if (editing && f.nullable) out[f.name] = null; continue }
    if (f.type === 'number') out[f.name] = Number(v)
    else if (f.type === 'datetime') out[f.name] = fromLocalInput(String(v))
    else if (f.type === 'date') out[f.name] = new Date(String(v)).toISOString()
    else if (f.type === 'lines') out[f.name] = String(v).split('\n').map((s) => s.trim()).filter(Boolean)
    else if (f.type === 'select' && typeof f.options?.[0]?.value === 'number') out[f.name] = Number(v)
    else out[f.name] = v
  }
  return out
}

export function FieldInput({ f, value, onChange }: { f: FieldDef; value: unknown; onChange: (v: unknown) => void }) {
  const str = String(value ?? '')
  switch (f.type) {
    case 'textarea': case 'lines': case 'code': return <Textarea value={str} placeholder={f.placeholder} rows={f.type === 'code' ? 10 : 4} className={f.type === 'code' ? 'font-mono text-xs' : ''} onChange={(e) => onChange(e.target.value)} />
    case 'number': return <Input type="number" value={str} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />
    case 'password': return <Input type="password" autoComplete="new-password" value={str} onChange={(e) => onChange(e.target.value)} />
    case 'datetime': return <Input type="datetime-local" value={str} onChange={(e) => onChange(e.target.value)} />
    case 'date': return <Input type="date" value={str} onChange={(e) => onChange(e.target.value)} />
    case 'switch': return <div><Switch checked={Boolean(value)} onCheckedChange={onChange} /></div>
    case 'image': return <ImageField value={str} onChange={onChange} />
    case 'select': return <Select value={str} onChange={(e) => onChange(e.target.value)}>{!f.required && <option value="">—</option>}{f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select>
    default: return <Input value={str} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />
  }
}

export function ResourcePage({ endpoint, columns, fields, perms, filters = [], restorable, searchable = true, createLabel = 'Thêm mới', toForm, toPayload, rowActions, dialogTitle = 'bản ghi' }: Props) {
  const { can } = useAuth()
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [deleted, setDeleted] = useState(false)
  const [fv, setFv] = useState<Record<string, string>>({})
  const [editing, setEditing] = useState<Obj | 'new' | null>(null)
  const dq = useDebounce(q)
  const list = usePaged<Obj>(endpoint, { page, limit: 20, q: dq, deleted: deleted || undefined, ...fv })
  const confirm = useConfirm()
  const remove = useAction((id: number) => del(`${endpoint}/${id}`), { success: 'Đã xóa' })
  const restore = useAction((id: number) => post(`${endpoint}/${id}/restore`), { success: 'Đã khôi phục' })
  useEffect(() => setPage(1), [dq, deleted, fv])
  const canEdit = !perms.update || can(perms.update)
  const canDel = !perms.delete || can(perms.delete)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {searchable && <div className="relative"><Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" /><Input className="w-56 pl-8" placeholder="Tìm kiếm…" value={q} onChange={(e) => setQ(e.target.value)} /></div>}
        {filters.map((f) => <Select key={f.name} className="w-40" value={fv[f.name] ?? ''} aria-label={f.label} onChange={(e) => setFv((s) => ({ ...s, [f.name]: e.target.value }))}><option value="">{f.label}</option>{f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select>)}
        {restorable && <label className="flex items-center gap-2 text-sm"><Checkbox checked={deleted} onChange={(e) => setDeleted(e.target.checked)} />Đã xóa</label>}
        <div className="flex-1" />
        {perms.create && can(perms.create) && <Button onClick={() => setEditing('new')}><Plus />{createLabel}</Button>}
      </div>
      {list.isLoading ? <Loading /> : list.error ? <ErrorBox error={list.error} retry={() => list.refetch()} /> : !list.data?.rows.length ? <Empty /> : (
        <div className={`rounded-lg border ${list.isPlaceholderData ? 'opacity-60' : ''}`}>
          <Table><TableHeader><TableRow>{columns.map((c) => <TableHead key={c.header} className={c.className}>{c.header}</TableHead>)}<TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader>
            <TableBody>{list.data.rows.map((row) => (
              <TableRow key={row.id}>{columns.map((c) => <TableCell key={c.header} className={c.className}>{c.cell(row)}</TableCell>)}
                <TableCell className="whitespace-nowrap text-right">
                  {rowActions?.(row)}
                  {row.deleted_at ? (canDel && <Button size="icon-sm" variant="ghost" aria-label="Khôi phục" onClick={() => restore.mutate(row.id)}><RotateCcw /></Button>) : (<>
                    {canEdit && <Button size="icon-sm" variant="ghost" aria-label="Sửa" onClick={() => setEditing(row)}><Pencil /></Button>}
                    {canDel && <Button size="icon-sm" variant="ghost" aria-label="Xóa" onClick={() => confirm.ask({ title: 'Xóa bản ghi này?', description: 'Hành động được ghi vào nhật ký quản trị.', danger: true, confirmText: 'Xóa', run: () => remove.mutate(row.id) })}><Trash2 /></Button>}
                  </>)}
                </TableCell></TableRow>
            ))}</TableBody></Table>
        </div>
      )}
      <Pager meta={list.data?.meta} onPage={setPage} />
      {confirm.node}
      {editing && <FormDialog endpoint={endpoint} fields={fields} row={editing === 'new' ? undefined : editing} toForm={toForm} toPayload={toPayload} title={dialogTitle} onClose={() => setEditing(null)} />}
    </div>
  )
}

function FormDialog({ endpoint, fields, row, toForm, toPayload, title, onClose }: { endpoint: string; fields: FieldDef[]; row?: Obj; toForm?: (r: Obj) => Obj; toPayload?: (v: Obj) => Obj; title: string; onClose: () => void }) {
  const [values, setValues] = useState<Obj>(() => initial(fields, row, toForm))
  const [errs, setErrs] = useState<Record<string, string>>({})
  const editing = Boolean(row)
  const save = useAction(() => {
    const body = toBody(fields, toPayload ? toPayload(values) : values, editing)
    return editing ? patch(`${endpoint}/${row!.id}`, body) : post(endpoint, body)
  }, { success: editing ? 'Đã cập nhật' : 'Đã tạo mới', onDone: onClose })
  function submit() {
    const e: Record<string, string> = {}
    for (const f of fields) if (f.required && !(editing && f.hideOnEdit) && (values[f.name] === '' || values[f.name] === undefined)) e[f.name] = 'Bắt buộc'
    setErrs(e)
    if (!Object.keys(e).length) save.mutate()
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent wide={fields.length > 8}>
        <DialogHeader><DialogTitle>{editing ? 'Sửa' : 'Thêm'} {title}</DialogTitle></DialogHeader>
        <div className={`grid max-h-[65vh] gap-4 overflow-y-auto pr-1 ${fields.length > 8 ? 'sm:grid-cols-2' : ''}`}>
          {fields.filter((f) => !(editing && f.hideOnEdit)).map((f) => (
            <Field key={f.name} label={f.type === 'switch' ? undefined : <>{f.label}{f.required && <span className="text-destructive">*</span>}</>} help={f.help} error={errs[f.name]} className={f.wide || f.type === 'textarea' || f.type === 'lines' || f.type === 'image' || f.type === 'code' ? 'sm:col-span-2' : ''}>
              {f.type === 'switch' ? <label className="flex items-center gap-3 text-sm font-medium"><FieldInput f={f} value={values[f.name]} onChange={(v) => setValues((s) => ({ ...s, [f.name]: v }))} />{f.label}</label>
                : <FieldInput f={f} value={values[f.name]} onChange={(v) => setValues((s) => ({ ...s, [f.name]: v }))} />}
            </Field>
          ))}
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Hủy</Button><Button loading={save.isPending} onClick={submit}>Lưu</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
