import { useEffect, useState } from 'react'
import { PEDIDOS_DATA } from '../data/mockData'
import { getOrders } from '../services/ordersApi'

export default function Pedidos() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadOrders() {
      setLoading(true)
      setError('')

      try {
        const payload = await getOrders()
        if (!active) return
        setOrders(payload.map(mapOrder))
      } catch (currentError) {
        if (!active) return
        setError(currentError.message)
        setOrders(PEDIDOS_DATA)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadOrders()

    return () => {
      active = false
    }
  }, [])

  return (
    <section>
      <h2 style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-dark)', fontSize: 30, marginBottom: 8 }}>
        Pedidos
      </h2>
      <p style={{ color: 'var(--color-mid)', marginBottom: 16 }}>
        Flujo de solicitudes, aprobacion y entrega.
      </p>

      <div style={{ display: 'grid', gap: 10 }}>
        {error ? (
          <p style={errorStyle}>
            {error} Se muestran datos locales de referencia.
          </p>
        ) : null}

        {!loading && orders.length === 0 ? (
          <article style={emptyStyle}>No hay pedidos registrados en Orders Service.</article>
        ) : null}

        {orders.map((pedido) => (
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

function mapOrder(order, index) {
  return {
    id: order.id || `P-${String(index + 1).padStart(4, '0')}`,
    usuario: order.customer_id || order.usuario || 'Cliente no registrado',
    libro: order.book_title || order.libro || order.message || 'Pedido sin detalle',
    estado: order.status || order.estado || 'Pendiente',
  }
}

function estadoColor(estado) {
  if (estado === 'Entregado') return '#2d6a4f'
  if (estado === 'Aprobado') return '#996c1f'
  return 'var(--color-danger)'
}

const emptyStyle = {
  background: '#F0EBE0',
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-md)',
  padding: 14,
  color: 'var(--color-muted)',
}

const errorStyle = {
  color: 'var(--color-danger)',
  background: '#F4DDD4',
  border: '1px solid #D6A08F',
  borderRadius: 8,
  padding: '10px 12px',
}
