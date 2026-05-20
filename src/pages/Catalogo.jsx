import { useEffect, useMemo, useState } from 'react'
import { Edit3, Plus, RefreshCw, Save, Trash2, X } from 'lucide-react'
import { CATALOGO_DATA } from '../data/mockData'
import {
  createCatalogBook,
  deleteCatalogBook,
  ensureInventoryCategory,
  getCatalogBooks,
  getCatalogCategories,
  updateCatalogBook,
} from '../services/catalogApi'

const EMPTY_BOOK_FORM = {
  title: '',
  author: '',
  publisher: 'BookFlow',
  publication_year: new Date().getFullYear(),
  isbn: '',
  issn: '',
  category_id: '',
  description: '',
  cover_url: '',
  published_flag: true,
}

export default function Catalogo() {
  const [search, setSearch] = useState('')
  const [books, setBooks] = useState([])
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(EMPTY_BOOK_FORM)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const isEditing = Boolean(editingId)

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      loadCatalog(search)
    }, 250)

    return () => window.clearTimeout(timeoutId)
  }, [search])

  const filteredData = useMemo(() => {
    const query = normalizeText(search)
    if (!query) return books

    return books.filter((item) => {
      const text = normalizeText(
        `${item.titulo} ${item.autor} ${item.genero} ${item.editorial} ${item.isbn} ${item.issn}`,
      )
      const queryDigits = onlyDigits(search)
      return text.includes(query) || Boolean(queryDigits && onlyDigits(text).includes(queryDigits))
    })
  }, [books, search])

  async function loadCatalog(query = '') {
    setLoading(true)
    setError('')

    try {
      const [payload, categoryPayload] = await Promise.all([
        getCatalogBooks(query),
        getCatalogCategories(),
      ])
      const nextCategories = categoryPayload || []
      setCategories(nextCategories)
      setBooks(payload.map(mapCatalogBook))
      setForm((current) => ({
        ...current,
        category_id: current.category_id || nextCategories[0]?.id || '',
      }))
    } catch (currentError) {
      setError(`${currentError.message} Se muestran datos locales de referencia.`)
      setBooks(CATALOGO_DATA.map(mapCatalogBook))
      setCategories([])
    } finally {
      setLoading(false)
    }
  }

  function updateForm(field, value) {
    setForm((current) => ({
      ...current,
      [field]:
        field === 'publication_year'
          ? Number(value)
          : field === 'published_flag'
            ? Boolean(value)
            : value,
    }))
  }

  function startCreate() {
    setEditingId(null)
    setForm({
      ...EMPTY_BOOK_FORM,
      category_id: categories[0]?.id || '',
    })
    setShowForm(true)
    setError('')
    setMessage('')
  }

  function startEdit(book) {
    if (!book.backendId) {
      setError('Este registro local no se puede editar hasta conectar Catalog Service.')
      return
    }

    setEditingId(book.backendId)
    setShowForm(true)
    setForm({
      title: book.titulo,
      author: book.autor,
      publisher: book.editorial,
      publication_year: book.publication_year,
      isbn: book.isbn,
      issn: book.issn,
      category_id: book.category_id,
      description: book.description,
      cover_url: book.cover_url,
      published_flag: book.published_flag,
    })
    setError('')
    setMessage('')
  }

  function closeForm() {
    setEditingId(null)
    setShowForm(false)
    setForm({
      ...EMPTY_BOOK_FORM,
      category_id: categories[0]?.id || '',
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    try {
      const categoryId = form.category_id || (await ensureInventoryCategory()).id
      const payload = {
        ...form,
        category_id: categoryId,
        publication_year: toPublicationYear(form.publication_year),
      }

      validateBookPayload(payload)

      if (isEditing) {
        await updateCatalogBook(editingId, payload)
        setMessage('Libro actualizado correctamente.')
      } else {
        await createCatalogBook(payload)
        setMessage('Libro creado correctamente.')
      }

      closeForm()
      await loadCatalog(search)
    } catch (currentError) {
      setError(currentError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(book) {
    if (!book.backendId) {
      setError('Este registro local no se puede eliminar hasta conectar Catalog Service.')
      return
    }

    const confirmed = window.confirm(`Eliminar "${book.titulo}" del catalogo?`)
    if (!confirmed) return

    setSaving(true)
    setError('')
    setMessage('')

    try {
      await deleteCatalogBook(book.backendId)
      setMessage('Libro eliminado correctamente.')
      await loadCatalog(search)
    } catch (currentError) {
      setError(currentError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section>
      <div style={headerStyle}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-dark)', fontSize: 30 }}>
            Catalogo
          </h2>
          <p style={{ color: 'var(--color-mid)' }}>Gestion editorial de libros y clasificacion</p>
        </div>
        <div style={headerActionsStyle}>
          <button type="button" onClick={() => loadCatalog(search)} disabled={loading} style={ghostButtonStyle}>
            <RefreshCw size={15} />
            Actualizar
          </button>
          <button type="button" onClick={startCreate} style={primaryButtonStyle}>
            <Plus size={16} />
            Nuevo libro
          </button>
        </div>
      </div>

      <div style={{ marginBottom: 12 }}>
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar por titulo, autor, categoria, ISBN o ISSN..."
          style={inputStyle}
        />
      </div>

      {showForm ? (
        <form onSubmit={handleSubmit} style={formStyle}>
          <div style={formHeaderStyle}>
            <div>
              <h3 style={sectionTitleStyle}>{isEditing ? 'Editar libro' : 'Registrar libro'}</h3>
              <p style={{ color: 'var(--color-muted)', fontSize: 14 }}>
                Los cambios se guardan en Catalog Service.
              </p>
            </div>
            <button type="button" onClick={closeForm} style={ghostButtonStyle}>
              <X size={15} />
              Cancelar
            </button>
          </div>

          <div style={formGridStyle}>
            <Field label="Titulo">
              <input value={form.title} onChange={(event) => updateForm('title', event.target.value)} required style={inputStyle} />
            </Field>
            <Field label="Autor">
              <input value={form.author} onChange={(event) => updateForm('author', event.target.value)} required style={inputStyle} />
            </Field>
            <Field label="Editorial">
              <input value={form.publisher} onChange={(event) => updateForm('publisher', event.target.value)} required style={inputStyle} />
            </Field>
            <Field label="Anio">
              <input
                type="number"
                min="1000"
                max={new Date().getFullYear()}
                value={form.publication_year}
                onChange={(event) => updateForm('publication_year', event.target.value)}
                required
                style={inputStyle}
              />
            </Field>
            <Field label="ISBN">
              <input value={form.isbn} onChange={(event) => updateForm('isbn', event.target.value)} style={inputStyle} />
            </Field>
            <Field label="ISSN">
              <input value={form.issn} onChange={(event) => updateForm('issn', event.target.value)} style={inputStyle} />
            </Field>
            <Field label="Categoria">
              <select
                value={form.category_id}
                onChange={(event) => updateForm('category_id', event.target.value)}
                style={inputStyle}
              >
                <option value="">Categoria por defecto</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="URL portada">
              <input value={form.cover_url} onChange={(event) => updateForm('cover_url', event.target.value)} style={inputStyle} />
            </Field>
            <Field label="Descripcion">
              <textarea
                value={form.description}
                onChange={(event) => updateForm('description', event.target.value)}
                style={textareaStyle}
              />
            </Field>
            <label style={checkboxStyle}>
              <input
                type="checkbox"
                checked={form.published_flag}
                onChange={(event) => updateForm('published_flag', event.target.checked)}
              />
              Publicado
            </label>
          </div>

          <button type="submit" disabled={saving} style={primaryButtonStyle}>
            <Save size={16} />
            {saving ? 'Guardando...' : isEditing ? 'Actualizar libro' : 'Guardar libro'}
          </button>
        </form>
      ) : null}

      {error ? <p style={errorStyle}>{error}</p> : null}
      {message ? <p style={successStyle}>{message}</p> : null}

      <div style={tableWrapStyle}>
        <div style={tableStatusStyle}>
          {loading ? 'Cargando catalogo...' : `${filteredData.length} libros encontrados`}
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#E9E1D3' }}>
              <th style={th}>Titulo</th>
              <th style={th}>Autor</th>
              <th style={th}>ISBN / ISSN</th>
              <th style={th}>Categoria</th>
              <th style={th}>Stock</th>
              <th style={th}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.map((item) => (
              <tr key={item.id}>
                <td style={td}>
                  <strong style={{ color: 'var(--color-dark)' }}>{item.titulo}</strong>
                  <span style={subTextStyle}>{item.editorial} · {item.publication_year}</span>
                </td>
                <td style={td}>{item.autor}</td>
                <td style={td}>
                  <span style={subTextStyle}>{item.isbn || 'Sin ISBN'}</span>
                  <span style={subTextStyle}>{item.issn || 'Sin ISSN'}</span>
                </td>
                <td style={td}>{item.genero}</td>
                <td style={td}>{item.stock}</td>
                <td style={td}>
                  <div style={actionGroupStyle}>
                    <button type="button" onClick={() => startEdit(item)} style={iconButtonStyle} aria-label="Editar libro">
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      disabled={saving}
                      style={dangerIconButtonStyle}
                      aria-label="Eliminar libro"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && filteredData.length === 0 ? (
              <tr>
                <td style={td} colSpan={6}>
                  No se encontraron libros con ese criterio.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function mapCatalogBook(book, index) {
  const backendId = book.id || ''
  return {
    id: backendId || `${book.titulo || book.title || 'local'}-${index}`,
    backendId,
    titulo: book.title || book.titulo || 'Sin titulo',
    autor: book.author || book.autor || 'Autor no registrado',
    editorial: book.publisher || book.editorial || 'BookFlow',
    publication_year: book.publication_year || book.anio || new Date().getFullYear(),
    genero: book.category_name || book.genero || 'Sin categoria',
    category_id: book.category_id || '',
    stock: book.quantity_available_total ?? book.stock ?? 0,
    isbn: book.isbn || '',
    issn: book.issn || '',
    description: book.description || '',
    cover_url: book.cover_url || '',
    published_flag: Boolean(book.published_flag ?? true),
  }
}

function validateBookPayload(payload) {
  if (!payload.title.trim()) throw new Error('El titulo es obligatorio.')
  if (!payload.author.trim()) throw new Error('El autor es obligatorio.')
  if (!payload.publisher.trim()) throw new Error('La editorial es obligatoria.')
  if (!payload.isbn.trim() && !payload.issn.trim()) {
    throw new Error('Debes registrar al menos ISBN o ISSN.')
  }
}

function toPublicationYear(value) {
  const currentYear = new Date().getFullYear()
  const parsed = Number.parseInt(value, 10)
  if (!Number.isFinite(parsed) || parsed < 1000 || parsed > currentYear) {
    return currentYear
  }
  return parsed
}

function onlyDigits(value = '') {
  return String(value).replace(/\D/g, '')
}

function normalizeText(value = '') {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

function Field({ label, children }) {
  return (
    <label style={{ display: 'grid', gap: 5, color: 'var(--color-mid)', fontSize: 14 }}>
      {label}
      {children}
    </label>
  )
}

const headerStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: 16,
  alignItems: 'center',
  marginBottom: 14,
  flexWrap: 'wrap',
}

const headerActionsStyle = {
  display: 'flex',
  gap: 10,
  alignItems: 'center',
  flexWrap: 'wrap',
}

const formStyle = {
  background: '#F0EBE0',
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-md)',
  padding: 14,
  marginBottom: 14,
}

const formHeaderStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: 12,
  alignItems: 'center',
  marginBottom: 12,
  flexWrap: 'wrap',
}

const formGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
  gap: 10,
  marginBottom: 12,
}

const sectionTitleStyle = {
  color: 'var(--color-dark)',
  fontSize: 18,
  marginBottom: 2,
}

const inputStyle = {
  width: '100%',
  maxWidth: 520,
  height: 40,
  borderRadius: 'var(--radius-sm)',
  border: '1px solid var(--color-border)',
  padding: '0 12px',
  background: '#fff',
  color: 'var(--color-dark)',
}

const textareaStyle = {
  ...inputStyle,
  minHeight: 84,
  maxWidth: '100%',
  padding: '10px 12px',
  resize: 'vertical',
}

const checkboxStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  color: 'var(--color-mid)',
  minHeight: 40,
}

const primaryButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 7,
  minHeight: 40,
  background: 'var(--color-gold)',
  color: '#fff',
  border: 'none',
  borderRadius: 8,
  padding: '10px 14px',
  cursor: 'pointer',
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

const tableWrapStyle = {
  background: '#F0EBE0',
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-md)',
  overflowX: 'auto',
}

const tableStatusStyle = {
  padding: '10px 14px',
  color: 'var(--color-muted)',
  borderBottom: '1px solid var(--color-border)',
}

const th = {
  textAlign: 'left',
  padding: '12px 14px',
  color: 'var(--color-dark)',
  fontSize: 14,
  whiteSpace: 'nowrap',
}

const td = {
  borderTop: '1px solid var(--color-border)',
  padding: '12px 14px',
  color: 'var(--color-mid)',
  verticalAlign: 'middle',
}

const subTextStyle = {
  display: 'block',
  color: 'var(--color-muted)',
  fontSize: 14,
  marginTop: 2,
}

const actionGroupStyle = {
  display: 'flex',
  gap: 7,
}

const iconButtonStyle = {
  width: 34,
  height: 34,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: 7,
  border: '1px solid var(--color-border)',
  background: '#FAF7F2',
  color: 'var(--color-dark)',
  cursor: 'pointer',
}

const dangerIconButtonStyle = {
  ...iconButtonStyle,
  color: 'var(--color-danger)',
}

const errorStyle = {
  color: 'var(--color-danger)',
  background: '#F4DDD4',
  border: '1px solid #D6A08F',
  borderRadius: 8,
  padding: '10px 12px',
  marginBottom: 12,
}

const successStyle = {
  color: '#2d6a4f',
  background: '#E1EFE5',
  border: '1px solid #A9CBB2',
  borderRadius: 8,
  padding: '10px 12px',
  marginBottom: 12,
}
