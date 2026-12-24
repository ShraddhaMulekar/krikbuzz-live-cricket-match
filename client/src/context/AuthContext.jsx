import { createContext, useCallback, useContext, useMemo, useState } from "react"
import {
  clearAuth,
  getStoredAuth,
  login as loginRequest,
  saveAuth,
  signup as signupRequest,
  toPublicUser,
} from "../api/client"

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => getStoredAuth())

  const persist = useCallback((data) => {
    const next = {
      token: data.token,
      user: toPublicUser(data.user),
    }
    saveAuth(next)
    setAuth(next)
  }, [])

  const signup = useCallback(async (form) => {
    const data = await signupRequest(form)
    persist(data)
  }, [persist])

  const login = useCallback(async (form) => {
    const data = await loginRequest(form)
    persist(data)
  }, [persist])

  const logout = useCallback(() => {
    clearAuth()
    setAuth(null)
  }, [])

  const value = useMemo(() => ({
    user: auth?.user ?? null,
    token: auth?.token ?? null,
    isAuthenticated: Boolean(auth?.token),
    signup,
    login,
    logout,
  }), [auth, signup, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider")
  }
  return context
}
