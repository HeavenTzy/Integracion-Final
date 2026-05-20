import { useEffect, useState } from 'react'
import { USUARIOS_DATA } from '../data/mockData'
import { getAuthUsers } from '../services/authApi'

export default function Usuarios() {
  const [users, setUsers] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadUsers() {
      setError('')

      try {
        const payload = await getAuthUsers()
        if (!active) return
        setUsers(payload.map(mapUser))
      } catch (currentError) {
        if (!active) return
        setError(currentError.message)
        setUsers(USUARIOS_DATA)
      }
    }

    loadUsers()

    return () => {
      active = false
    }
  }, [])

  return (
    <section>
      <h2 style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-dark)', fontSize: 30, marginBottom: 8 }}>
        Usuarios
      </h2>
      <p style={{ color: 'var(--color-mid)', marginBottom: 16 }}>
        Administracion de lectores y estado de cuenta.
      </p>

      <div
        style={{
          background: '#F0EBE0',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          padding: 16,
        }}
      >
        {error ? (
          <p style={errorStyle}>
            {error} Se muestran datos locales de referencia.
          </p>
        ) : null}
        <ul style={{ listStyle: 'none', display: 'grid', gap: 10 }}>
          {users.map((user) => (
            <li
              key={user.correo}
              style={{
                background: '#FAF7F2',
                border: '1px solid var(--color-border)',
                borderRadius: 8,
                padding: '10px 12px',
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <p style={{ color: 'var(--color-dark)' }}>{user.nombre}</p>
                <p style={{ color: 'var(--color-muted)', fontSize: 14 }}>{user.correo}</p>
              </div>
              <span style={{ color: user.estado === 'Activo' ? '#2d6a4f' : 'var(--color-danger)' }}>{user.estado}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function mapUser(user) {
  return {
    nombre: user.email?.split('@')[0] || user.nombre || 'Usuario',
    correo: user.email || user.correo,
    estado: user.is_verified || user.estado === 'Activo' ? 'Activo' : 'Pendiente',
  }
}

const errorStyle = {
  color: 'var(--color-danger)',
  background: '#F4DDD4',
  border: '1px solid #D6A08F',
  borderRadius: 8,
  padding: '10px 12px',
  marginBottom: 12,
}
