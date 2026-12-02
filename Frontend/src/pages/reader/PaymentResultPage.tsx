import { Link, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, Clock, XCircle } from 'lucide-react'
import { get } from '@/lib/api'
import { formatMoney } from '@/lib/format'
import type { Obj } from '@/lib/types'
import { buttonVariants } from '@/components/ui/button'
import { Spinner } from '@/components/common'

// The gateway redirects here. We never trust the URL: the status shown is whatever the API recorded
// after verifying the gateway's signed webhook; we poll until it leaves "pending".
export default function PaymentResultPage() {
  const sp = new URLSearchParams(useLocation().search)
  const code = sp.get('vnp_TxnRef') ?? sp.get('orderId') ?? sp.get('code')
  const q = useQuery({
    queryKey: ['payment-result', code], enabled: Boolean(code),
    queryFn: () => get<Obj>(`/payments/${code}`),
    refetchInterval: (query) => { const s = (query.state.data as Obj | undefined)?.status; return !s || s === 'pending' || s === 'processing' ? 3000 : false },
    refetchIntervalInBackground: false,
  })
  if (!code) return <p className="py-20 text-center text-muted-foreground">Không tìm thấy thông tin giao dịch.</p>
  const p = q.data
  const status = p?.status as string | undefined
  const ok = status === 'succeeded' || status === 'partially_refunded' || status === 'refunded'
  const bad = status === 'failed' || status === 'cancelled' || status === 'expired'
  return (
    <div className="mx-auto max-w-md space-y-5 py-16 text-center">
      {!p ? <Spinner /> : ok ? <CheckCircle2 className="mx-auto size-16 text-emerald-500" /> : bad ? <XCircle className="mx-auto size-16 text-destructive" /> : <Clock className="mx-auto size-16 text-amber-500" />}
      <h1 className="text-2xl font-semibold">{!p ? 'Đang kiểm tra giao dịch…' : ok ? 'Thanh toán thành công' : bad ? 'Thanh toán không thành công' : 'Đang chờ xác nhận từ cổng thanh toán'}</h1>
      {p && <div className="space-y-1 text-sm text-muted-foreground"><p>Mã giao dịch: <span className="font-mono">{p.code}</span></p><p>Số tiền: {formatMoney(p.amount)}</p>{p.failure_reason && <p className="text-destructive">{p.failure_reason}</p>}
        {!ok && !bad && <p>Trang sẽ tự cập nhật. Bạn có thể đóng trang này, số dư sẽ được cộng ngay khi cổng xác nhận.</p>}</div>}
      <div className="flex justify-center gap-2"><Link to="/wallet" className={buttonVariants({})}>Về ví của tôi</Link><Link to="/" className={buttonVariants({ variant: 'outline' })}>Trang chủ</Link></div>
    </div>
  )
}
