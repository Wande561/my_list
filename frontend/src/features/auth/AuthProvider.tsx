import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react'
import { api, clearSession, getToken, readStoredUser, setToken, storeUser } from '../../lib/api'
import type { AuthResponse, User } from './types'

type AuthValue = {
  user: User | null
  ready: boolean
  login: (email: string, password: string) => Promise<void>
  register: (displayName: string, email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(() => readStoredUser<User>())
  const [ready, setReady] = useState(() => !getToken())

  // Validate a stored token once on startup.
  useEffect(() => {
    if (!getToken()) {
      setReady(true)
      return
    }

    let cancelled = false
    api<User>('/auth/me')
      .then((me) => {
        if (cancelled) return
        setUser(me)
        storeUser(me)
      })
      .catch(() => {
        if (cancelled) return
        clearSession()
        setUser(null)
      })
      .finally(() => {
        if (!cancelled) setReady(true)
      })

    return () => {
      cancelled = true
    }
  }, [])

  // The API client fires this when a token expires or is rejected.
  useEffect(() => {
    const onUnauthorized = () => setUser(null)
    window.addEventListener('mylist:unauthorized', onUnauthorized)
    return () => window.removeEventListener('mylist:unauthorized', onUnauthorized)
  }, [])

  const applySession = useCallback((auth: AuthResponse) => {
    setToken(auth.token)
    storeUser(auth.user)
    setUser(auth.user)
  }, [])

  const login = useCallback(
    async (email: string, password: string) => {
      const auth = await api<AuthResponse>('/auth/login', {
        method: 'POST',
        json: { email, password },
      })
      applySession(auth)
    },
    [applySession],
  )

  const register = useCallback(
    async (displayName: string, email: string, password: string) => {
      const auth = await api<AuthResponse>('/auth/register', {
        method: 'POST',
        json: { displayName, email, password },
      })
      applySession(auth)
    },
    [applySession],
  )

  const logout = useCallback(() => {
    clearSession()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, ready, login, register, logout }),
    [user, ready, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
