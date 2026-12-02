import { useState } from 'react'
import { Play, Trash } from 'lucide-react'
import { post } from '@/lib/api'
import { useAction, useGet } from '@/lib/hooks'
import { useAuth } from '@/auth/auth-context'
import { formatDateTime, formatNumber } from '@/lib/format'
import type { Obj } from '@/lib/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ErrorBox, Loading, PageHeader, Stat } from '@/components/common'
import { ObjectTable, PagedObjectTable } from '@/components/DataViews'

function Overview() {
  const q = useGet<Obj>('/admin/system/overview')
  const health = useGet<Obj>('/health/ready')
  const clear = useAction(() => post('/admin/system/cache/clear'), { success: 'Đã xóa cache' })
  const { can } = useAuth()
  if (q.isLoading) return <Loading />
  if (!q.data) return <ErrorBox error={q.error} />
  const d = q.data
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Tình trạng" value={health.data ? <Badge variant="success">Sẵn sàng</Badge> : <Badge variant="destructive">Lỗi DB</Badge>} hint={health.data ? `DB phản hồi ${health.data.db_ms} ms` : undefined} />
        <Stat label="Uptime" value={`${Math.floor(d.uptime_seconds / 3600)} giờ`} hint={`Node ${d.node}`} />
        <Stat label="Bộ nhớ" value={`${d.memory_mb.rss} MB`} hint={`heap ${d.memory_mb.heap_used} MB`} />
        <Stat label="Database" value={`${d.database.size_mb} MB`} hint={`MySQL ${d.database.version}`} />
        <Stat label="Pool kết nối" value={d.database.pool ? `${d.database.pool.using}/${d.database.pool.size}` : '—'} hint={d.database.pool ? `chờ ${d.database.pool.waiting}` : undefined} />
        <Stat label="Ảnh chương" value={formatNumber(d.storage.chapter_images)} hint={`${(Number(d.storage.chapter_image_bytes) / 1048576).toFixed(1)} MB`} />
        <Stat label="Cache" value={`${d.cache.keys} khóa`} hint={can('system.manage') ? <button className="inline-flex items-center gap-1 underline" onClick={() => clear.mutate()}><Trash className="size-3" />Xóa cache</button> : undefined} />
        <Stat label="Load trung bình" value={(d.load_avg as number[]).map((n) => n.toFixed(2)).join(' / ')} />
      </div>
    </div>
  )
}

function Metrics() {
  const q = useGet<Obj>('/admin/system/metrics')
  if (q.isLoading) return <Loading />
  if (!q.data) return <ErrorBox error={q.error} />
  const d = q.data
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4"><Stat label="Tổng request" value={formatNumber(d.total_requests)} /><Stat label="Thời gian TB" value={`${d.avg_ms} ms`} /><Stat label="2xx / 3xx" value={`${d.by_status_class['2xx']} / ${d.by_status_class['3xx']}`} /><Stat label="4xx / 5xx" value={`${d.by_status_class['4xx']} / ${d.by_status_class['5xx']}`} /></div>
      <Card><CardHeader><CardTitle className="text-base">Lỗi 5xx gần đây (trong bộ nhớ)</CardTitle></CardHeader><CardContent><ObjectTable rows={d.recent_errors} empty="Không có lỗi" /></CardContent></Card>
      <Card><CardHeader><CardTitle className="text-base">Request chậm (&gt;1s)</CardTitle></CardHeader><CardContent><ObjectTable rows={d.slow_requests} empty="Không có" /></CardContent></Card>
      <p className="text-xs text-muted-foreground">Số liệu reset khi khởi động lại máy chủ. Dùng công cụ APM/log tập trung cho môi trường production.</p>
    </div>
  )
}

