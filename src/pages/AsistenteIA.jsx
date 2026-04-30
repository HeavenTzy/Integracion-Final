import { useState } from 'react'
import { Bot, ExternalLink, Search, Sparkles } from 'lucide-react'
import { enrichBook } from '../services/enrichmentApi'

const EMPTY_FORM = {
  title: 'Clean Code',
  author: 'Robert C. Martin',
  isbn: '',
}

export default function AsistenteIA() {
  const [prompt, setPrompt] = useState('Como reduzco prestamos vencidos?')
  const [answer, setAnswer] = useState(
    'Puedes activar recordatorios 48h antes del vencimiento y ofrecer renovacion automatica para usuarios sin sanciones.',
  )
  const [form, setForm] = useState(EMPTY_FORM)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleEnrichment(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setResult(null)

    try {
      const payload = await enrichBook(form)
      setResult(payload)
    } catch (currentError) {
      setError(currentError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section>
      <h2 style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-dark)', fontSize: 30, marginBottom: 8 }}>
        Asistente IA
      </h2>
      <p style={{ color: 'var(--color-mid)', marginBottom: 16 }}>
        Enriquecimiento editorial con referencias externas y apoyo operativo.
      </p>

      <div style={gridStyle}>
        <article style={panelStyle}>
          <div style={panelHeaderStyle}>
            <Bot size={20} />
            <div>
              <h3 style={titleStyle}>Consulta operativa</h3>
              <p style={mutedStyle}>Recomendaciones administrativas simuladas.</p>
            </div>
          </div>

          <label>
            <span style={labelStyle}>Pregunta</span>
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              rows={5}
              style={textareaStyle}
            />
          </label>

          <div style={answerStyle}>
            <p style={{ color: 'var(--color-dark)', marginBottom: 5, fontFamily: 'var(--font-serif)' }}>
              Respuesta sugerida
            </p>
            <p style={{ color: 'var(--color-mid)' }}>{answer}</p>
          </div>

          <button
            type="button"
            onClick={() =>
              setAnswer(
                'Sugerencia: define politicas por nivel de riesgo, segmenta usuarios y automatiza alertas semanales de inventario y vencimientos.',
              )
            }
            style={primaryButtonStyle}
          >
            <Sparkles size={16} />
            Consultar IA
          </button>
        </article>

        <article style={panelStyle}>
          <div style={panelHeaderStyle}>
            <Search size={20} />
            <div>
              <h3 style={titleStyle}>Enriquecer libro</h3>
              <p style={mutedStyle}>Consulta Google Books, OpenLibrary y Crossref.</p>
            </div>
          </div>

          <form onSubmit={handleEnrichment} style={{ display: 'grid', gap: 10 }}>
            <Field label="Titulo">
              <input
                value={form.title}
                onChange={(event) => updateForm('title', event.target.value)}
                placeholder="Ej: Clean Code"
                style={inputStyle}
              />
            </Field>
            <Field label="Autor">
              <input
                value={form.author}
                onChange={(event) => updateForm('author', event.target.value)}
                placeholder="Ej: Robert C. Martin"
                style={inputStyle}
              />
            </Field>
            <Field label="ISBN">
              <input
                value={form.isbn}
                onChange={(event) => updateForm('isbn', event.target.value)}
                placeholder="Opcional"
                style={inputStyle}
              />
            </Field>

            <button type="submit" disabled={loading} style={primaryButtonStyle}>
              <Search size={16} />
              {loading ? 'Consultando...' : 'Consultar referencias'}
            </button>
          </form>
        </article>
      </div>

      {error ? <p style={errorStyle}>{error}</p> : null}

      {result ? (
        <section style={resultsStyle}>
          <div style={panelHeaderStyle}>
            <Sparkles size={20} />
            <div>
              <h3 style={titleStyle}>Sugerencias encontradas</h3>
              <p style={mutedStyle}>
                {result.suggestions.length} resultados normalizados desde {countHealthySources(result.sources)} fuentes
                {result.cacheHit ? ' usando cache local.' : '.'}
              </p>
            </div>
          </div>

          <div style={sourceGridStyle}>
            {result.sources.map((source) => (
              <article key={source.source} style={sourceStyle}>
                <strong style={{ color: 'var(--color-dark)' }}>{source.source}</strong>
                <span style={source.status === 'ok' ? okTextStyle : dangerTextStyle}>
                  {source.status === 'ok' ? `${source.items.length} resultados` : source.error}
                </span>
              </article>
            ))}
          </div>

          <div style={cardsGridStyle}>
            {result.suggestions.map((item, index) => (
              <article key={`${item.source}-${item.isbn || item.titulo}-${index}`} style={bookCardStyle}>
                {item.portadaUrl ? <img src={item.portadaUrl} alt="" style={coverStyle} /> : null}
                <div>
                  <div style={bookHeaderStyle}>
                    <span style={badgeStyle}>{item.source}</span>
                    {item.externalUrl ? (
                      <a href={item.externalUrl} target="_blank" rel="noreferrer" style={linkStyle} aria-label="Abrir referencia">
                        <ExternalLink size={15} />
                      </a>
                    ) : null}
                  </div>
                  <h4 style={bookTitleStyle}>{item.titulo}</h4>
                  {item.autor ? <p style={mutedStyle}>{item.autor}</p> : null}
                  {item.editorial ? <p style={detailStyle}>Editorial: {item.editorial}</p> : null}
                  {item.fechaPublicacion ? <p style={detailStyle}>Fecha: {item.fechaPublicacion}</p> : null}
                  {item.isbn ? <p style={detailStyle}>ISBN: {item.isbn}</p> : null}
                  {item.paginas ? <p style={detailStyle}>Paginas: {item.paginas}</p> : null}
                  {item.categorias ? <p style={detailStyle}>Categorias: {item.categorias.slice(0, 4).join(', ')}</p> : null}
                  {item.descripcion ? <p style={descriptionStyle}>{item.descripcion}</p> : null}
                </div>
              </article>
            ))}
          </div>

          {result.suggestions.length === 0 ? (
            <p style={{ color: 'var(--color-muted)' }}>No se encontraron referencias para esos criterios.</p>
          ) : null}
        </section>
      ) : null}
    </section>
  )
}

function Field({ label, children }) {
  return (
    <label style={{ display: 'grid', gap: 5, color: 'var(--color-mid)' }}>
      {label}
      {children}
    </label>
  )
}

function countHealthySources(sources) {
  return sources.filter((source) => source.status === 'ok').length
}

const gridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
  gap: 14,
  marginBottom: 14,
}

