import { NavLink } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { LogOut } from 'lucide-react'
import { NAV_ITEMS } from '../../config/navigation'

export default function Sidebar() {
  const { logout } = useAuth()

  return (
    <aside
      style={{
        width: 'var(--sidebar-w)',
        background: '#2C2418',
        height: '100vh',
        position: 'fixed',
        top: 0,
        left: 0,
        display: 'flex',
        flexDirection: 'column',
        padding: '24px 0',
      }}
    >
      <div
        style={{
          padding: '0 24px 28px',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <p style={{ fontFamily: 'var(--font-serif)', color: '#F5F0E8', fontSize: 18 }}>
          Book flow AI Commerce
        </p>
        <p
          style={{
            color: '#6B5C44',
            fontSize: 11,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            marginTop: 4,
          }}
        >
          Panel Admin
        </p>
      </div>

      <nav style={{ flex: 1, padding: '16px 12px' }}>
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 14px',
              borderRadius: 8,
              marginBottom: 4,
              color: isActive ? '#F5F0E8' : '#8A7A60',
              background: isActive ? 'rgba(180,140,80,0.15)' : 'transparent',
              fontSize: 15,
              transition: 'all 0.15s',
            })}
          >
            <Icon size={18} style={{ color: 'var(--color-gold)' }} />
            {label}
          </NavLink>
        ))}
      </nav>

      <button
        onClick={logout}
        style={{
          margin: '0 12px',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '10px 14px',
          borderRadius: 8,
          background: 'transparent',
          border: 'none',
          color: '#6B5C44',
          fontSize: 15,
          cursor: 'pointer',
        }}
      >
        <LogOut size={18} />
        Cerrar sesion
      </button>
    </aside>
  )
}
