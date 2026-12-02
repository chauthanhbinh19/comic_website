import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { download } from '@/lib/api'
import { useAction, useGet } from '@/lib/hooks'
import { useAuth } from '@/auth/auth-context'
import type { Obj } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { ErrorBox, Loading, PageHeader, Stat } from '@/components/common'
import { ObjectTable } from '@/components/DataViews'

const LABEL: Record<string, string> = { users: 'Người dùng', books: 'Truyện', chapters: 'Chương', reading: 'Lượt đọc', revenue: 'Doanh thu', memberships: 'Membership', payments: 'Thanh toán', ads: 'Quảng cáo & mã giảm giá',
  engagement: 'Tương tác', conversion: 'Chuyển đổi miễn phí → trả phí', retention: 'Giữ chân người dùng', returning_users: 'Người dùng quay lại', drop_off: 'Truyện có tỷ lệ bỏ đọc cao' }

export default function ReportsPage() {
  const { can } = useAuth()
  const names = useGet<string[]>('/admin/dashboard/reports')
  const [name, setName] = useState('revenue')
  const [days, setDays] = useState(30)
  const range = useMemo(() => ({ from: new Date(Date.now() - days * 86400000).toISOString(), to: new Date().toISOString() }), [days])
  const q = useGet<Obj | Obj[]>(`/admin/dashboard/reports/${name}`, range)
  const exp = useAction(() => download(`/admin/dashboard/reports/${name}`, { ...range, format: 'csv' }, `bao-cao-${name}.csv`), { success: 'Đã xuất CSV', noInvalidate: true })
  const sections = useMemo(() => (Array.isArray(q.data) ? { data: q.data } : q.data ?? {}) as Obj, [q.data])
  return (
    <div>
      <PageHeader title="Báo cáo & phân tích" description="Số liệu tổng hợp trực tiếp từ cơ sở dữ liệu" actions={can('report.export') && <Button variant="outline" loading={exp.isPending} onClick={() => exp.mutate()}><Download />Xuất CSV</Button>} />
      <div className="mb-5 flex flex-wrap gap-2">
        <Select className="w-64" value={name} onChange={(e) => setName(e.target.value)} aria-label="Báo cáo">{(names.data ?? Object.keys(LABEL)).map((n) => <option key={n} value={n}>{LABEL[n] ?? n}</option>)}</Select>
        <Select className="w-40" value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Khoảng thời gian"><option value={7}>7 ngày</option><option value={30}>30 ngày</option><option value={90}>90 ngày</option><option value={365}>1 năm</option></Select>
      </div>
      {q.isLoading ? <Loading rows={5} /> : q.error ? <ErrorBox error={q.error} retry={() => q.refetch()} /> : (
        <div className="space-y-5">{Object.entries(sections).map(([k, v]) => (
          <Card key={k}><CardHeader><CardTitle className="text-base">{k}</CardTitle></CardHeader><CardContent>
            {Array.isArray(v) ? <ObjectTable rows={v as Obj[]} /> : v && typeof v === 'object' ? (
              <div className="grid gap-3 sm:grid-cols-4">{Object.entries(v as Obj).map(([a, b]) => <Stat key={a} label={a} value={typeof b === 'object' && b ? Object.entries(b as Obj).map(([x, y]) => `${x}: ${y}`).join(' · ') : String(b ?? '—')} />)}</div>
            ) : <Stat label={k} value={String(v)} />}
          </CardContent></Card>
        ))}</div>
      )}
      <p className="mt-4 text-xs text-muted-foreground">Báo cáo nguồn truy cập (referrer) chưa có vì Backend chưa ghi nhận nguồn truy cập.</p>
    </div>
  )
}
