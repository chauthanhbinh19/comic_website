import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './auth-context'
import { Spinner } from '@/components/common'

export function RequireAuth() {
  const { user, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <Spinner className="py-24" />
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />
  return <Outlet />
}

export function RequireStaff() {
  const { user, loading, isStaff } = useAuth()
  const loc = useLocation()
  if (loading) return <Spinner className="py-24" />
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  if (!isStaff) return <Navigate to="/" replace />
  return <Outlet />
}

// hides UI that the current staff member has no permission for
export function Can({ perm, children }: { perm: string | string[]; children: React.ReactNode }) {
  const { can } = useAuth()
  const list = Array.isArray(perm) ? perm : [perm]
  return list.some(can) ? <>{children}</> : null
}

export function RequirePerm({ perm, children }: { perm: string | string[]; children: React.ReactNode }) {
  const { can } = useAuth()
  const list = Array.isArray(perm) ? perm : [perm]
  if (list.some(can)) return <>{children}</>
  return (
    <div className="mx-auto max-w-md space-y-2 py-24 text-center">
      <p className="text-5xl font-bold text-muted-foreground">403</p>
      <h1 className="text-lg font-semibold">Bạn không có quyền truy cập mục này</h1>
      <p className="text-sm text-muted-foreground">Cần quyền: {list.join(' hoặc ')}. Liên hệ quản trị viên cấp cao hơn nếu bạn cần truy cập.</p>
    </div>
  )
}