const panelStyle = {
  background: '#F0EBE0',
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-md)',
  padding: 16,
  display: 'grid',
  gap: 12,
}

const panelHeaderStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
}

const titleStyle = {
  color: 'var(--color-dark)',
  fontSize: 18,
}

const mutedStyle = {
  color: 'var(--color-muted)',
  fontSize: 14,
}

const labelStyle = {
  display: 'block',
  marginBottom: 6,
  color: 'var(--color-mid)',
}

const inputStyle = {
  width: '100%',
  height: 40,
  border: '1px solid var(--color-border)',
  borderRadius: 8,
  padding: '0 10px',
  background: '#FAF7F2',
  color: 'var(--color-dark)',
}

const textareaStyle = {
  width: '100%',
  border: '1px solid var(--color-border)',
  borderRadius: 8,
  padding: 10,
  resize: 'vertical',
  background: '#FAF7F2',
  color: 'var(--color-dark)',
}

const answerStyle = {
  background: '#FAF7F2',
  border: '1px solid var(--color-border)',
  borderRadius: 8,
  padding: 12,
}

const primaryButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 7,
  border: 'none',
  borderRadius: 8,
  padding: '10px 14px',
  cursor: 'pointer',
  background: 'var(--color-gold)',
  color: '#fff',
  width: 'fit-content',
}

const errorStyle = {
  color: 'var(--color-danger)',
  background: '#F4DDD4',
  border: '1px solid #D6A08F',
  borderRadius: 8,
  padding: '10px 12px',
  marginBottom: 14,
}

const resultsStyle = {
  background: '#F0EBE0',
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-md)',
  padding: 16,
  display: 'grid',
  gap: 14,
}

const sourceGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
  gap: 10,
}

const sourceStyle = {
  background: '#FAF7F2',
  border: '1px solid var(--color-border)',
  borderRadius: 8,
  padding: 10,
  display: 'grid',
  gap: 4,
}

const okTextStyle = {
  color: '#2d6a4f',
  fontSize: 14,
  fontWeight: 700,
}

const dangerTextStyle = {
  color: 'var(--color-danger)',
  fontSize: 14,
  fontWeight: 700,
}

const cardsGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
  gap: 12,
}

const bookCardStyle = {
  display: 'grid',
  gridTemplateColumns: '72px 1fr',
  gap: 12,
  background: '#FAF7F2',
  border: '1px solid var(--color-border)',
  borderRadius: 8,
  padding: 12,
}

const coverStyle = {
  width: 72,
  height: 108,
  objectFit: 'cover',
  borderRadius: 6,
  border: '1px solid var(--color-border)',
}

const bookHeaderStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: 8,
  alignItems: 'center',
  marginBottom: 6,
}

const badgeStyle = {
  display: 'inline-block',
  borderRadius: 999,
  padding: '3px 8px',
  background: 'var(--color-gold-light)',
  color: 'var(--color-dark)',
  fontSize: 13,
  fontWeight: 700,
}

const linkStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  color: 'var(--color-gold)',
}

const bookTitleStyle = {
  color: 'var(--color-dark)',
  fontSize: 18,
  marginBottom: 3,
}

const detailStyle = {
  color: 'var(--color-mid)',
  fontSize: 14,
  marginTop: 4,
}

const descriptionStyle = {
  color: 'var(--color-mid)',
  fontSize: 14,
  marginTop: 8,
  display: '-webkit-box',
  WebkitLineClamp: 4,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
}
