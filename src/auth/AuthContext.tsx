import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { signupLocale } from '../i18n/app'
import { api, setToken } from '../lib/api'
import { visitSource } from '../lib/source'
import type { AuthUser, SessionResponse } from '../types'

interface AuthState {
  user: AuthUser | null
  login: (email: string, password: string) => Promise<void>
  loginWithGoogle: (idToken: string) => Promise<void>
  register: (data: RegisterInput) => Promise<void>
  updateUser: (partial: Partial<AuthUser>) => void
  logout: () => void
}

export interface RegisterInput {
  user_name: string
  email: string
  password: string
}

const USER_KEY = 'godtasker.user'

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as AuthUser) : null
  })

  useEffect(() => {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
    else localStorage.removeItem(USER_KEY)
  }, [user])

  async function login(email: string, password: string) {
    const { data } = await api.post<SessionResponse>('/sessions', {
      email,
      password,
    })
    setToken(data.token)
    setUser(data.user)
  }

  // `idToken` comes from Google Identity Services (see GoogleSignInButton);
  // the server verifies it and creates/links the account.
  async function loginWithGoogle(idToken: string) {
    const { data } = await api.post<SessionResponse>('/sessions/google', {
      idToken,
      // Only used for a brand-new account, whose welcome task comes in this language.
      locale: signupLocale(),
      source: visitSource,
    })
    setToken(data.token)
    setUser(data.user)
  }

  async function register(input: RegisterInput) {
    await api.post('/users', { ...input, locale: signupLocale(), source: visitSource })
    // Registration does not return a token; log in to obtain one.
    await login(input.email, input.password)
  }

  // Merge fields into the cached user (e.g. after a profile edit) so the
  // sidebar and avatar stay in sync. The effect above persists to localStorage.
  function updateUser(partial: Partial<AuthUser>) {
    setUser(prev => (prev ? { ...prev, ...partial } : prev))
  }

  function logout() {
    setToken(null)
    setUser(null)
  }

  // AuthProvider only re-renders when `user` changes, so a fresh value object
  // here is created exactly when it should be.
  const value: AuthState = { user, login, loginWithGoogle, register, updateUser, logout }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
