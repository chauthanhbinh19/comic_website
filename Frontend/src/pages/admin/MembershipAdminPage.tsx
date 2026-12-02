import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDateTime, formatMoney } from '@/lib/format'
import { post } from '@/lib/api'
import { useAction, useGet, usePaged } from '@/lib/hooks'
import { useAuth } from '@/auth/auth-context'
import type { Obj } from '@/lib/types'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Pager } from '@/components/ui/pagination'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Empty, ErrorBox, Field, Loading, PageHeader, Stat } from '@/components/common'
import { ResourcePage } from '@/components/ResourcePage'

function Members() {
  const { can } = useAuth()
  const [page, setPage] = useState(1)
  const [f, setF] = useState<Record<string, string>>({})
  const [extend, setExtend] = useState<Obj | null>(null)
  const [days, setDays] = useState('30')
  const planList = usePaged<Obj>('/admin/membership/plans', { limit: 50 })
  const list = usePaged<Obj>('/admin/membership/members', { page, limit: 20, ...f })
  const ext = useAction(() => post(`/admin/membership/users/${extend!.user_id}/extend`, { days: Number(days) }), { success: 'Đã gia hạn', onDone: () => setExtend(null) })
  const cancel = useAction((uid: number) => post(`/admin/membership/users/${uid}/cancel`), { success: 'Đã hủy gói' })
  const set = (k: string, v: string) => { setF((s) => ({ ...s, [k]: v })); setPage(1) }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Input className="w-56" placeholder="Email / tên…" value={f.q ?? ''} onChange={(e) => set('q', e.target.value)} />
        <Select className="w-40" value={f.status ?? ''} onChange={(e) => set('status', e.target.value)} aria-label="Trạng thái"><option value="">Mọi trạng thái</option>{['active', 'paused', 'expired', 'cancelled', 'pending'].map((s) => <option key={s} value={s}>{s}</option>)}</Select>
        <Select className="w-44" value={f.plan_id ?? ''} onChange={(e) => set('plan_id', e.target.value)} aria-label="Gói"><option value="">Mọi gói</option>{planList.data?.rows.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
        <Select className="w-48" value={f.expiring_in_days ?? ''} onChange={(e) => set('expiring_in_days', e.target.value)} aria-label="Sắp hết hạn"><option value="">Mọi thời hạn</option><option value="3">Hết hạn trong 3 ngày</option><option value="7">Hết hạn trong 7 ngày</option><option value="30">Hết hạn trong 30 ngày</option></Select>
      </div>
      {list.isLoading ? <Loading /> : list.error ? <ErrorBox error={list.error} /> : !list.data?.rows.length ? <Empty /> : (
        <div className="rounded-lg border"><Table><TableHeader><TableRow><TableHead>Thành viên</TableHead><TableHead>Gói</TableHead><TableHead>Trạng thái</TableHead><TableHead>Nguồn</TableHead><TableHead>Bắt đầu</TableHead><TableHead>Hết hạn</TableHead><TableHead>Tự gia hạn</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>{list.data.rows.map((m) => (
            <TableRow key={m.id}><TableCell><Link className="font-medium hover:text-primary" to={`/admin/users/${m.user_id}`}>{m.user?.display_name}</Link><p className="text-xs text-muted-foreground">{m.user?.email}</p></TableCell><TableCell>{m.plan?.name}</TableCell><TableCell><StatusBadge status={m.status} /></TableCell><TableCell><Badge variant="outline">{m.source}</Badge></TableCell>
              <TableCell className="text-xs">{formatDateTime(m.started_at)}</TableCell><TableCell className="text-xs">{formatDateTime(m.expires_at)}</TableCell><TableCell>{m.auto_renew ? '✓' : '—'}</TableCell>
              <TableCell className="space-x-1 whitespace-nowrap text-right">{can('membership.manage') && m.status === 'active' && <><Button size="sm" variant="outline" onClick={() => setExtend(m)}>Gia hạn</Button><Button size="sm" variant="ghost" onClick={() => cancel.mutate(m.user_id)}>Hủy</Button></>}</TableCell></TableRow>
          ))}</TableBody></Table></div>
      )}
      <Pager meta={list.data?.meta} onPage={setPage} />
      {extend && <Dialog open onOpenChange={(o) => !o && setExtend(null)}><DialogContent><DialogHeader><DialogTitle>Gia hạn thủ công cho {extend.user?.display_name}</DialogTitle></DialogHeader>
        <Field label="Số ngày cộng thêm (âm để trừ)"><Input type="number" value={days} onChange={(e) => setDays(e.target.value)} /></Field>
        <DialogFooter><Button variant="outline" onClick={() => setExtend(null)}>Hủy</Button><Button loading={ext.isPending} disabled={!Number(days)} onClick={() => ext.mutate()}>Áp dụng</Button></DialogFooter></DialogContent></Dialog>}
    </div>
  )
}

