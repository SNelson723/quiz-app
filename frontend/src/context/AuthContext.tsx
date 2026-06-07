import { createContext, useContext, useState, useCallback, type ReactNode } from "react"
import type { User } from "../types"

interface AuthState {
  user: User | null
  token: string | null
}

interface AuthContextValue extends AuthState {
  setAuth: (user: User, token: string) => void
  clearAuth: () => void
  isAdmin: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

function loadInitialAuth(): AuthState {
  try {
    const token = localStorage.getItem("token")
    const raw = localStorage.getItem("user")
    if (token && raw) return { token, user: JSON.parse(raw) }
  } catch {
    // corrupted storage — ignore
  }
  return { token: null, user: null }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuthState] = useState<AuthState>(loadInitialAuth)

  const setAuth = useCallback((user: User, token: string) => {
    localStorage.setItem("token", token)
    localStorage.setItem("user", JSON.stringify(user))
    setAuthState({ user, token })
  }, [])

  const clearAuth = useCallback(() => {
    localStorage.removeItem("token")
    localStorage.removeItem("user")
    setAuthState({ user: null, token: null })
  }, [])

  return (
    <AuthContext.Provider value={{ ...auth, setAuth, clearAuth, isAdmin: auth.user?.role === "admin" }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider")
  return ctx
}
