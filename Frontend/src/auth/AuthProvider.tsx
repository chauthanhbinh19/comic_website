import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { get, post, refreshSession, setAccessToken, setAuthLostHandler } from '@/lib/api'
import type { User } from '@/lib/types'
import { AuthContext, type AuthState } from './auth-context'

interface LoginResult { user: User; access_token: string }

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const qc = useQueryClient()

  const fetchMe = useCallback(async () => {
    const me = await get<User>('/me')
    setUser(me)
    return me
  }, [])

  // restore the session on page load via the httpOnly refresh cookie
  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        if (await refreshSession()) await fetchMe()
      } catch {
        setUser(null)
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => { alive = false }
  }, [fetchMe])

  useEffect(() => {
    setAuthLostHandler(() => { setAccessToken(null); setUser(null); qc.clear() })
  }, [qc])

  const finish = useCallback(async (r: LoginResult) => {
    setAccessToken(r.access_token)
    qc.clear()
    return fetchMe()
  }, [fetchMe, qc])

  const value = useMemo<AuthState>(() => ({
    user,
    loading,
    isStaff: user?.role?.scope === 'admin',
    can: (perm) => Boolean(user && (user.role?.name === 'super_admin' || user.permissions?.includes(perm))),
    login: async (identifier, password) => finish(await post<LoginResult>('/auth/login', { identifier, password, device_name: navigator.userAgent.slice(0, 100) })),
    loginWithGoogle: async (idToken) => finish(await post<LoginResult>('/auth/google', { id_token: idToken })),
    register: async (data) => { await post('/auth/register', data) },
    logout: async () => {
      try { await post('/auth/logout') } finally { setAccessToken(null); setUser(null); qc.clear() }
    },
    reload: async () => { await fetchMe() },
  }), [user, loading, finish, fetchMe, qc])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
