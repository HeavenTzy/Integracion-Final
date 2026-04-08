import { useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { TITLE_BY_PATH } from '../../config/navigation'

export default function Topbar() {
  const location = useLocation()
  const { admin } = useAuth()
  const title = TITLE_BY_PATH[location.pathname] ?? 'Panel'

  return (
    <header
      style={{
        height: 72,
        borderBottom: '1px solid var(--color-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        background: 'var(--color-bg)',
      }}
    >
      <div>
        <h1
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: 24,
            color: 'var(--color-dark)',
            lineHeight: 1.1,
          }}
        >
          {title}
        </h1>
      </div>
      <div style={{ color: 'var(--color-muted)', fontSize: 14 }}>
        {admin?.nombre ?? 'Administrador'}
      </div>
    </header>
  )
}
