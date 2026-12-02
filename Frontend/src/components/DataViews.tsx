import { useState } from 'react'
import { usePaged } from '@/lib/hooks'
import { formatDateTime } from '@/lib/format'
import type { Obj } from '@/lib/types'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Pager } from '@/components/ui/pagination'
import { Empty, ErrorBox, Loading } from '@/components/common'
import { StatusBadge } from '@/components/ui/badge'

const DATE_KEY = /(_at|^at|^day|^bucket)$/
const HIDE = /^(password|token|id$|.*_id$|updated_at|deleted_at|payload|.*_data)$/
export function renderCell(key: string, v: unknown) {
  if (v === null || v === undefined || v === '') return <span className="text-muted-foreground">—</span>
  if (key === 'status') return <StatusBadge status={String(v)} />
  if (typeof v === 'boolean') return v ? '✓' : '✗'
  if (typeof v === 'string' && DATE_KEY.test(key) && !Number.isNaN(Date.parse(v))) return formatDateTime(v)
  if (typeof v === 'number') return v.toLocaleString('vi-VN')
  if (typeof v === 'object') return <span className="text-xs text-muted-foreground">{JSON.stringify(v).slice(0, 80)}</span>
  const s = String(v)
  return <span title={s} className="block max-w-72 truncate">{s}</span>
}

// Table that derives its columns from the rows (used for audit logs, per-user activity tabs, reports…)
export function ObjectTable({ rows, keys, empty = 'Không có dữ liệu' }: { rows: Obj[]; keys?: string[]; empty?: string }) {
  if (!rows.length) return <Empty text={empty} />
  const cols = keys ?? [...new Set(rows.flatMap((r) => Object.keys(r)))].filter((k) => !HIDE.test(k) || k === 'user_id' || k === 'id').slice(0, 10)
  return (
    <div className="rounded-lg border"><Table><TableHeader><TableRow>{cols.map((c) => <TableHead key={c}>{c}</TableHead>)}</TableRow></TableHeader>
      <TableBody>{rows.map((r, i) => <TableRow key={(r.id as number | undefined) ?? i}>{cols.map((c) => <TableCell key={c}>{renderCell(c, r[c])}</TableCell>)}</TableRow>)}</TableBody></Table></div>
  )
}

export function PagedObjectTable({ url, params, keys, empty }: { url: string; params?: Obj; keys?: string[]; empty?: string }) {
  const [page, setPage] = useState(1)
  const q = usePaged<Obj>(url, { page, limit: 20, ...params })
  if (q.isLoading) return <Loading />
  if (q.error) return <ErrorBox error={q.error} retry={() => q.refetch()} />
  return <div className="space-y-3"><ObjectTable rows={q.data?.rows ?? []} keys={keys} empty={empty} /><Pager meta={q.data?.meta} onPage={setPage} /></div>
}
