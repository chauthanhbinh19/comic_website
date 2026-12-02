import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { BookOpen } from 'lucide-react'
import { useAuth } from '@/auth/auth-context'
import { errMsg, post } from '@/lib/api'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, Spinner } from '@/components/common'
import type { ReactNode } from 'react'

function Shell({ title, description, children, footer }: { title: string; description?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[70svh] max-w-md items-center">
      <Card className="w-full">
        <CardHeader>
          <div className="mb-2 flex items-center gap-2 font-semibold"><BookOpen className="size-5 text-primary" />Đọc Truyện</div>
          <CardTitle className="text-xl">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent className="space-y-4">{children}{footer && <div className="text-center text-sm text-muted-foreground">{footer}</div>}</CardContent>
      </Card>
    </div>
  )
}

export function LoginPage() {
  const { login } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ identifier: string; password: string }>()
  const [error, setError] = useState('')
  const from = (loc.state as { from?: string } | null)?.from
  return (
    <Shell title="Đăng nhập" description="Chào mừng bạn quay lại" footer={<>Chưa có tài khoản? <Link to="/register" className="text-primary underline">Đăng ký</Link></>}>
      <form className="space-y-4" onSubmit={handleSubmit(async (v) => {
        setError('')
        try { const u = await login(v.identifier, v.password); nav(from ?? (u.role?.scope === 'admin' ? '/admin' : '/'), { replace: true }) } catch (e) { setError(errMsg(e)) }
      })}>
        <Field label="Email hoặc tên đăng nhập" error={errors.identifier?.message}><Input autoComplete="username" {...register('identifier', { required: 'Bắt buộc' })} /></Field>
        <Field label="Mật khẩu" error={errors.password?.message}><Input type="password" autoComplete="current-password" {...register('password', { required: 'Bắt buộc' })} /></Field>
        {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
        <Button type="submit" className="w-full" loading={isSubmitting}>Đăng nhập</Button>
        <p className="text-center text-sm"><Link to="/forgot-password" className="text-muted-foreground hover:text-foreground">Quên mật khẩu?</Link></p>
      </form>
    </Shell>
  )
}

export function RegisterPage() {
  const { register: signup, login } = useAuth()
  const nav = useNavigate()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ email: string; display_name: string; password: string; confirm: string }>()
  const [error, setError] = useState('')
  return (
    <Shell title="Tạo tài khoản" footer={<>Đã có tài khoản? <Link to="/login" className="text-primary underline">Đăng nhập</Link></>}>
      <form className="space-y-4" onSubmit={handleSubmit(async (v) => {
        setError('')
        try {
          await signup({ email: v.email, password: v.password, display_name: v.display_name || undefined })
          toast.success('Đăng ký thành công. Hãy kiểm tra email để xác minh tài khoản.')
          try { await login(v.email, v.password); nav('/', { replace: true }) } catch { nav('/login') }
        } catch (e) { setError(errMsg(e)) }
      })}>
        <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" {...register('email', { required: 'Bắt buộc' })} /></Field>
        <Field label="Tên hiển thị"><Input {...register('display_name')} /></Field>
        <Field label="Mật khẩu" help="Tối thiểu 8 ký tự, gồm cả chữ và số" error={errors.password?.message}>
          <Input type="password" autoComplete="new-password" {...register('password', { required: 'Bắt buộc', minLength: { value: 8, message: 'Tối thiểu 8 ký tự' }, pattern: { value: /^(?=.*[A-Za-z])(?=.*\d).+$/, message: 'Cần có cả chữ và số' } })} />
        </Field>
        <Field label="Nhập lại mật khẩu" error={errors.confirm?.message}>
          <Input type="password" autoComplete="new-password" {...register('confirm', { validate: (v, f) => v === f.password || 'Mật khẩu không khớp' })} />
        </Field>
        {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
        <Button type="submit" className="w-full" loading={isSubmitting}>Đăng ký</Button>
      </form>
    </Shell>
  )
}

export function ForgotPasswordPage() {
  const { register, handleSubmit, formState: { isSubmitting } } = useForm<{ email: string }>()
  const [sent, setSent] = useState(false)
  return (
    <Shell title="Quên mật khẩu" description="Chúng tôi sẽ gửi liên kết đặt lại mật khẩu qua email" footer={<Link to="/login" className="text-primary underline">Quay lại đăng nhập</Link>}>
      {sent ? <p className="text-sm">Nếu email tồn tại, liên kết đặt lại mật khẩu đã được gửi (hiệu lực 30 phút).</p> : (
        <form className="space-y-4" onSubmit={handleSubmit(async (v) => { try { await post('/auth/forgot-password', v); setSent(true) } catch (e) { toast.error(errMsg(e)) } })}>
          <Field label="Email"><Input type="email" {...register('email', { required: true })} /></Field>
          <Button type="submit" className="w-full" loading={isSubmitting}>Gửi liên kết</Button>
        </form>
      )}
    </Shell>
  )
}

export function ResetPasswordPage() {
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ password: string }>()
  return (
    <Shell title="Đặt lại mật khẩu">
      <form className="space-y-4" onSubmit={handleSubmit(async (v) => {
        try { await post('/auth/reset-password', { token: sp.get('token'), password: v.password }); toast.success('Đã đặt lại mật khẩu'); nav('/login') } catch (e) { toast.error(errMsg(e)) }
      })}>
        <Field label="Mật khẩu mới" error={errors.password?.message}>
          <Input type="password" {...register('password', { required: 'Bắt buộc', minLength: { value: 8, message: 'Tối thiểu 8 ký tự' }, pattern: { value: /^(?=.*[A-Za-z])(?=.*\d).+$/, message: 'Cần có cả chữ và số' } })} />
        </Field>
        <Button type="submit" className="w-full" loading={isSubmitting}>Cập nhật</Button>
      </form>
    </Shell>
  )
}

export function VerifyEmailPage() {
  const [sp] = useSearchParams()
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading')
  const [msg, setMsg] = useState('')
  useEffect(() => {
    const token = sp.get('token')
    if (!token) { setState('error'); setMsg('Thiếu mã xác minh'); return }
    post('/auth/verify-email', { token }).then(() => setState('ok')).catch((e) => { setState('error'); setMsg(errMsg(e)) })
  }, [sp])
  return (
    <Shell title="Xác minh email">
      {state === 'loading' ? <Spinner /> : state === 'ok' ? <p className="text-sm">Email đã được xác minh. <Link to="/" className="text-primary underline">Về trang chủ</Link></p> : <p className="text-sm text-destructive">{msg}</p>}
    </Shell>
  )
}
