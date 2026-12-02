import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, ShieldCheck, Trash2 } from 'lucide-react'
import { del, patch, post, put } from '@/lib/api'
import { useAction, useGet, usePaged } from '@/lib/hooks'
import { useAuth } from '@/auth/auth-context'
import { formatDateTime } from '@/lib/format'
import type { Obj } from '@/lib/types'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { Empty, ErrorBox, Field, Loading, PageHeader, useConfirm } from '@/components/common'

function CreateStaff({ roles, onClose }: { roles: Obj[]; onClose: () => void }) {
  const [v, setV] = useState({ email: '', display_name: '', password: '', role_id: '' })
  const m = useAction(() => post('/admin/rbac/staff', { ...v, role_id: Number(v.role_id) }), { success: 'Đã tạo tài khoản nhân viên', onDone: onClose })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent><DialogHeader><DialogTitle>Tạo tài khoản nhân viên</DialogTitle><DialogDescription>Chỉ tạo được vai trò thấp cấp hơn vai trò của bạn.</DialogDescription></DialogHeader>
      <Field label="Email *"><Input type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></Field><Field label="Tên hiển thị *"><Input value={v.display_name} onChange={(e) => setV({ ...v, display_name: e.target.value })} /></Field>
      <Field label="Mật khẩu tạm * (≥10 ký tự)"><Input type="password" autoComplete="new-password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} /></Field>
      <Field label="Vai trò *"><Select value={v.role_id} onChange={(e) => setV({ ...v, role_id: e.target.value })}><option value="">Chọn…</option>{roles.map((r) => <option key={r.id} value={r.id}>{r.display_name ?? r.name} (cấp {r.level})</option>)}</Select></Field>
      <DialogFooter><Button variant="outline" onClick={onClose}>Hủy</Button><Button loading={m.isPending} disabled={!v.email || !v.display_name || v.password.length < 10 || !v.role_id} onClick={() => m.mutate()}>Tạo</Button></DialogFooter></DialogContent></Dialog>
  )
}

export function StaffPage() {
  const { can, user: me } = useAuth()
  const [page, setPage] = useState(1)
  const list = usePaged<Obj>('/admin/rbac/staff', { page, limit: 20 })
  const roles = useGet<Obj[]>('/admin/rbac/roles', { scope: 'admin' })
  const [create, setCreate] = useState(false)
  const setRole = useAction((v: { id: number; role_id: number }) => put(`/admin/rbac/staff/${v.id}/role`, { role_id: v.role_id }), { success: 'Đã đổi vai trò (nhân viên cần đăng nhập lại)' })
  const status = useAction((v: { id: number; status: string }) => post(`/admin/users/${v.id}/status`, { status: v.status, reason: v.status === 'active' ? undefined : 'Khóa bởi quản trị' }), { success: 'Đã cập nhật trạng thái' })
  return (
    <div>
      <PageHeader title="Nhân viên quản trị" description="Tài khoản có quyền truy cập khu quản trị. Mọi thay đổi được ghi vào nhật ký." actions={can('staff.create') && <Button onClick={() => setCreate(true)}><Plus />Thêm nhân viên</Button>} />
      {list.isLoading ? <Loading /> : list.error ? <ErrorBox error={list.error} /> : !list.data?.rows.length ? <Empty /> : (
        <div className="rounded-lg border"><Table><TableHeader><TableRow><TableHead>Nhân viên</TableHead><TableHead>Vai trò</TableHead><TableHead>Trạng thái</TableHead><TableHead>Đăng nhập gần nhất</TableHead><TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader>
          <TableBody>{list.data.rows.map((u) => (
            <TableRow key={u.id}><TableCell><Link to={`/admin/users/${u.id}`} className="font-medium hover:text-primary">{u.display_name}</Link><p className="text-xs text-muted-foreground">{u.email}</p></TableCell>
              <TableCell>{can('staff.update') && u.id !== me?.id ? <Select className="w-44" value={u.role?.id} onChange={(e) => setRole.mutate({ id: u.id, role_id: Number(e.target.value) })} aria-label="Đổi vai trò">{roles.data?.map((r) => <option key={r.id} value={r.id}>{r.display_name ?? r.name}</option>)}</Select> : <Badge variant="outline">{u.role?.name}</Badge>}</TableCell>
              <TableCell><StatusBadge status={u.status} /></TableCell><TableCell className="text-xs">{formatDateTime(u.last_login_at)}</TableCell>
              <TableCell className="text-right">{can('user.lock') && u.id !== me?.id && (u.status === 'active' ? <Button size="sm" variant="outline" onClick={() => status.mutate({ id: u.id, status: 'locked' })}>Khóa</Button> : <Button size="sm" onClick={() => status.mutate({ id: u.id, status: 'active' })}>Mở khóa</Button>)}</TableCell></TableRow>
          ))}</TableBody></Table></div>
      )}
      {create && <CreateStaff roles={roles.data ?? []} onClose={() => setCreate(false)} />}
      <p className="mt-3 text-xs text-muted-foreground">{page > 1 && <button onClick={() => setPage(page - 1)}>← Trước</button>} {list.data?.meta.total_pages && page < list.data.meta.total_pages ? <button onClick={() => setPage(page + 1)}>Sau →</button> : null}</p>
    </div>
  )
}

