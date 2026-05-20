import { useEffect, useState } from 'react'
import {
  DASHBOARD_ALERTS,
  DASHBOARD_ACTIVITY,
  DASHBOARD_METRICS,
} from '../data/mockData'
import { getCatalogSummary } from '../services/catalogApi'
import { getInventoryItems } from '../services/inventoryApi'
import { getOrders } from '../services/ordersApi'

const cardStyle = {
  background: '#F0EBE0',
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-md)',
  padding: 18,
}

const kpiStyle = {
  ...cardStyle,
  minHeight: 110,
}

export default function Dashboard() {
  const [metrics, setMetrics] = useState(DASHBOARD_METRICS)
  const [activity, setActivity] = useState(DASHBOARD_ACTIVITY)
  const [alerts, setAlerts] = useState(DASHBOARD_ALERTS)

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      try {
        const [catalogSummary, inventoryPayload, orders] = await Promise.all([
          getCatalogSummary(),
          getInventoryItems(),
          getOrders().catch(() => []),
        ])

        if (!active) return

        setMetrics([
          {
            id: 'books',
            label: 'Libros activos',
            value: formatNumber(catalogSummary.total_books || 0),
            tone: 'normal',
          },
          {
            id: 'catalog',
            label: 'Categorias',
            value: formatNumber(catalogSummary.total_categories || 0),
            tone: 'normal',
          },
          {
            id: 'stock',
            label: 'Unidades disponibles',
            value: formatNumber(inventoryPayload.meta?.stockTotal || 0),
            tone: 'normal',
          },
          {
            id: 'low-stock',
            label: 'Stock critico',
            value: formatNumber(inventoryPayload.meta?.bajoStock || 0),
            tone: inventoryPayload.meta?.bajoStock ? 'danger' : 'normal',
          },
        ])
        setActivity([
          `${catalogSummary.total_books || 0} libros sincronizados desde Catalog Service.`,
          `${inventoryPayload.meta?.total || 0} items cargados desde Inventory Service.`,
          `${orders.length} pedidos reportados por Orders Service.`,
          'Asistente IA conectado al gateway de SmartCommerce.',
        ])
        setAlerts(
          inventoryPayload.meta?.bajoStock
            ? [`${inventoryPayload.meta.bajoStock} libros con stock critico.`]
            : ['Sin alertas criticas de inventario.'],
        )
      } catch {
        if (!active) return
        setMetrics(DASHBOARD_METRICS)
        setActivity(DASHBOARD_ACTIVITY)
        setAlerts(DASHBOARD_ALERTS)
      }
    }

    loadDashboard()

    return () => {
      active = false
    }
  }, [])

  return (
    <section>
      <h2
        style={{
          fontFamily: 'var(--font-serif)',
          color: 'var(--color-dark)',
          marginBottom: 8,
          fontSize: 30,
        }}
      >
        Vista General
      </h2>
      <p style={{ color: 'var(--color-mid)', marginBottom: 22 }}>
        Panel administrativo de la libreria con foco en operacion diaria.
      </p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: 12,
          marginBottom: 16,
        }}
      >
        {metrics.map((metric) => (
          <article key={metric.id} style={kpiStyle}>
            <p style={{ color: 'var(--color-muted)', marginBottom: 8 }}>{metric.label}</p>
            <p
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 34,
                color: metric.tone === 'danger' ? 'var(--color-danger)' : 'var(--color-dark)',
              }}
            >
              {metric.value}
            </p>
          </article>
        ))}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '2fr 1fr',
          gap: 12,
        }}
      >
        <article style={cardStyle}>
          <h3 style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-dark)', marginBottom: 10 }}>
            Actividad reciente
          </h3>
          <ul style={{ listStyle: 'none', display: 'grid', gap: 10 }}>
            {activity.map((item) => (
              <li key={item} style={{ color: 'var(--color-mid)' }}>
                {item}
              </li>
            ))}
          </ul>
        </article>

        <article style={cardStyle}>
          <h3 style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-dark)', marginBottom: 10 }}>
            Alertas
          </h3>
          <div style={{ display: 'grid', gap: 8 }}>
            {alerts.map((item) => (
              <p key={item} style={{ color: 'var(--color-mid)' }}>
                {item}
              </p>
            ))}
          </div>
        </article>
      </div>
    </section>
  )
}

function formatNumber(value) {
  return new Intl.NumberFormat('es-CO').format(value)
}
