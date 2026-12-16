import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { SESSION_EXPIRED_EVENT, api, tokenStore } from '../lib/api'
import { AuthContext } from './context'

export function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState(null)
  // Only wait for the server when a token was saved from an earlier visit.
  const [loading, setLoading] = useState(() => Boolean(tokenStore.get()))

  useEffect(() => {
    if (!tokenStore.get()) return

    let cancelled = false
    api('/user')
      .then((currentUser) => {
        if (!cancelled) setUser(currentUser)
      })
      .catch(() => {
        // A 401 already cleared the token; other errors just show the login page.
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  // Any API call that gets "401 Unauthenticated" sends the user back to login.
  useEffect(() => {
    const handleExpired = () => {
      setUser(null)
      queryClient.clear()
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired)
  }, [queryClient])

  const login = useCallback(async (email, password) => {
    const data = await api('/login', { method: 'POST', body: { email, password } })
    tokenStore.set(data.token)
    setUser(data.user)
  }, [])

  const logout = useCallback(async () => {
    try {
      await api('/logout', { method: 'POST' })
    } catch {
      // The token may already be invalid; log out locally anyway.
    }
    tokenStore.clear()
    setUser(null)
    queryClient.clear()
  }, [queryClient])

  // After the name or email is changed on the My account page.
  const updateUser = useCallback((changed) => setUser(changed), [])

  const value = useMemo(() => ({ user, loading, login, logout, updateUser }), [user, loading, login, logout, updateUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
