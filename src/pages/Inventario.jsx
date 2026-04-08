import { useMemo, useState } from 'react'
import { INVENTARIO_ITEMS } from '../data/mockData'

export default function Inventario() {
  const [search, setSearch] = useState('')

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return INVENTARIO_ITEMS
    return INVENTARIO_ITEMS.filter((item) => item.titulo.toLowerCase().includes(query))
  }, [search])

  return (
    <section>
      <h2 style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-dark)', fontSize: 30, marginBottom: 8 }}>
        Inventario
      </h2>
      <p style={{ color: 'var(--color-mid)', marginBottom: 16 }}>
        Control de existencias y alertas de reposicion.
      </p>

      <div style={{ marginBottom: 12 }}>
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar libro por titulo..."
          style={{
            width: '100%',
            maxWidth: 380,
            height: 40,
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--color-border)',
            padding: '0 12px',
            background: '#fff',
            color: 'var(--color-dark)',
          }}
        />
      </div>

      <div
        style={{
          background: '#F0EBE0',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          padding: 14,
        }}
      >
        <ul style={{ listStyle: 'none', display: 'grid', gap: 10 }}>
          {filteredItems.map((item) => {
            const bajo = item.disponible < item.minimo
            return (
              <li
                key={item.titulo}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: '#FAF7F2',
                  border: '1px solid var(--color-border)',
                }}
              >
                <span style={{ color: 'var(--color-dark)' }}>{item.titulo}</span>
                <span style={{ color: bajo ? 'var(--color-danger)' : '#2d6a4f', fontWeight: 600 }}>
                  {item.disponible} / min {item.minimo}
                </span>
              </li>
            )
          })}
          {filteredItems.length === 0 ? (
            <li
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: '#FAF7F2',
                border: '1px solid var(--color-border)',
                color: 'var(--color-muted)',
              }}
            >
              No se encontraron libros con ese criterio.
            </li>
          ) : null}
        </ul>
      </div>
    </section>
  )
}
