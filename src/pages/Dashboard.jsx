import {
  DASHBOARD_ALERTS,
  DASHBOARD_ACTIVITY,
  DASHBOARD_METRICS,
} from '../data/mockData'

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
        {DASHBOARD_METRICS.map((metric) => (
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
            {DASHBOARD_ACTIVITY.map((item) => (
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
            {DASHBOARD_ALERTS.map((item) => (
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
