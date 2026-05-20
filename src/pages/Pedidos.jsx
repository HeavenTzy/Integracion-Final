import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { PEDIDOS_DATA } from '../data/mockData'
import { getOrders, updateOrderStatus } from '../services/ordersApi'

const STATUS_OPTIONS = [
  { value: 'pending', label: 'Pendiente' },
  { value: 'entregado', label: 'Entregado' },
  { value: 'cancelado', label: 'Cancelado' },
]

export default function Pedidos() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function loadOrders() {
    setLoading(true)
    setError('')

    try {
      const payload = await getOrders()
      setOrders(payload.map(mapOrder))
    } catch (currentError) {
      setError(`${currentError.message} Se muestran datos locales de referencia.`)
      setOrders(PEDIDOS_DATA.map(mapOrder))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()
  }, [])

  async function handleStatusChange(order, nextStatus, forceSync = false) {
    if (!order.backendId || (!forceSync && nextStatus === order.estado)) return

    setSavingId(order.backendId)
    setError('')
    setMessage('')

    try {
      const updated = await updateOrderStatus(order.backendId, nextStatus)
      setOrders((current) =>
        current.map((item) =>
          item.backendId === order.backendId ? mapOrder(updated) : item,
        ),
      )
      setMessage(forceSync ? 'Inventario sincronizado.' : 'Estado actualizado e inventario sincronizado.')
    } catch (currentError) {
      setError(currentError.message)
    } finally {
      setSavingId('')
    }
  }

  return (
    <section>
      <div style={headerStyle}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-dark)', fontSize: 30, marginBottom: 8 }}>
            Pedidos
          </h2>
          <p style={{ color: 'var(--color-mid)' }}>
            Flujo de solicitudes, entrega y cancelacion conectado a inventario.
          </p>
        </div>
        <button type="button" onClick={loadOrders} disabled={loading} style={ghostButtonStyle}>
          <RefreshCw size={15} />
          Actualizar
        </button>
      </div>

      {error ? <p style={errorStyle}>{error}</p> : null}
      {message ? <p style={successStyle}>{message}</p> : null}

      <div style={{ display: 'grid', gap: 10 }}>
        {!loading && orders.length === 0 ? (
          <article style={emptyStyle}>No hay pedidos registrados en Orders Service.</article>
        ) : null}

        {orders.map((pedido) => {
          const saving = savingId === pedido.backendId

          return (
            <article key={pedido.id} style={orderCardStyle}>
              <div>
                <p style={{ color: 'var(--color-dark)', marginBottom: 3, fontWeight: 700 }}>
                  {pedido.numero} - {pedido.libro}
                </p>
                <p style={{ color: 'var(--color-muted)', fontSize: 14 }}>
                  {pedido.usuario} · {pedido.items} item(s) · {pedido.total}
                </p>
                <p style={{ color: pedido.inventoryApplied ? '#2d6a4f' : 'var(--color-danger)', fontSize: 13, marginTop: 4 }}>
                  Inventario: {pedido.inventoryStatus}
                </p>
              </div>

              <div style={statusGroupStyle}>
                <span style={{ ...statusBadgeStyle, ...statusTone(pedido.estado) }}>
                  {statusLabel(pedido.estado)}
                </span>
                <select
                  value={pedido.estado}
                  disabled={saving || !pedido.backendId}
                  onChange={(event) => handleStatusChange(pedido, event.target.value)}
                  style={selectStyle}
                  aria-label={`Cambiar estado de ${pedido.numero}`}
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {!pedido.inventoryApplied && pedido.estado !== 'cancelado' ? (
                  <button
                    type="button"
                    disabled={saving || !pedido.backendId}
                    onClick={() => handleStatusChange(pedido, pedido.estado, true)}
                    style={smallButtonStyle}
                  >
                    Sincronizar stock
                  </button>
                ) : null}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

function mapOrder(order, index = 0) {
  const backendId = order.id || ''
  return {
    id: backendId || `P-${String(index + 1).padStart(4, '0')}`,
    backendId,
    numero: order.order_number || order.id || `P-${String(index + 1).padStart(4, '0')}`,
    usuario: order.customer_name || order.customer_id || order.usuario || 'Cliente no registrado',
    libro: order.book_title || order.libro || order.message || 'Pedido sin detalle',
    estado: normalizeStatus(order.status || order.estado || 'pending'),
    total: currency(order.total_amount || 0),
    items: order.item_count || 1,
    inventoryApplied: Boolean(order.inventory_applied),
    inventoryStatus: order.inventory_status || 'sin sincronizar',
  }
}

function normalizeStatus(value) {
  const cleanValue = String(value || '').trim().toLowerCase()
  if (cleanValue === 'entregado' || cleanValue === 'delivered' || cleanValue === 'aprobado') return 'entregado'
  if (cleanValue === 'cancelado' || cleanValue === 'cancelled' || cleanValue === 'canceled') return 'cancelado'
  return 'pending'
}

function statusLabel(status) {
  return STATUS_OPTIONS.find((option) => option.value === status)?.label || 'Pendiente'
}

function statusTone(status) {
  if (status === 'entregado') {
    return { color: '#2d6a4f', background: '#E1EFE5', borderColor: '#A9CBB2' }
  }
  if (status === 'cancelado') {
    return { color: 'var(--color-danger)', background: '#F4DDD4', borderColor: '#D6A08F' }
  }
  return { color: '#996c1f', background: '#FFF2CC', borderColor: '#D6B86A' }
}

function currency(value) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(value)
}

const headerStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: 16,
  alignItems: 'center',
  marginBottom: 16,
  flexWrap: 'wrap',
}

const orderCardStyle = {
  background: '#F0EBE0',
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-md)',
  padding: 14,
  display: 'flex',
  justifyContent: 'space-between',
  gap: 14,
  alignItems: 'center',
  flexWrap: 'wrap',
}

const statusGroupStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-end',
  gap: 10,
  flexWrap: 'wrap',
}

const statusBadgeStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: 32,
  border: '1px solid',
  borderRadius: 8,
  padding: '6px 10px',
  fontWeight: 700,
  whiteSpace: 'nowrap',
}

const selectStyle = {
  minWidth: 150,
  height: 38,
  borderRadius: 8,
  border: '1px solid var(--color-border)',
  background: '#FAF7F2',
  color: 'var(--color-dark)',
  padding: '0 10px',
  cursor: 'pointer',
}

const smallButtonStyle = {
  minHeight: 34,
  borderRadius: 8,
  border: '1px solid var(--color-border)',
  background: '#FAF7F2',
  color: 'var(--color-dark)',
  padding: '7px 10px',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
}

const ghostButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 7,
  minHeight: 40,
  background: '#FAF7F2',
  color: 'var(--color-dark)',
  border: '1px solid var(--color-border)',
  borderRadius: 8,
  padding: '10px 14px',
  cursor: 'pointer',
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
  marginBottom: 10,
}

const successStyle = {
  color: '#2d6a4f',
  background: '#E1EFE5',
  border: '1px solid #A9CBB2',
  borderRadius: 8,
  padding: '10px 12px',
  marginBottom: 10,
}
