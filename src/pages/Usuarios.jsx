import { USUARIOS_DATA } from '../data/mockData'

export default function Usuarios() {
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
        <ul style={{ listStyle: 'none', display: 'grid', gap: 10 }}>
          {USUARIOS_DATA.map((user) => (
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