function RoleDialog({ role, perms, onClose }: { role: Obj | null; perms: Obj[]; onClose: () => void }) {
  const { user: me, can } = useAuth()
  const [name, setName] = useState(role?.name ?? '')
  const [display, setDisplay] = useState(role?.display_name ?? '')
  const [desc, setDesc] = useState(role?.description ?? '')
  const [level, setLevel] = useState(String(role?.level ?? 10))
  const [sel, setSel] = useState<Set<string>>(new Set((role?.permissions as Obj[] | undefined)?.map((p) => p.code) ?? []))
  const groups = useMemo(() => { const g: Record<string, Obj[]> = {}; for (const p of perms) (g[p.module] ||= []).push(p); return g }, [perms])
  const mine = new Set(me?.permissions ?? [])
  const locked = role?.name === 'super_admin'
  const m = useAction(() => {
    const body = { display_name: display, description: desc || undefined, level: Number(level), permissions: [...sel], ...(role ? {} : { name }) }
    return role ? patch(`/admin/rbac/roles/${role.id}`, body) : post('/admin/rbac/roles', body)
  }, { success: 'Đã lưu vai trò', onDone: onClose })
  const toggle = (code: string, on: boolean) => setSel((s) => { const n = new Set(s); if (on) n.add(code); else n.delete(code); return n })
  const canGrant = (code: string) => me?.role?.name === 'super_admin' || mine.has(code)
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent wide><DialogHeader><DialogTitle>{role ? `Vai trò: ${role.display_name ?? role.name}` : 'Tạo vai trò'}</DialogTitle>
      <DialogDescription>Chỉ có thể cấp quyền mà chính bạn đang có. Quyền được kiểm tra lại ở máy chủ cho mọi thao tác.</DialogDescription></DialogHeader>
      <div className="grid gap-3 sm:grid-cols-4">
        {!role && <Field label="Mã vai trò *"><Input value={name} onChange={(e) => setName(e.target.value.toLowerCase())} placeholder="content_lead" /></Field>}
        <Field label="Tên hiển thị *"><Input value={display} onChange={(e) => setDisplay(e.target.value)} /></Field>
        <Field label="Cấp (1-99)" help="Chỉ quản lý được cấp thấp hơn"><Input type="number" min={1} max={99} value={level} onChange={(e) => setLevel(e.target.value)} disabled={locked} /></Field>
        <Field label="Mô tả" className="sm:col-span-2"><Textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
      </div>
      <div className="grid max-h-[45vh] gap-3 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">{Object.entries(groups).map(([mod, list]) => (
        <div key={mod} className="rounded-lg border p-3"><div className="mb-2 flex items-center justify-between"><p className="text-sm font-semibold capitalize">{mod}</p>
          <button className="text-xs text-primary" disabled={locked} onClick={() => { const all = list.filter((p) => canGrant(p.code)); const on = all.some((p) => !sel.has(p.code)); all.forEach((p) => toggle(p.code, on)) }}>Chọn tất cả</button></div>
          {list.map((p) => <label key={p.code} className="flex items-center gap-2 py-0.5 text-sm"><Checkbox disabled={locked || !canGrant(p.code)} checked={sel.has(p.code)} onChange={(e) => toggle(p.code, e.target.checked)} />{p.code.split('.')[1]}</label>)}</div>
      ))}</div>
      <DialogFooter><Button variant="outline" onClick={onClose}>Đóng</Button>{!locked && can('role.manage') && <Button loading={m.isPending} disabled={!display || (!role && !name)} onClick={() => m.mutate()}>Lưu vai trò</Button>}</DialogFooter></DialogContent></Dialog>
  )
}

