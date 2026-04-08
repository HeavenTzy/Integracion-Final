import { useMemo, useState } from 'react'
import { CATALOGO_DATA } from '../data/mockData'

export default function Catalogo() {
  const [search, setSearch] = useState('')

  const filteredData = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return CATALOGO_DATA
    return CATALOGO_DATA.filter((item) => {
      const text = `${item.titulo} ${item.autor} ${item.genero}`.toLowerCase()
      return text.includes(query)
    })
  }, [search])

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-dark)', fontSize: 30 }}>Catalogo</h2>
          <p style={{ color: 'var(--color-mid)' }}>Gestion editorial de libros y clasificacion</p>
        </div>
        <button
          style={{
            background: 'var(--color-gold)',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            padding: '10px 14px',
            cursor: 'pointer',
          }}
        >
          Nuevo libro
        </button>
      </div>

      <div style={{ marginBottom: 12 }}>
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar por titulo, autor o genero..."
          style={{
            width: '100%',
            maxWidth: 420,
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
          overflow: 'hidden',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#E9E1D3' }}>
              <th style={th}>Titulo</th>
              <th style={th}>Autor</th>
              <th style={th}>Genero</th>
              <th style={th}>Stock</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.map((item) => (
              <tr key={item.titulo}>
                <td style={td}>{item.titulo}</td>
                <td style={td}>{item.autor}</td>
                <td style={td}>{item.genero}</td>
                <td style={td}>{item.stock}</td>
              </tr>
            ))}
            {filteredData.length === 0 ? (
              <tr>
                <td style={td} colSpan={4}>
                  No se encontraron resultados para tu busqueda.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  )
}

const th = {
  textAlign: 'left',
  padding: '12px 14px',
  color: 'var(--color-dark)',
  fontSize: 14,
}

const td = {
  borderTop: '1px solid var(--color-border)',
  padding: '12px 14px',
  color: 'var(--color-mid)',
}
