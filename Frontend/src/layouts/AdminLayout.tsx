import { Suspense, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { BarChart3, BookOpen, Bell, Crown, FileText, Flag, Gift, LayoutDashboard, Menu, Monitor, Shield, Tags, Users, UserCog, CreditCard, FolderTree, PenLine, ArrowLeft } from 'lucide-react'
import { useAuth } from '@/auth/auth-context'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Spinner } from '@/components/common'
import type { ComponentType } from 'react'

interface Item { to: string; label: string; icon: ComponentType<{ className?: string }>; perm: string; end?: boolean }
const NAV: { group: string; items: Item[] }[] = [
  { group: 'Tổng quan', items: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, perm: 'dashboard.view', end: true },
    { to: '/admin/reports', label: 'Báo cáo', icon: BarChart3, perm: 'report.view' },
  ] },
  { group: 'Nội dung', items: [
    { to: '/admin/books', label: 'Truyện & chương', icon: BookOpen, perm: 'book.view' },
    { to: '/admin/authors', label: 'Tác giả & dịch giả', icon: PenLine, perm: 'author.view' },
    { to: '/admin/categories', label: 'Thể loại', icon: FolderTree, perm: 'category.view' },
    { to: '/admin/tags', label: 'Tag', icon: Tags, perm: 'tag.view' },
  ] },
  { group: 'Người dùng', items: [
    { to: '/admin/users', label: 'Người dùng', icon: Users, perm: 'user.view' },
    { to: '/admin/staff', label: 'Nhân viên', icon: UserCog, perm: 'staff.view' },
    { to: '/admin/roles', label: 'Vai trò & quyền', icon: Shield, perm: 'role.view' },
  ] },
  { group: 'Doanh thu', items: [
    { to: '/admin/membership', label: 'Membership', icon: Crown, perm: 'membership.view' },
    { to: '/admin/payments', label: 'Giao dịch', icon: CreditCard, perm: 'payment.view' },
    { to: '/admin/coupons', label: 'Mã giảm giá', icon: Gift, perm: 'coupon.view' },
    { to: '/admin/marketing', label: 'Khuyến mãi & banner', icon: Gift, perm: 'promotion.view' },
  ] },
  { group: 'Vận hành', items: [
    { to: '/admin/moderation', label: 'Kiểm duyệt', icon: Flag, perm: 'moderation.view' },
    { to: '/admin/notifications', label: 'Thông báo', icon: Bell, perm: 'notification.view' },
    { to: '/admin/cms', label: 'CMS & cấu hình', icon: FileText, perm: 'cms.view' },
    { to: '/admin/system', label: 'Hệ thống & nhật ký', icon: Monitor, perm: 'system.view' },
  ] },
]

const CRUMBS: Record<string, string> = { admin: 'Quản trị', books: 'Truyện', chapters: 'Chương', authors: 'Tác giả', categories: 'Thể loại', tags: 'Tag', users: 'Người dùng', staff: 'Nhân viên', roles: 'Vai trò & quyền',
  membership: 'Membership', payments: 'Giao dịch', coupons: 'Mã giảm giá', marketing: 'Khuyến mãi & banner', moderation: 'Kiểm duyệt', notifications: 'Thông báo', cms: 'CMS & cấu hình', system: 'Hệ thống', reports: 'Báo cáo', new: 'Thêm mới' }

function Breadcrumbs() {
  const parts = useLocation().pathname.split('/').filter(Boolean)
  return (
    <nav aria-label="Breadcrumb" className="hidden items-center gap-1 text-sm text-muted-foreground md:flex">
      {parts.map((p, i) => {
        const to = `/${parts.slice(0, i + 1).join('/')}`
        const label = CRUMBS[p] ?? (/^\d+$/.test(p) ? `#${p}` : p)
        return <span key={to} className="flex items-center gap-1">{i > 0 && <span>/</span>}{i === parts.length - 1 ? <span className="font-medium text-foreground">{label}</span> : <Link to={to} className="hover:text-foreground">{label}</Link>}</span>
      })}
    </nav>
  )
}

export default function AdminLayout() {
  const { user, can } = useAuth()
  const [open, setOpen] = useState(false)
  const nav = (
    <nav className="space-y-5 p-3">
      {NAV.map((g) => {
        const items = g.items.filter((i) => can(i.perm))
        if (!items.length) return null
        return (
          <div key={g.group}>
            <p className="mb-1 px-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{g.group}</p>
            {items.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end} onClick={() => setOpen(false)}
                className={({ isActive }) => cn('flex items-center gap-2 rounded-md px-2 py-1.5 text-sm', isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground')}>
                <i.icon className="size-4" />{i.label}
              </NavLink>
            ))}
          </div>
        )
      })}
    </nav>
  )
  return (
    <div className="flex min-h-svh">
      <aside className="sticky top-0 hidden h-svh w-60 shrink-0 overflow-y-auto border-r bg-card lg:block">
        <div className="flex h-14 items-center gap-2 border-b px-4 font-semibold"><Shield className="size-5 text-primary" />Quản trị</div>
        {nav}
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-64 overflow-y-auto bg-card shadow-xl">{nav}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/90 px-4 backdrop-blur">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Mở menu"><Menu /></Button>
          <Breadcrumbs />
          <div className="flex-1" />
          <Link to="/" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /><span className="hidden sm:inline">Trang đọc truyện</span></Link>
          <span className="hidden text-sm text-muted-foreground sm:block">{user?.display_name} · {user?.role?.name}</span>
          <ThemeToggle />
        </header>
        <main className="min-w-0 flex-1 p-4 lg:p-6"><Suspense fallback={<Spinner className="py-24" />}><Outlet /></Suspense></main>
      </div>
    </div>
  )
}
