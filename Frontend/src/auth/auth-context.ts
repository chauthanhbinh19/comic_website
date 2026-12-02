import { createContext, useContext } from 'react'
import type { User } from '@/lib/types'

export interface AuthState {
  user: User | null
  loading: boolean
  login: (identifier: string, password: string) => Promise<User>
  loginWithGoogle: (idToken: string) => Promise<User>
  register: (data: { email: string; password: string; display_name?: string }) => Promise<void>
  logout: () => Promise<void>
  reload: () => Promise<void>
  can: (permission: string) => boolean
  isStaff: boolean
}
export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