function Stats() {
  const { can } = useAuth()
  const q = useGet<Obj>(can('report.view') ? '/admin/dashboard/reports/memberships' : null)
  if (!q.data) return null
  return (
    <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {(q.data.active_by_plan as Obj[]).map((p) => <Stat key={p.name} label={`Đang hoạt động: ${p.name}`} value={p.n} />)}
      {(q.data.events as Obj[]).map((e) => <Stat key={e.action} label={`30 ngày: ${e.action}`} value={e.n} />)}
    </div>
  )
}

export default function MembershipAdminPage() {
  return (
    <div>
      <PageHeader title="Membership" description="Quản lý gói, quyền lợi, thành viên và gia hạn. Quy tắc: nâng cấp quy đổi phần còn lại; hạ gói chỉ sau khi gói hiện tại hết hạn." />
      <Stats />
      <Tabs defaultValue="plans"><TabsList><TabsTrigger value="plans">Gói membership</TabsTrigger><TabsTrigger value="members">Thành viên</TabsTrigger></TabsList>
        <TabsContent value="plans">
          <ResourcePage endpoint="/admin/membership/plans" restorable={false} dialogTitle="gói" perms={{ create: 'membership.manage', update: 'membership.manage', delete: 'membership.manage' }}
            toForm={(r) => ({ ...r, benefits: (r.benefits as Obj[] | undefined)?.map((b) => b.label) ?? [] })}
            fields={[{ name: 'name', label: 'Tên gói', type: 'text', required: true }, { name: 'price', label: 'Giá (VND)', type: 'number', required: true }, { name: 'duration_days', label: 'Thời hạn (ngày)', type: 'number', required: true },
              { name: 'billing_cycle', label: 'Chu kỳ', type: 'select', options: [{ value: 'monthly', label: 'Tháng' }, { value: 'quarterly', label: 'Quý' }, { value: 'yearly', label: 'Năm' }, { value: 'lifetime', label: 'Trọn đời' }, { value: 'custom', label: 'Tùy chỉnh' }], defaultValue: 'monthly' },
              { name: 'tier_level', label: 'Cấp độ', type: 'number', defaultValue: 1, help: 'Số lớn = cao hơn' }, { name: 'device_limit', label: 'Giới hạn thiết bị', type: 'number', defaultValue: 1 }, { name: 'free_unlocks_per_cycle', label: 'Lượt mở khóa miễn phí / chu kỳ', type: 'number', defaultValue: 0 },
              { name: 'unlock_discount_percent', label: '% giảm khi mở khóa chương', type: 'number', defaultValue: 0 }, { name: 'trial_days', label: 'Dùng thử (ngày)', type: 'number', defaultValue: 0 }, { name: 'sort_order', label: 'Thứ tự', type: 'number', defaultValue: 0 },
              { name: 'can_read_exclusive', label: 'Đọc truyện độc quyền', type: 'switch' }, { name: 'can_read_paid', label: 'Đọc chương trả phí', type: 'switch' }, { name: 'priority_reading', label: 'Ưu tiên đọc sớm', type: 'switch' }, { name: 'is_active', label: 'Đang bán', type: 'switch', defaultValue: true },
              { name: 'description', label: 'Mô tả', type: 'textarea', nullable: true }, { name: 'benefits', label: 'Quyền lợi hiển thị (mỗi dòng một mục)', type: 'lines' }]}
            columns={[{ header: 'Gói', cell: (r) => <span className="font-medium">{r.name}</span> }, { header: 'Giá', cell: (r) => formatMoney(r.price) }, { header: 'Thời hạn', cell: (r) => `${r.duration_days} ngày` }, { header: 'Cấp', cell: (r) => r.tier_level },
              { header: 'Quyền lợi', cell: (r) => <span className="flex flex-wrap gap-1">{r.can_read_exclusive && <Badge variant="warning">Độc quyền</Badge>}{r.can_read_paid && <Badge variant="info">Chương trả phí</Badge>}{r.free_unlocks_per_cycle > 0 && <Badge variant="outline">{r.free_unlocks_per_cycle} lượt miễn phí</Badge>}</span> },
              { header: 'Trạng thái', cell: (r) => <Badge variant={r.is_active ? 'success' : 'secondary'}>{r.is_active ? 'Đang bán' : 'Ngừng bán'}</Badge> }]} />
        </TabsContent>
        <TabsContent value="members"><Members /></TabsContent></Tabs>
    </div>
  )
}
