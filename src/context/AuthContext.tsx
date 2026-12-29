import React, { createContext, useContext, useState, useEffect, useRef, type ReactNode } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { AuthUser } from '../api/auth'
import { registerSessionExpiredHandler } from '../api/client'
import logoutSignal from '../utils/logoutSignal'
import { registerPushToken } from '../services/pushSetup'

type AuthCtx = {
  user: AuthUser | null
  token: string | null
  loading: boolean
  saveAuth: (user: AuthUser, token: string) => Promise<void>
  updateUser: (user: AuthUser) => Promise<void>
  clearAuth: () => Promise<void>
}

const AuthContext = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]   = useState<AuthUser | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    AsyncStorage.multiGet(['meri_diet_token', 'meri_diet_user']).then(pairs => {
      const tk = pairs[0][1]
      const us = pairs[1][1]
      if (tk) setToken(tk)
      if (us) {
        try { setUser(JSON.parse(us)) } catch {}
      }
      setLoading(false)
      // Refresh push token for returning users (re-asks if previously denied)
      if (tk) registerPushToken().catch(() => {})
    })
  }, [])

  async function saveAuth(user: AuthUser, token: string) {
    setUser(user)
    setToken(token)
    await AsyncStorage.multiSet([
      ['meri_diet_token', token],
      ['meri_diet_user', JSON.stringify(user)],
    ])
    // Register push token after every login/register — non-blocking
    registerPushToken().catch(() => {})
  }

  async function updateUser(user: AuthUser) {
    setUser(user)
    await AsyncStorage.setItem('meri_diet_user', JSON.stringify(user))
  }

  async function clearAuth() {
    await AsyncStorage.multiRemove(['meri_diet_token', 'meri_diet_user'])
    setUser(null)
    setToken(null)
    logoutSignal.fire()
  }

  // Keep a stable ref so the API client always calls the latest clearAuth,
  // even though clearAuth is re-created each render.
  const clearAuthRef = useRef(clearAuth)
  useEffect(() => { clearAuthRef.current = clearAuth })
  useEffect(() => {
    registerSessionExpiredHandler(() => clearAuthRef.current())
  }, [])

  return (
    <AuthContext.Provider value={{ user, token, loading, saveAuth, updateUser, clearAuth }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>')
  return ctx
}
