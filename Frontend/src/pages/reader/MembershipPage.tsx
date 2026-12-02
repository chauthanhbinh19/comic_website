import { useState } from 'react'
import { Check, Crown, Minus } from 'lucide-react'
import { useAuth } from '@/auth/auth-context'
import { post, put, errMsg } from '@/lib/api'
import { useAction, useGet, usePaged } from '@/lib/hooks'
import { formatDate, formatDateTime, formatMoney } from '@/lib/format'
import { useNavigate } from 'react-router-dom'
import type { Obj, Plan, Wallet } from '@/lib/types'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Empty, ErrorBox, Field, Loading, PageHeader } from '@/components/common'
import { ProviderPicker } from './PaymentDialog'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { useQuery } from '@tanstack/react-query'

interface Quote { plan_id: number; action: string; price: number; proration_credit: number; coupon_discount: number; total: number; expires_at: string }
const ACTION: Record<string, string> = { subscribe: 'Đăng ký mới', renew: 'Gia hạn', upgrade: 'Nâng cấp (quy đổi phần còn lại của gói cũ)' }

function SubscribeDialog({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const nav = useNavigate()
  const [coupon, setCoupon] = useState('')
  const [applied, setApplied] = useState('')
  const [method, setMethod] = useState('wallet')
  const wallet = useGet<Wallet>('/me/wallet')
  const providers = useGet<string[]>('/payments/providers')
  const quote = useQuery({ queryKey: ['quote', plan.id, applied], queryFn: () => post<Quote>('/me/membership/quote', { plan_id: plan.id, coupon_code: applied || undefined }), retry: false })
  const [idem] = useState(() => crypto.randomUUID())
  const total = quote.data?.total ?? 0
  const balance = Number(wallet.data?.balance ?? 0) + Number(wallet.data?.promo_balance ?? 0)
  const pay = useAction(async () => {
    if (method === 'wallet') return post('/me/membership/subscribe/wallet', { plan_id: plan.id, coupon_code: applied || undefined })
    return post<{ pay_url: string | null }>('/payments/membership', { plan_id: plan.id, provider: method, coupon_code: applied || undefined }, { 'Idempotency-Key': idem })
  }, { onDone: (r) => { const url = (r as { pay_url?: string | null } | undefined)?.pay_url; if (url) window.location.href = url; else { toast.success('Kích hoạt Membership thành công'); onClose() } } })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Đăng ký gói {plan.name}</DialogTitle><DialogDescription>{plan.duration_days} ngày · {formatMoney(plan.price)}</DialogDescription></DialogHeader>
        {quote.isLoading ? <Loading rows={3} /> : quote.error ? <ErrorBox error={quote.error} /> : quote.data && (
          <div className="space-y-1 rounded-lg border p-3 text-sm">
            <p className="font-medium">{ACTION[quote.data.action] ?? quote.data.action}</p>
            <p className="flex justify-between"><span>Giá gói</span><span>{formatMoney(quote.data.price)}</span></p>
            {quote.data.proration_credit > 0 && <p className="flex justify-between text-emerald-600"><span>Quy đổi gói cũ</span><span>-{formatMoney(quote.data.proration_credit)}</span></p>}
            {quote.data.coupon_discount > 0 && <p className="flex justify-between text-emerald-600"><span>Mã giảm giá</span><span>-{formatMoney(quote.data.coupon_discount)}</span></p>}
            <p className="flex justify-between border-t pt-1 text-base font-semibold"><span>Thanh toán</span><span>{formatMoney(quote.data.total)}</span></p>
            <p className="text-xs text-muted-foreground">Hiệu lực đến {formatDate(quote.data.expires_at)}</p>
          </div>
        )}
        <Field label="Mã giảm giá"><div className="flex gap-2"><Input value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder="NHAPMA" /><Button variant="outline" onClick={() => setApplied(coupon.trim())}>Áp dụng</Button></div>
          {quote.error && applied && <p className="text-xs text-destructive">{errMsg(quote.error)}</p>}</Field>
        {total > 0 && (
          <Field label="Thanh toán bằng">
            <div className="grid gap-2">
              <button type="button" onClick={() => setMethod('wallet')} className={cn('flex items-center justify-between rounded-md border px-3 py-2 text-sm', method === 'wallet' ? 'border-primary bg-primary/10' : 'hover:bg-accent')}><span>Ví của tôi</span><span className={balance < total ? 'text-destructive' : 'text-muted-foreground'}>{formatMoney(balance)}</span></button>
              {(providers.data ?? []).length > 0 && <ProviderPicker value={method} onChange={setMethod} providers={providers.data ?? []} />}
            </div>
            {method === 'wallet' && balance < total && <button className="text-left text-xs text-primary underline" onClick={() => nav('/wallet')}>Số dư không đủ — nạp thêm tiền</button>}
          </Field>
        )}
        <DialogFooter><Button variant="outline" onClick={onClose}>Hủy</Button>
          <Button loading={pay.isPending} disabled={!quote.data || (total > 0 && method === 'wallet' && balance < total)} onClick={() => pay.mutate()}>{total === 0 ? 'Kích hoạt' : `Thanh toán ${formatMoney(total)}`}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Current() {
  const q = useGet<{ membership: Obj | null; entitlements: Obj }>('/me/membership')
  const auto = useAction((v: boolean) => put('/me/membership/auto-renew', { auto_renew: v }), { success: 'Đã cập nhật' })
  const pause = useAction(() => post('/me/membership/pause'), { success: 'Đã tạm dừng Membership' })
  if (!q.data) return null
  const m = q.data.membership
  if (!m) return <Card className="border-dashed"><CardContent className="py-2 text-sm text-muted-foreground">Bạn chưa có Membership đang hoạt động.</CardContent></Card>
  return (
    <Card className="border-amber-500/40 bg-amber-500/5">
      <CardHeader><CardTitle className="flex items-center gap-2"><Crown className="size-5 text-amber-500" />Gói hiện tại: {m.plan.name} <StatusBadge status={m.status} /></CardTitle>
        <CardDescription>Hiệu lực đến {formatDateTime(m.expires_at)} · còn {q.data.entitlements.free_unlocks_remaining} lượt mở khóa miễn phí</CardDescription></CardHeader>
      <CardContent className="flex flex-wrap items-center gap-6 text-sm">
        <label className="flex items-center gap-2"><Switch checked={m.auto_renew} onCheckedChange={(v) => auto.mutate(v)} />Tự động gia hạn</label>
        <Button variant="outline" size="sm" loading={pause.isPending} onClick={() => pause.mutate()}>Tạm dừng</Button>
      </CardContent>
    </Card>
  )
}

export default function MembershipPage() {
  const { user } = useAuth()
  const nav = useNavigate()
  const plans = useGet<Plan[]>('/membership/plans')
  const history = usePaged<Obj>(user ? '/me/membership/history' : null, { limit: 20 })
  const [chosen, setChosen] = useState<Plan | null>(null)
  const trial = useAction((id: number) => post('/me/membership/trial', { plan_id: id }), { success: 'Đã kích hoạt dùng thử' })
  const resume = useAction(() => post('/me/membership/resume'), { success: 'Đã tiếp tục Membership' })
  const rows: [string, (p: Plan) => React.ReactNode][] = [
    ['Thời hạn', (p) => `${p.duration_days} ngày`], ['Cấp độ', (p) => p.tier_level], ['Số thiết bị', (p) => p.device_limit],
    ['Đọc truyện độc quyền', (p) => p.can_read_exclusive], ['Đọc chương trả phí', (p) => p.can_read_paid], ['Mở khóa miễn phí / chu kỳ', (p) => p.free_unlocks_per_cycle || false],
    ['Giảm giá khi mở khóa', (p) => (p.unlock_discount_percent ? `${p.unlock_discount_percent}%` : false)], ['Ưu tiên đọc sớm', (p) => p.priority_reading],
  ]
  const cell = (v: React.ReactNode) => v === true ? <Check className="mx-auto size-4 text-emerald-600" /> : v === false ? <Minus className="mx-auto size-4 text-muted-foreground" /> : v
  return (
    <div className="space-y-8">
      <PageHeader title="Membership" description="Đọc không giới hạn, mở khóa truyện độc quyền và nhận nhiều ưu đãi." />
      {user && <Current />}
      {plans.isLoading ? <Loading /> : plans.error ? <ErrorBox error={plans.error} /> : !plans.data?.length ? <Empty text="Hiện chưa có gói nào được mở bán" /> : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {plans.data.map((p) => (
              <Card key={p.id} className={cn('relative', p.tier_level >= 2 && 'border-primary shadow-md')}>
                {p.tier_level >= 2 && <Badge className="absolute right-4 top-4">Phổ biến</Badge>}
                <CardHeader><CardTitle className="text-lg">{p.name}</CardTitle><CardDescription>{p.description}</CardDescription></CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-3xl font-bold">{formatMoney(p.price)}<span className="text-sm font-normal text-muted-foreground"> / {p.duration_days} ngày</span></p>
                  <ul className="space-y-1.5 text-sm">{p.benefits?.map((b) => <li key={b.label} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />{b.label}</li>)}</ul>
                  <div className="flex flex-col gap-2">
                    <Button onClick={() => (user ? setChosen(p) : nav('/login', { state: { from: '/membership' } }))}>{user ? 'Chọn gói này' : 'Đăng nhập để đăng ký'}</Button>
                    {user && Number(p.trial_days) > 0 && <Button variant="outline" loading={trial.isPending} onClick={() => trial.mutate(p.id)}>Dùng thử {p.trial_days} ngày</Button>}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <section className="space-y-3"><h2 className="text-lg font-semibold">So sánh quyền lợi</h2>
            <div className="rounded-lg border"><Table><TableHeader><TableRow><TableHead>Quyền lợi</TableHead>{plans.data.map((p) => <TableHead key={p.id} className="text-center">{p.name}</TableHead>)}</TableRow></TableHeader>
              <TableBody>{rows.map(([label, fn]) => <TableRow key={label}><TableCell className="font-medium">{label}</TableCell>{plans.data.map((p) => <TableCell key={p.id} className="text-center">{cell(fn(p))}</TableCell>)}</TableRow>)}</TableBody></Table></div>
          </section>
        </>
      )}
      {user && (
        <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Lịch sử đăng ký</h2><Button variant="ghost" size="sm" onClick={() => resume.mutate()}>Tiếp tục gói đang tạm dừng</Button></div>
          {!history.data?.rows.length ? <Empty text="Chưa có lịch sử" /> : (
            <div className="rounded-lg border"><Table><TableHeader><TableRow><TableHead>Thời gian</TableHead><TableHead>Hành động</TableHead><TableHead>Gói</TableHead><TableHead className="text-right">Số tiền</TableHead></TableRow></TableHeader>
              <TableBody>{history.data.rows.map((h) => <TableRow key={h.id}><TableCell>{formatDateTime(h.created_at)}</TableCell><TableCell><Badge variant="outline">{h.action}</Badge></TableCell><TableCell>{h.plan?.name ?? '—'}</TableCell><TableCell className="text-right">{formatMoney(h.amount)}</TableCell></TableRow>)}</TableBody></Table></div>
          )}
        </section>
      )}
      {chosen && <SubscribeDialog plan={chosen} onClose={() => setChosen(null)} />}
    </div>
  )
}
