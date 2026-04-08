import { useState } from 'react'

export default function AsistenteIA() {
  const [prompt, setPrompt] = useState('Como reduzco prestamos vencidos?')
  const [answer, setAnswer] = useState(
    'Puedes activar recordatorios 48h antes del vencimiento y ofrecer renovacion automatica para usuarios sin sanciones.',
  )

  return (
    <section>
      <h2 style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-dark)', fontSize: 30, marginBottom: 8 }}>
        Asistente IA
      </h2>
      <p style={{ color: 'var(--color-mid)', marginBottom: 16 }}>
        Recomendaciones operativas para decisiones administrativas.
      </p>

      <div
        style={{
          background: '#F0EBE0',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          padding: 16,
          display: 'grid',
          gap: 12,
        }}
      >
        <label>
          <span style={{ display: 'block', marginBottom: 6, color: 'var(--color-mid)' }}>Pregunta</span>
          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            rows={5}
            style={{
              width: '100%',
              border: '1px solid var(--color-border)',
              borderRadius: 8,
              padding: 10,
              resize: 'vertical',
              background: '#FAF7F2',
            }}
          />
        </label>

        <div style={{ background: '#FAF7F2', border: '1px solid var(--color-border)', borderRadius: 8, padding: 12 }}>
          <p style={{ color: 'var(--color-dark)', marginBottom: 5, fontFamily: 'var(--font-serif)' }}>Respuesta sugerida</p>
          <p style={{ color: 'var(--color-mid)' }}>{answer}</p>
        </div>

        <div>
          <button
            onClick={() =>
              setAnswer(
                'Sugerencia: define politicas por nivel de riesgo, segmenta usuarios y automatiza alertas semanales de inventario y vencimientos.',
              )
            }
            style={{
              border: 'none',
              borderRadius: 8,
              padding: '10px 14px',
              cursor: 'pointer',
              background: 'var(--color-gold)',
              color: '#fff',
            }}
          >
            Consultar IA
          </button>
        </div>
      </div>
    </section>
  )
}
