import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, Bell, Crown, Library, LogOut, Search, Settings, Shield, User as UserIcon, Wallet as WalletIcon } from 'lucide-react'
import { useAuth } from '@/auth/auth-context'
import { getPage, get } from '@/lib/api'
import { formatMoney } from '@/lib/format'
import { useDebounce } from '@/hooks/use-debounce'
import { useNotificationStream } from '@/hooks/use-notification-stream'
import { Spinner } from '@/components/common'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ThemeToggle } from '@/components/ThemeToggle'
import { cn } from '@/lib/utils'
import type { Obj, Wallet } from '@/lib/types'

function SearchBox() {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const dq = useDebounce(q.trim(), 300)
  const { data } = useQuery({ queryKey: ['suggest', dq], queryFn: () => get<Obj>('/search/suggest', { q: dq }), enabled: dq.length >= 2 })
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  const go = (path: string) => { setOpen(false); setQ(''); nav(path) }
  return (
    <div ref={box} className="relative w-full max-w-md">
      <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) go(`/search?q=${encodeURIComponent(q.trim())}`) }}>
        <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
        <Input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} placeholder="Tìm truyện, tác giả…" className="pl-8" aria-label="Tìm kiếm" />
      </form>
      {open && dq.length >= 2 && data && (data.books?.length || data.authors?.length || data.alt_titles?.length) ? (
        <div className="absolute z-40 mt-1 w-full overflow-hidden rounded-md border bg-popover p-1 shadow-lg">
          {(data.books as Obj[]).map((b) => (
            <button key={b.id} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-accent" onClick={() => go(`/books/${b.slug}`)}>
              {b.cover_url ? <img src={b.cover_url} alt="" className="h-9 w-7 rounded object-cover" /> : <BookOpen className="size-4" />}
              <span className="line-clamp-1">{b.title}</span>
            </button>
          ))}
          {(data.authors as Obj[]).map((a) => (
            <button key={`a${a.id}`} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-accent" onClick={() => go(`/authors/${a.slug}`)}>
              <UserIcon className="size-4" /><span>{a.name}</span><span className="text-xs text-muted-foreground">tác giả</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function UserMenu() {
  const { user, logout, isStaff } = useAuth()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  if (!user) return (
    <div className="flex gap-2">
      <Link to="/login" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>Đăng nhập</Link>
      <Link to="/register" className={buttonVariants({ size: 'sm' })}>Đăng ký</Link>
    </div>
  )
  const item = 'flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-accent'
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} className="flex size-9 items-center justify-center overflow-hidden rounded-full border bg-muted" aria-label="Tài khoản">
        {user.avatar_url ? <img src={user.avatar_url} alt="" className="size-full object-cover" /> : <UserIcon className="size-4" />}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-56 rounded-md border bg-popover p-1 shadow-lg" onClick={() => setOpen(false)}>
          <div className="px-2 py-1.5"><p className="truncate text-sm font-medium">{user.display_name}</p><p className="truncate text-xs text-muted-foreground">{user.email}</p></div>
          <div className="my-1 h-px bg-border" />
          <Link to="/library" className={item}><Library className="size-4" />Thư viện</Link>
          <Link to="/wallet" className={item}><WalletIcon className="size-4" />Ví & giao dịch</Link>
          <Link to="/membership" className={item}><Crown className="size-4" />Membership</Link>
          <Link to="/profile" className={item}><Settings className="size-4" />Tài khoản</Link>
          {isStaff && <Link to="/admin" className={item}><Shield className="size-4" />Trang quản trị</Link>}
          <button className={cn(item, 'text-destructive')} onClick={async () => { await logout(); nav('/') }}><LogOut className="size-4" />Đăng xuất</button>
        </div>
      )}
    </div>
  )
}

export default function ReaderLayout() {
  const { user } = useAuth()
  useNotificationStream(Boolean(user))
  const { data: unread } = useQuery({
    queryKey: ['unread', user?.id], enabled: Boolean(user), refetchInterval: 60_000,
    queryFn: async () => Number((await getPage('/me/notifications', { limit: 1 })).meta.unread_count ?? 0),
  })
  const { data: wallet } = useQuery({ queryKey: ['wallet-mini', user?.id], enabled: Boolean(user), queryFn: () => get<Wallet>('/me/wallet') })
  const { data: pages } = useQuery({ queryKey: ['cms-pages'], queryFn: () => get<{ slug: string; title: string }[]>('/pages'), staleTime: 600_000 })
  const link = ({ isActive }: { isActive: boolean }) => cn('text-sm transition-colors hover:text-foreground', isActive ? 'font-medium text-foreground' : 'text-muted-foreground')
  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
          <Link to="/" className="flex items-center gap-2 font-semibold"><BookOpen className="size-5 text-primary" /><span className="hidden sm:inline">Đọc Truyện</span></Link>
          <nav className="hidden items-center gap-4 md:flex">
            <NavLink to="/search" className={link}>Khám phá</NavLink>
            <NavLink to="/membership" className={link}>Membership</NavLink>
            <NavLink to="/library" className={link}>Thư viện</NavLink>
          </nav>
          <div className="flex flex-1 justify-end"><SearchBox /></div>
          {user && wallet && <Link to="/wallet" className="hidden text-xs font-medium text-muted-foreground hover:text-foreground lg:block">{formatMoney(Number(wallet.balance) + Number(wallet.promo_balance))}</Link>}
          {user && (
            <Link to="/notifications" className="relative" aria-label="Thông báo">
              <Button variant="ghost" size="icon"><Bell /></Button>
              {!!unread && <span className="absolute right-0.5 top-0.5 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] text-white">{unread > 99 ? '99+' : unread}</span>}
            </Link>
          )}
          <ThemeToggle />
          <UserMenu />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6"><Suspense fallback={<Spinner className="py-24" />}><Outlet /></Suspense></main>
      <footer className="border-t py-6 text-sm text-muted-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4">
          <span>© {new Date().getFullYear()} Đọc Truyện</span>
          <nav className="flex flex-wrap gap-4">{pages?.map((p) => <Link key={p.slug} to={`/pages/${p.slug}`} className="hover:text-foreground">{p.title}</Link>)}</nav>
        </div>
      </footer>
    </div>
  )
}
