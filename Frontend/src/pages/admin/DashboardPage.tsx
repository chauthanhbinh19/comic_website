import { useMemo, useState } from 'react'
import { AlertTriangle, Info } from 'lucide-react'
import { useGet } from '@/lib/hooks'
import { formatDateTime, formatMoney, formatNumber } from '@/lib/format'
import type { Obj } from '@/lib/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { StatusBadge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { BarChart, LineChart } from '@/components/charts'
import { ErrorBox, Loading, PageHeader, Stat } from '@/components/common'

export default function DashboardPage() {
  const [days, setDays] = useState(30)
  const range = useMemo(() => ({ from: new Date(Date.now() - days * 86400000).toISOString(), to: new Date().toISOString() }), [days])
  const o = useGet<Obj>('/admin/dashboard/overview', range)
  const revenue = useGet<Obj[]>('/admin/dashboard/series/revenue', { ...range, interval: 'day' })
  const users = useGet<Obj[]>('/admin/dashboard/series/new_users', { ...range, interval: 'day' })
  const views = useGet<Obj[]>('/admin/dashboard/series/views', { ...range, interval: 'day' })
  const d = o.data
  const pts = (rows: Obj[] | undefined) => (rows ?? []).map((r) => ({ label: String(r.bucket), value: Number(r.value) }))
  return (
    <div className="space-y-6">
      <PageHeader title="Tổng quan" description="Số liệu thời gian thực từ hệ thống" actions={
        <Select className="w-40" value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Khoảng thời gian"><option value={7}>7 ngày</option><option value={30}>30 ngày</option><option value={90}>90 ngày</option><option value={365}>1 năm</option></Select>} />
      {o.isLoading ? <Loading rows={6} /> : o.error || !d ? <ErrorBox error={o.error} retry={() => o.refetch()} /> : (
        <>
          {(d.alerts as Obj[]).length > 0 && (
            <div className="space-y-2">{(d.alerts as Obj[]).map((a) => (
              <div key={a.code} className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${a.level === 'warning' ? 'border-amber-500/50 bg-amber-500/10' : 'bg-muted/40'}`}>{a.level === 'warning' ? <AlertTriangle className="size-4 text-amber-600" /> : <Info className="size-4 text-sky-600" />}{a.message}</div>
            ))}</div>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Doanh thu (kỳ)" value={formatMoney(d.revenue.range)} hint={`Hôm nay ${formatMoney(d.revenue.today)} · Tháng ${formatMoney(d.revenue.this_month)}`} />
            <Stat label="Người dùng" value={formatNumber(d.totals.users)} hint={`+${formatNumber(d.totals.new_users)} mới · ${formatNumber(d.totals.active_users_30d)} hoạt động 30 ngày`} />
            <Stat label="Thành viên trả phí" value={formatNumber(d.totals.paid_members)} hint={`${formatNumber(d.totals.active_memberships)} membership đang hoạt động · chuyển đổi ${(d.conversion_rate * 100).toFixed(1)}%`} />
            <Stat label="Giao dịch" value={`${formatNumber(d.transactions.succeeded)} thành công`} hint={`${formatNumber(d.transactions.failed)} thất bại · ${formatNumber(d.transactions.pending)} chờ`} />
            <Stat label="Truyện" value={formatNumber(d.totals.books)} hint={`${formatNumber(d.totals.published_books)} đã xuất bản`} />
            <Stat label="Chương" value={formatNumber(d.totals.chapters)} hint={`${formatNumber(d.totals.published_chapters)} đã xuất bản`} />
            <Stat label="Lượt xem chương (kỳ)" value={formatNumber(d.reading.chapter_views_in_range)} hint={`Tổng lượt đọc truyện ${formatNumber(d.reading.total_book_views)}`} />
            <Stat label="Mở khóa chương (kỳ)" value={formatNumber(d.reading.chapter_unlocks_in_range)} hint={`${formatNumber(d.reading.reads_in_range)} lượt đọc ghi nhận`} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card><CardHeader><CardTitle className="text-base">Doanh thu theo ngày</CardTitle></CardHeader><CardContent><LineChart data={pts(revenue.data)} format={formatMoney} /></CardContent></Card>
            <Card><CardHeader><CardTitle className="text-base">Lượt xem chương</CardTitle></CardHeader><CardContent><LineChart data={pts(views.data)} /></CardContent></Card>
            <Card><CardHeader><CardTitle className="text-base">Người dùng mới</CardTitle></CardHeader><CardContent><LineChart data={pts(users.data)} /></CardContent></Card>
            <Card><CardHeader><CardTitle className="text-base">Top truyện theo lượt đọc</CardTitle></CardHeader><CardContent><BarChart data={(d.top_books_by_views as Obj[]).map((b) => ({ label: b.title, value: Number(b.views) }))} /></CardContent></Card>
            <Card><CardHeader><CardTitle className="text-base">Top truyện theo doanh thu mở khóa</CardTitle></CardHeader><CardContent><BarChart format={formatMoney} data={(d.top_books_by_revenue as Obj[]).map((b) => ({ label: b.title, value: Number(b.revenue) }))} /></CardContent></Card>
            <Card><CardHeader><CardTitle className="text-base">Top chương được đọc</CardTitle></CardHeader><CardContent><BarChart data={(d.top_chapters_by_views as Obj[]).map((c) => ({ label: `${c.book_title} - c.${c.number}`, value: Number(c.views) }))} /></CardContent></Card>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card><CardHeader><CardTitle className="text-base">Giao dịch gần đây</CardTitle></CardHeader><CardContent>
              <Table><TableHeader><TableRow><TableHead>Mã</TableHead><TableHead>Người dùng</TableHead><TableHead className="text-right">Số tiền</TableHead><TableHead>Trạng thái</TableHead></TableRow></TableHeader>
                <TableBody>{(d.recent_transactions as Obj[]).map((t) => <TableRow key={t.code}><TableCell className="font-mono text-xs">{t.code}</TableCell><TableCell className="max-w-32 truncate">{t.email}</TableCell><TableCell className="text-right">{formatMoney(t.amount)}</TableCell><TableCell><StatusBadge status={t.status} /></TableCell></TableRow>)}</TableBody></Table></CardContent></Card>
            <Card><CardHeader><CardTitle className="text-base">Hoạt động đọc gần đây</CardTitle></CardHeader><CardContent>
              <ul className="space-y-2 text-sm">{(d.recent_activity as Obj[]).map((a, i) => <li key={i} className="flex justify-between gap-2"><span className="truncate"><b>{a.display_name}</b> đọc {a.book_title} c.{a.chapter}</span><span className="shrink-0 text-xs text-muted-foreground">{formatDateTime(a.created_at)}</span></li>)}</ul></CardContent></Card>
          </div>
        </>
      )}
    </div>
  )
}
