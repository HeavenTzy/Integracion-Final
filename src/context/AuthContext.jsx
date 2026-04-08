// src/context/AuthContext.jsx
import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)
const ADMIN_SESSION_KEY = 'bookflow_admin_session'

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(() => {
    try {
      const raw = localStorage.getItem(ADMIN_SESSION_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })

  const login = (email, password) => {
    if (email === 'admin@bookflow.co' && password === 'admin123') {
      const session = { email, nombre: 'Administrador' }
      setAdmin(session)
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session))
      return true
    }
    return false
  }

  const logout = () => {
    setAdmin(null)
    localStorage.removeItem(ADMIN_SESSION_KEY)
  }

  return (
    <AuthContext.Provider value={{ admin, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
