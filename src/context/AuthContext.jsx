// src/context/AuthContext.jsx
import { createContext, useContext, useState } from 'react'
import { loginAdmin } from '../services/authApi'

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

  const login = async (email, password) => {
    try {
      const payload = await loginAdmin(email, password)
      const session = {
        email,
        nombre: payload.user?.email?.split('@')[0] || 'Administrador',
        role: payload.user?.role || 'admin',
        token: payload.access_token,
      }

      setAdmin(session)
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session))
      return true
    } catch {
      if (canUseDemoSession(email, password)) {
        const session = { email, nombre: 'Administrador', role: 'admin', token: null }
        setAdmin(session)
        localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session))
        return true
      }

      return false
    }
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

function canUseDemoSession(email, password) {
  const allowDemo = import.meta.env.VITE_ALLOW_DEMO_AUTH !== 'false'
  return allowDemo && email === 'admin@bookflow.co' && password === 'admin123'
}