function Jobs() {
  const { can } = useAuth()
  const q = useGet<Record<string, Obj>>('/admin/system/jobs')
  const run = useAction((name: string) => post(`/admin/system/jobs/${name}/run`), { success: 'Đã chạy tác vụ' })
  if (q.isLoading) return <Loading />
  if (!q.data) return <ErrorBox error={q.error} />
  return (
    <div className="rounded-lg border"><Table><TableHeader><TableRow><TableHead>Tác vụ nền</TableHead><TableHead>Chu kỳ</TableHead><TableHead>Số lần chạy</TableHead><TableHead>Lỗi</TableHead><TableHead>Lần cuối</TableHead><TableHead>Kết quả</TableHead><TableHead /></TableRow></TableHeader>
      <TableBody>{Object.entries(q.data).map(([name, s]) => <TableRow key={name}><TableCell className="font-mono text-xs">{name}</TableCell><TableCell>{Math.round((s.every_ms ?? 0) / 1000)}s</TableCell><TableCell>{s.runs}</TableCell>
        <TableCell>{s.failures ? <Badge variant="destructive">{s.failures}</Badge> : 0}{s.last_error && <p className="max-w-48 truncate text-xs text-destructive" title={s.last_error}>{s.last_error}</p>}</TableCell>
        <TableCell className="text-xs">{s.last_run_at ? formatDateTime(s.last_run_at) : '—'} {s.last_ms !== undefined && `(${s.last_ms}ms)`}</TableCell><TableCell className="text-xs">{String(s.last_result ?? '')}</TableCell>
        <TableCell className="text-right">{can('system.manage') && <Button size="sm" variant="outline" loading={run.isPending && run.variables === name} onClick={() => run.mutate(name)}><Play />Chạy ngay</Button>}</TableCell></TableRow>)}</TableBody></Table></div>
  )
}

function AuditLogs() {
  const [f, setF] = useState<Record<string, string>>({})
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }))
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2"><Input className="w-40" placeholder="Hành động (vd: book.)" value={f.action ?? ''} onChange={(e) => set('action', e.target.value)} /><Input className="w-40" placeholder="Loại đối tượng" value={f.entity_type ?? ''} onChange={(e) => set('entity_type', e.target.value)} />
        <Input className="w-32" placeholder="ID đối tượng" value={f.entity_id ?? ''} onChange={(e) => set('entity_id', e.target.value)} /><Input className="w-32" type="number" placeholder="ID người thực hiện" value={f.actor_id ?? ''} onChange={(e) => set('actor_id', e.target.value)} /></div>
      <PagedObjectTable url="/admin/system/audit-logs" params={f} keys={['created_at', 'actor_id', 'actor_type', 'action', 'entity_type', 'entity_id', 'ip', 'request_id']} empty="Chưa có nhật ký" />
    </div>
  )
}
function SecurityLogs() {
  const [success, setSuccess] = useState('')
  return (
    <div className="space-y-4"><Select className="w-48" value={success} onChange={(e) => setSuccess(e.target.value)} aria-label="Kết quả"><option value="">Tất cả lần đăng nhập</option><option value="false">Thất bại</option><option value="true">Thành công</option></Select>
      <PagedObjectTable url="/admin/system/security-logs" params={{ success }} keys={['created_at', 'identifier', 'user_id', 'success', 'reason', 'ip', 'user_agent']} empty="Chưa có nhật ký" /></div>
  )
}

export default function SystemPage() {
  const { can } = useAuth()
  return (
    <div>
      <PageHeader title="Hệ thống & nhật ký" description="Giám sát tình trạng, tác vụ nền, nhật ký quản trị và bảo mật" />
      <Tabs defaultValue="overview"><TabsList><TabsTrigger value="overview">Tình trạng</TabsTrigger><TabsTrigger value="metrics">API & lỗi</TabsTrigger><TabsTrigger value="jobs">Tác vụ nền</TabsTrigger>{can('audit.view') && <><TabsTrigger value="audit">Nhật ký quản trị</TabsTrigger><TabsTrigger value="security">Nhật ký đăng nhập</TabsTrigger></>}</TabsList>
        <TabsContent value="overview"><Overview /></TabsContent><TabsContent value="metrics"><Metrics /></TabsContent><TabsContent value="jobs"><Jobs /></TabsContent><TabsContent value="audit"><AuditLogs /></TabsContent><TabsContent value="security"><SecurityLogs /></TabsContent></Tabs>
    </div>
  )
}
