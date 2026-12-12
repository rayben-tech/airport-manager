import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser, login as apiLogin, logout as apiLogout, onUnauthorized, register as apiRegister } from '../lib/api'
import { AuthContext, type AuthContextValue } from '../lib/auth'
import type { User } from '../types'
import { leaveGuestMode } from '../lib/guestMode'

export default function AuthProvider({ children }: { children: ReactNode }) {
  // Keeps the logged-in user and shares it with the whole app (login / logout)
  const navigate = useNavigate()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  // Restore the session from the HttpOnly cookie.
  useEffect(() => {
    let active = true
    getCurrentUser()
      .then((u) => active && setUser(u))
      .catch(() => active && setUser(null))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  // any 401 on an authenticated call: the token is already cleared, go back to the login page
  useEffect(() => {
    onUnauthorized(() => {
      if (user) {
        setUser(null)
        navigate('/login', { replace: true })
      }
    })
    return () => onUnauthorized(null)
  }, [navigate, user])

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiLogin(email, password)
    leaveGuestMode()
    setUser(res.user)
    return res.user
  }, [])

  const register = useCallback(async (body: { email: string; password: string; firstName: string; lastName: string; phone?: string }) => {
    const res = await apiRegister(body)
    leaveGuestMode()
    setUser(res.user)
    return res.user
  }, [])

  const logout = useCallback(() => {
    void apiLogout().catch(() => undefined)
    setUser(null)
    navigate('/login', { replace: true })
  }, [navigate])

  const value = useMemo<AuthContextValue>(() => ({ user, loading, login, register, logout }), [user, loading, login, register, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
