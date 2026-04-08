import { PEDIDOS_DATA } from '../data/mockData'

export default function Pedidos() {
  return (
    <section>
      <h2 style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-dark)', fontSize: 30, marginBottom: 8 }}>
        Pedidos
      </h2>
      <p style={{ color: 'var(--color-mid)', marginBottom: 16 }}>
        Flujo de solicitudes, aprobacion y entrega.
      </p>

      <div style={{ display: 'grid', gap: 10 }}>
        {PEDIDOS_DATA.map((pedido) => (
          <article
            key={pedido.id}
            style={{
              background: '#F0EBE0',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              padding: 14,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <p style={{ color: 'var(--color-dark)', marginBottom: 3 }}>
                {pedido.id} - {pedido.libro}
              </p>
              <p style={{ color: 'var(--color-muted)', fontSize: 14 }}>{pedido.usuario}</p>
            </div>
            <span style={{ color: estadoColor(pedido.estado), fontWeight: 600 }}>{pedido.estado}</span>
          </article>
        ))}
      </div>
    </section>
  )
}

function estadoColor(estado) {
  if (estado === 'Entregado') return '#2d6a4f'
  if (estado === 'Aprobado') return '#996c1f'
  return 'var(--color-danger)'
}
