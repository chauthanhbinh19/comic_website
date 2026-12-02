import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, User as UserIcon } from 'lucide-react'
import { usePaged } from '@/lib/hooks'
import { useDebounce } from '@/hooks/use-debounce'
import { formatDateTime } from '@/lib/format'
import type { Obj } from '@/lib/types'
import { StatusBadge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Pager } from '@/components/ui/pagination'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Checkbox } from '@/components/ui/checkbox'
import { Empty, ErrorBox, Loading, PageHeader } from '@/components/common'

export default function UsersPage() {
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [deleted, setDeleted] = useState(false)
  const dq = useDebounce(q)
  const list = usePaged<Obj>('/admin/users', { page, limit: 20, q: dq, status, deleted: deleted || undefined })
  useEffect(() => setPage(1), [dq, status, deleted])
  return (
    <div>
      <PageHeader title="Người dùng" description="Danh sách độc giả. Nhân viên quản trị nằm ở mục Nhân viên." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative"><Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" /><Input className="w-64 pl-8" placeholder="Email, tên, SĐT…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select className="w-40" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Trạng thái"><option value="">Mọi trạng thái</option><option value="active">Hoạt động</option><option value="pending">Chờ xác minh</option><option value="locked">Bị khóa</option><option value="banned">Bị cấm</option></Select>
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={deleted} onChange={(e) => setDeleted(e.target.checked)} />Đã xóa</label>
      </div>
      {list.isLoading ? <Loading /> : list.error ? <ErrorBox error={list.error} retry={() => list.refetch()} /> : !list.data?.rows.length ? <Empty text="Không có người dùng" /> : (
        <div className="rounded-lg border"><Table><TableHeader><TableRow><TableHead>Người dùng</TableHead><TableHead>Trạng thái</TableHead><TableHead>Xác minh</TableHead><TableHead>Đăng ký</TableHead><TableHead>Đăng nhập gần nhất</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>{list.data.rows.map((u) => (
            <TableRow key={u.id}>
              <TableCell><div className="flex items-center gap-3">{u.avatar_url ? <img src={u.avatar_url} alt="" className="size-8 rounded-full object-cover" /> : <div className="flex size-8 items-center justify-center rounded-full bg-muted"><UserIcon className="size-4" /></div>}
                <div><p className="font-medium">{u.display_name}</p><p className="text-xs text-muted-foreground">{u.email}</p></div></div></TableCell>
              <TableCell><StatusBadge status={u.deleted_at ? 'deleted' : u.status} /></TableCell><TableCell>{u.email_verified_at ? '✓ email' : '—'}</TableCell>
              <TableCell className="whitespace-nowrap text-xs">{formatDateTime(u.created_at)}</TableCell><TableCell className="whitespace-nowrap text-xs">{formatDateTime(u.last_login_at)} {u.last_login_ip}</TableCell>
              <TableCell className="text-right"><Link to={`/admin/users/${u.id}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>Chi tiết</Link></TableCell>
            </TableRow>
          ))}</TableBody></Table></div>
      )}
      <div className="mt-3"><Pager meta={list.data?.meta} onPage={setPage} /></div>
    </div>
  )
}
