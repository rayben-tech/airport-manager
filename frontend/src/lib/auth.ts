import { createContext, useContext } from 'react'
import type { User } from '../types'

export interface AuthContextValue {
  user: User | null
  /** true while the stored token is being checked on startup */
  loading: boolean
  login: (email: string, password: string) => Promise<User>
  register: (body: { email: string; password: string; firstName: string; lastName: string; phone?: string }) => Promise<User>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  // Gives access to the logged-in user and login/logout
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