export function RolesPage() {
  const { can } = useAuth()
  const roles = useGet<Obj[]>('/admin/rbac/roles')
  const perms = useGet<Obj[]>('/admin/rbac/permissions')
  const [edit, setEdit] = useState<Obj | 'new' | null>(null)
  const detail = useGet<Obj>(edit && edit !== 'new' ? `/admin/rbac/roles/${edit.id}` : null)
  const remove = useAction((id: number) => del(`/admin/rbac/roles/${id}`), { success: 'Đã xóa vai trò' })
  const confirm = useConfirm()
  return (
    <div>
      <PageHeader title="Vai trò & quyền" description="Phân quyền theo module và hành động (xem, thêm, sửa, xóa, xuất bản…)" actions={can('role.manage') && <Button onClick={() => setEdit('new')}><Plus />Tạo vai trò</Button>} />
      {roles.isLoading ? <Loading /> : roles.error ? <ErrorBox error={roles.error} /> : (
        <div className="rounded-lg border"><Table><TableHeader><TableRow><TableHead>Vai trò</TableHead><TableHead>Phạm vi</TableHead><TableHead>Cấp</TableHead><TableHead>Số quyền</TableHead><TableHead className="text-right" /></TableRow></TableHeader>
          <TableBody>{roles.data?.map((r) => (
            <TableRow key={r.id}><TableCell><span className="flex items-center gap-2 font-medium"><ShieldCheck className="size-4 text-primary" />{r.display_name ?? r.name}{r.is_system && <Badge variant="secondary">Hệ thống</Badge>}</span><p className="text-xs text-muted-foreground">{r.name}</p></TableCell>
              <TableCell><Badge variant="outline">{r.scope}</Badge></TableCell><TableCell>{r.level}</TableCell><TableCell>{(r.permissions as Obj[]).length}</TableCell>
              <TableCell className="space-x-1 text-right"><Button size="sm" variant="outline" onClick={() => setEdit(r)}>{can('role.manage') && r.name !== 'super_admin' ? 'Sửa quyền' : 'Xem'}</Button>
                {can('role.manage') && !r.is_system && <Button size="icon-sm" variant="ghost" aria-label="Xóa" onClick={() => confirm.ask({ title: `Xóa vai trò ${r.name}?`, danger: true, confirmText: 'Xóa', run: () => remove.mutate(r.id) })}><Trash2 /></Button>}</TableCell></TableRow>
          ))}</TableBody></Table></div>
      )}
      {edit === 'new' && perms.data && <RoleDialog role={null} perms={perms.data} onClose={() => setEdit(null)} />}
      {edit && edit !== 'new' && perms.data && detail.data && <RoleDialog key={detail.data.id} role={detail.data} perms={perms.data} onClose={() => setEdit(null)} />}
      {confirm.node}
    </div>
  )
}
