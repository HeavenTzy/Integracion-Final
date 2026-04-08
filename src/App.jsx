// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/layout/ProtectedRoute'

import Login      from './pages/Login'
import Dashboard  from './pages/Dashboard'
import Catalogo   from './pages/Catalogo'
import Usuarios   from './pages/Usuarios'
import Pedidos    from './pages/Pedidos'
import Inventario from './pages/Inventario'
import AsistenteIA from './pages/AsistenteIA'
import MainLayout from './components/layout/MainLayout'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard"   element={<Dashboard />} />
            <Route path="catalogo"    element={<Catalogo />} />
            <Route path="usuarios"    element={<Usuarios />} />
            <Route path="pedidos"     element={<Pedidos />} />
            <Route path="inventario"  element={<Inventario />} />
            <Route path="asistente"   element={<AsistenteIA />} />
          </Route>
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
