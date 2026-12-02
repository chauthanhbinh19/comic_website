import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { Camera, Download, LogOut, Monitor, Trash2 } from 'lucide-react'
import { useAuth } from '@/auth/auth-context'
import { del, download, errMsg, post, patch, upload } from '@/lib/api'
import { useAction, useGet, usePaged } from '@/lib/hooks'
import { formatDateTime, formatNumber, toLocalInput } from '@/lib/format'
import type { Obj } from '@/lib/types'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Empty, Field, Loading, PageHeader, Stat } from '@/components/common'
import { BarChart } from '@/components/charts'
import { toast } from '@/lib/toast'

function Info() {
  const { user, reload } = useAuth()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const { register, handleSubmit, formState: { isSubmitting, errors } } = useForm({
    defaultValues: { display_name: user?.display_name ?? '', username: user?.username ?? '', phone: user?.phone ?? '', birthdate: user?.birthdate ? toLocalInput(user.birthdate).slice(0, 10) : '' },
  })
  const save = useAction((v: Obj) => patch('/me', v), { success: 'Đã cập nhật hồ sơ', onDone: () => void reload() })
  const resend = useAction(() => post('/auth/resend-verification', { email: user?.email }), { success: 'Đã gửi lại email xác minh', noInvalidate: true })
  async function avatar(f?: File) {
    if (!f) return
    setBusy(true)
    try { await upload('/me/avatar', 'avatar', [f]); await reload(); toast.success('Đã đổi ảnh đại diện') } catch (e) { toast.error(errMsg(e)) } finally { setBusy(false) }
  }
  return (
    <Card><CardHeader><CardTitle>Thông tin cá nhân</CardTitle><CardDescription className="flex flex-wrap items-center gap-2">{user?.email} {user?.email_verified_at ? <Badge variant="success">Đã xác minh</Badge> : <><Badge variant="warning">Chưa xác minh email</Badge><Button size="sm" variant="link" loading={resend.isPending} onClick={() => resend.mutate()}>Gửi lại email xác minh</Button></>}</CardDescription></CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-center gap-4">
          {user?.avatar_url ? <img src={user.avatar_url} alt="" className="size-20 rounded-full object-cover" /> : <div className="flex size-20 items-center justify-center rounded-full bg-muted text-2xl">{(user?.display_name ?? '?').slice(0, 1)}</div>}
          <Button variant="outline" loading={busy} onClick={() => fileRef.current?.click()}><Camera />Đổi ảnh đại diện</Button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => void avatar(e.target.files?.[0])} />
        </div>
        <form className="grid max-w-xl gap-4 sm:grid-cols-2" onSubmit={handleSubmit((v) => save.mutate({ display_name: v.display_name || undefined, username: v.username || undefined, phone: v.phone || null, birthdate: v.birthdate || null }))}>
          <Field label="Tên hiển thị" error={errors.display_name?.message}><Input {...register('display_name', { required: 'Bắt buộc', maxLength: 128 })} /></Field>
          <Field label="Tên đăng nhập" help="3-64 ký tự: chữ, số, _ và ."><Input {...register('username', { pattern: { value: /^[a-zA-Z0-9_.]{3,64}$/, message: 'Không hợp lệ' } })} /></Field>
          <Field label="Số điện thoại"><Input {...register('phone')} /></Field>
          <Field label="Ngày sinh" help="Dùng để hiển thị đúng truyện theo độ tuổi"><Input type="date" {...register('birthdate')} /></Field>
          <div className="sm:col-span-2"><Button type="submit" loading={isSubmitting || save.isPending}>Lưu thay đổi</Button></div>
        </form>
      </CardContent></Card>
  )
}

function Security() {
  const { logout } = useAuth()
  const nav = useNavigate()
  const { register, handleSubmit, reset, formState: { errors } } = useForm<{ current_password: string; new_password: string; confirm: string }>()
  const change = useAction((v: { current_password: string; new_password: string }) => post('/auth/change-password', v), { success: 'Đã đổi mật khẩu, vui lòng đăng nhập lại', onDone: () => { reset(); void logout().then(() => nav('/login')) }, noInvalidate: true })
  const sessions = useGet<Obj[]>('/auth/sessions')
  const revoke = useAction((f: string) => del(`/auth/sessions/${f}`), { success: 'Đã đăng xuất thiết bị' })
  const all = useAction(() => post('/auth/logout-all'), { success: 'Đã đăng xuất mọi thiết bị', onDone: () => void logout().then(() => nav('/login')), noInvalidate: true })
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card><CardHeader><CardTitle>Đổi mật khẩu</CardTitle></CardHeader><CardContent>
        <form className="space-y-4" onSubmit={handleSubmit((v) => change.mutate({ current_password: v.current_password, new_password: v.new_password }))}>
          <Field label="Mật khẩu hiện tại"><Input type="password" autoComplete="current-password" {...register('current_password', { required: true })} /></Field>
          <Field label="Mật khẩu mới" error={errors.new_password?.message}><Input type="password" autoComplete="new-password" {...register('new_password', { required: 'Bắt buộc', minLength: { value: 8, message: 'Tối thiểu 8 ký tự' }, pattern: { value: /^(?=.*[A-Za-z])(?=.*\d).+$/, message: 'Cần có cả chữ và số' } })} /></Field>
          <Field label="Nhập lại" error={errors.confirm?.message}><Input type="password" {...register('confirm', { validate: (v, f) => v === f.new_password || 'Không khớp' })} /></Field>
          <Button type="submit" loading={change.isPending}>Đổi mật khẩu</Button></form></CardContent></Card>
      <Card><CardHeader><CardTitle>Thiết bị đang đăng nhập</CardTitle><CardDescription>Gói Membership có thể giới hạn số thiết bị.</CardDescription></CardHeader><CardContent className="space-y-3">
        {sessions.isLoading ? <Loading rows={2} /> : sessions.data?.map((s) => (
          <div key={s.family_id} className="flex items-center gap-3 rounded-md border p-3 text-sm"><Monitor className="size-5 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1"><p className="truncate">{s.device_name ?? s.user_agent ?? 'Thiết bị'} {s.current && <Badge variant="success">Hiện tại</Badge>}</p><p className="text-xs text-muted-foreground">{s.ip} · {formatDateTime(s.last_used_at)}</p></div>
            {!s.current && <Button size="sm" variant="outline" onClick={() => revoke.mutate(s.family_id)}>Đăng xuất</Button>}</div>
        ))}
        <Button variant="destructive" size="sm" onClick={() => all.mutate()}><LogOut />Đăng xuất mọi thiết bị</Button></CardContent></Card>
    </div>
  )
}

