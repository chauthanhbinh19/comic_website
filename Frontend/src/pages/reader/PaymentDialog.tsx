import { useState } from 'react'
import { post } from '@/lib/api'
import { useAction, useGet } from '@/lib/hooks'
import { formatMoney } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/common'
import { cn } from '@/lib/utils'

const PRESETS = [50000, 100000, 200000, 500000, 1000000]
const NAMES: Record<string, string> = { vnpay: 'VNPay', momo: 'MoMo' }
const key = () => crypto.randomUUID()

export function ProviderPicker({ value, onChange, providers }: { value: string; onChange: (v: string) => void; providers: string[] }) {
  if (!providers.length) return <p className="text-sm text-destructive">Hiện chưa có cổng thanh toán nào được kích hoạt. Vui lòng liên hệ quản trị viên.</p>
  return <div className="flex gap-2">{providers.map((p) => <button key={p} type="button" onClick={() => onChange(p)} className={cn('flex-1 rounded-md border px-3 py-2 text-sm font-medium', value === p ? 'border-primary bg-primary/10' : 'hover:bg-accent')}>{NAMES[p] ?? p}</button>)}</div>
}

// creates the payment on the API, then sends the browser to the gateway; the wallet is only credited after the signed webhook
export function TopupDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [amount, setAmount] = useState(100000)
  const [provider, setProvider] = useState('')
  const providers = useGet<string[]>('/payments/providers', undefined, { enabled: open })
  const chosen = provider || providers.data?.[0] || ''
  const [idem] = useState(key)
  const m = useAction(() => post<{ pay_url: string | null }>('/payments/topup', { amount, provider: chosen }, { 'Idempotency-Key': idem }), {
    noInvalidate: true, onDone: (r) => { if (r.pay_url) window.location.href = r.pay_url },
  })
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Nạp tiền vào ví</DialogTitle><DialogDescription>Bạn sẽ được chuyển sang cổng thanh toán để hoàn tất. Số dư chỉ được cộng sau khi cổng xác nhận.</DialogDescription></DialogHeader>
        <Field label="Số tiền">
          <div className="flex flex-wrap gap-2">{PRESETS.map((p) => <Button key={p} size="sm" variant={amount === p ? 'default' : 'outline'} onClick={() => setAmount(p)}>{formatMoney(p)}</Button>)}</div>
          <Input type="number" min={10000} max={50000000} step={1000} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        </Field>
        <Field label="Phương thức"><ProviderPicker value={chosen} onChange={setProvider} providers={providers.data ?? []} /></Field>
        <DialogFooter><Button variant="outline" onClick={onClose}>Hủy</Button><Button loading={m.isPending} disabled={!chosen || amount < 10000} onClick={() => m.mutate()}>Thanh toán {formatMoney(amount)}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