function Activity() {
  const stats = useGet<Obj>('/me/stats')
  const comments = usePaged<Obj>('/me/comments', { limit: 10 })
  const ratings = usePaged<Obj>('/me/ratings', { limit: 10 })
  const s = stats.data
  return (
    <div className="space-y-6">
      {s && <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Chương đã đọc" value={formatNumber(s.reads)} /><Stat label="Truyện đã đọc" value={formatNumber(s.books)} />
        <Stat label="Thời gian đọc" value={`${Math.round(s.seconds / 3600)} giờ`} hint={`${s.chapters_completed} chương hoàn thành`} /><Stat label="Chuỗi ngày đọc" value={`${s.streak_days} ngày`} />
      </div>}
      {s?.per_day && s.per_day.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Lượt đọc 30 ngày qua</CardTitle>
          </CardHeader>
          <CardContent>
            <BarChart
              data={(s.per_day as Obj[])
                .slice(-14)
                .map((d) => ({
                  label: String(d.day).slice(0, 10),
                  value: Number(d.reads),
                }))}
            />
          </CardContent>
        </Card>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card><CardHeader><CardTitle className="text-base">Bình luận gần đây</CardTitle></CardHeader><CardContent>{!comments.data?.rows.length ? <Empty text="Chưa có bình luận" /> : <ul className="space-y-3 text-sm">{comments.data.rows.map((c) => <li key={c.id}><p className="line-clamp-2">{c.content}</p><p className="text-xs text-muted-foreground">{c.book?.title} · <StatusBadge status={c.status} /></p></li>)}</ul>}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Đánh giá của tôi</CardTitle></CardHeader><CardContent>{!ratings.data?.rows.length ? <Empty text="Chưa có đánh giá" /> : <ul className="space-y-3 text-sm">{ratings.data.rows.map((r) => <li key={r.id} className="flex items-center justify-between gap-2"><span className="line-clamp-1">{r.book?.title}</span><Badge variant="warning">{r.score}/10</Badge></li>)}</ul>}</CardContent></Card>
      </div>
    </div>
  )
}

function Data() {
  const { logout } = useAuth()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const [pw, setPw] = useState('')
  const exp = useAction(() => download('/me/export', undefined, 'du-lieu-cua-toi.json'), { success: 'Đã xuất dữ liệu', noInvalidate: true })
  const rm = useAction(() => post('/me/delete', { password: pw }), { onDone: () => { toast.success('Tài khoản đã được xóa'); void logout().then(() => nav('/')) }, noInvalidate: true })
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card><CardHeader><CardTitle>Xuất dữ liệu cá nhân</CardTitle><CardDescription>Tải về hồ sơ, thư viện, lịch sử đọc, giao dịch… dạng JSON.</CardDescription></CardHeader><CardContent><Button variant="outline" loading={exp.isPending} onClick={() => exp.mutate()}><Download />Tải dữ liệu</Button></CardContent></Card>
      <Card className="border-destructive/40"><CardHeader><CardTitle className="text-destructive">Xóa tài khoản</CardTitle><CardDescription>Hành động không thể hoàn tác. Membership đang hoạt động sẽ bị hủy.</CardDescription></CardHeader><CardContent><Button variant="destructive" onClick={() => setOpen(true)}><Trash2 />Xóa tài khoản</Button></CardContent></Card>
      <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>Xác nhận xóa tài khoản</DialogTitle><DialogDescription>Nhập mật khẩu để xác nhận.</DialogDescription></DialogHeader>
        <Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Mật khẩu" /><DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button><Button variant="destructive" loading={rm.isPending} onClick={() => rm.mutate()}>Xóa vĩnh viễn</Button></DialogFooter></DialogContent></Dialog>
    </div>
  )
}

export default function ProfilePage() {
  const { user } = useAuth()
  return (
    <div className="space-y-2">
      <PageHeader title={user?.display_name ?? 'Tài khoản'} description={user?.email} />
      <Tabs defaultValue="info"><TabsList><TabsTrigger value="info">Hồ sơ</TabsTrigger><TabsTrigger value="activity">Hoạt động</TabsTrigger><TabsTrigger value="security">Bảo mật</TabsTrigger><TabsTrigger value="data">Dữ liệu</TabsTrigger></TabsList>
        <TabsContent value="info"><Info /></TabsContent><TabsContent value="activity"><Activity /></TabsContent><TabsContent value="security"><Security /></TabsContent><TabsContent value="data"><Data /></TabsContent></Tabs>
    </div>
  )
}
