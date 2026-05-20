import { useEffect, useMemo, useState } from 'react'
import { Edit3, Plus, RefreshCw, Save, Trash2, Upload, X } from 'lucide-react'
import {
  createInventoryItem,
  deleteInventoryItem,
  getInventoryItems,
  importInventoryFile,
  updateInventoryItem,
} from '../services/inventoryApi'

const EMPTY_FORM = {
  titulo: '',
  autor: '',
  sku: '',
  disponible: 0,
  minimo: 1,
  ubicacion: '',
}

const emptyMeta = {
  total: 0,
  stockTotal: 0,
  bajoStock: 0,
  sinStock: 0,
}

export default function Inventario() {
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(emptyMeta)
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const isEditing = Boolean(editingId)

  const statusText = useMemo(() => {
    if (loading) return 'Cargando inventario...'
    if (items.length === 1) return '1 item encontrado'
    return `${items.length} items encontrados`
  }, [items.length, loading])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      loadInventory(search)
    }, 250)

    return () => window.clearTimeout(timeoutId)
  }, [search])

  async function loadInventory(query = '') {
    setLoading(true)
    setError('')

    try {
      const payload = await getInventoryItems(query)
      setItems(payload.data || [])
      setMeta(payload.meta || emptyMeta)
    } catch (currentError) {
      setError(currentError.message)
      setItems([])
      setMeta(emptyMeta)
    } finally {
      setLoading(false)
    }
  }

  function updateForm(field, value) {
    setForm((current) => ({
      ...current,
      [field]: field === 'disponible' || field === 'minimo' ? Number(value) : value,
    }))
  }

  function startCreate() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setError('')
    setMessage('')
  }

  function startEdit(item) {
    setEditingId(item.id)
    setForm({
      titulo: item.titulo,
      autor: item.autor,
      sku: item.sku,
      disponible: item.disponible,
      minimo: item.minimo,
      ubicacion: item.ubicacion,
    })
    setError('')
    setMessage('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    try {
      if (editingId) {
        await updateInventoryItem(editingId, form)
        setMessage('Item de inventario actualizado.')
      } else {
        await createInventoryItem(form)
        setMessage('Item de inventario creado.')
      }

      setEditingId(null)
      setForm(EMPTY_FORM)
      await loadInventory(search)
    } catch (currentError) {
      setError(currentError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(itemId) {
    setSaving(true)
    setError('')
    setMessage('')

    try {
      await deleteInventoryItem(itemId)
      if (editingId === itemId) {
        setEditingId(null)
        setForm(EMPTY_FORM)
      }
      setMessage('Item de inventario eliminado.')
      await loadInventory(search)
    } catch (currentError) {
      setError(currentError.message)
    } finally {
      setSaving(false)
    }
  }

  async function adjustStock(item, amount) {
    const nextStock = Math.max(0, item.disponible + amount)
    setSaving(true)
    setError('')
    setMessage('')

    try {
      await updateInventoryItem(item.id, { ...item, disponible: nextStock })
      await loadInventory(search)
    } catch (currentError) {
      setError(currentError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleCsvImport(event) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    setImporting(true)
    setError('')
    setMessage('')

    try {
      const payload = await importInventoryFile(file)
      const inserted = payload.meta?.inserted || payload.data?.length || 0
      const invalid = payload.meta?.invalid || 0
      setMessage(`Archivo importado correctamente. Filas insertadas: ${inserted}. Invalidas: ${invalid}.`)
      await loadInventory(search)
    } catch (currentError) {
      setError(currentError.message)
    } finally {
      setImporting(false)
    }
  }

  return (
    <section>
      <div style={headerStyle}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-serif)', color: 'var(--color-dark)', fontSize: 30 }}>
            Inventario
          </h2>
          <p style={{ color: 'var(--color-mid)' }}>
            Control de existencias conectado al microservicio inventory.
          </p>
        </div>
        <div style={headerActionsStyle}>
          <label style={importing || saving ? disabledGhostButtonStyle : ghostButtonStyle}>
            <Upload size={16} />
            {importing ? 'Importando...' : 'Importar CSV/XLSX'}
            <input
              type="file"
              accept=".csv,.txt,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              disabled={importing || saving}
              onChange={handleCsvImport}
              style={{ display: 'none' }}
            />
          </label>
          <button type="button" onClick={startCreate} style={primaryButtonStyle}>
            <Plus size={16} />
            Nuevo item
          </button>
        </div>
      </div>

      <div style={metricsGridStyle}>
        <Metric label="Titulos" value={meta.total} />
        <Metric label="Unidades" value={meta.stockTotal} />
        <Metric label="Bajo stock" value={meta.bajoStock} tone="danger" />
        <Metric label="Sin stock" value={meta.sinStock} tone="danger" />
      </div>

      <form onSubmit={handleSubmit} style={formStyle}>
        <div style={formHeaderStyle}>
          <div>
            <h3 style={sectionTitleStyle}>{isEditing ? 'Editar item' : 'Registrar item'}</h3>
            <p style={{ color: 'var(--color-muted)', fontSize: 14 }}>
              Los cambios se guardan en smartcommerce-microservices.
            </p>
          </div>
          {isEditing ? (
            <button type="button" onClick={startCreate} style={ghostButtonStyle}>
              <X size={15} />
              Cancelar
            </button>
          ) : null}
        </div>

        <div style={formGridStyle}>
          <Field label="Titulo">
            <input value={form.titulo} onChange={(event) => updateForm('titulo', event.target.value)} required style={inputStyle} />
          </Field>
          <Field label="Autor">
            <input value={form.autor} onChange={(event) => updateForm('autor', event.target.value)} required style={inputStyle} />
          </Field>
          <Field label="SKU">
            <input value={form.sku} onChange={(event) => updateForm('sku', event.target.value)} required style={inputStyle} />
          </Field>
          <Field label="Ubicacion">
            <input
              value={form.ubicacion}
              onChange={(event) => updateForm('ubicacion', event.target.value)}
              required
              style={inputStyle}
            />
          </Field>
          <Field label="Disponible">
            <input
              type="number"
              min="0"
              value={form.disponible}
              onChange={(event) => updateForm('disponible', event.target.value)}
              required
              style={inputStyle}
            />
          </Field>
          <Field label="Minimo">
            <input
              type="number"
              min="0"
              value={form.minimo}
              onChange={(event) => updateForm('minimo', event.target.value)}
              required
              style={inputStyle}
            />
          </Field>
        </div>

        <button type="submit" disabled={saving} style={primaryButtonStyle}>
          <Save size={16} />
          {saving ? 'Guardando...' : isEditing ? 'Actualizar' : 'Guardar'}
        </button>
      </form>

      <div style={toolbarStyle}>
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar por titulo, autor, SKU o ubicacion..."
          style={{ ...inputStyle, maxWidth: 440 }}
        />
        <button type="button" onClick={() => loadInventory(search)} disabled={loading} style={ghostButtonStyle}>
          <RefreshCw size={15} />
          Actualizar
        </button>
      </div>

      {error ? <p style={errorStyle}>{error}</p> : null}
      {message ? <p style={successStyle}>{message}</p> : null}

      <div style={tableWrapStyle}>
        <div style={tableStatusStyle}>{statusText}</div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#E9E1D3' }}>
              <th style={th}>Libro</th>
              <th style={th}>SKU</th>
              <th style={th}>Ubicacion</th>
              <th style={th}>Stock</th>
              <th style={th}>Estado</th>
              <th style={th}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const lowStock = item.disponible < item.minimo
              const outOfStock = item.disponible === 0
              const stockLabel = outOfStock ? 'Sin stock' : lowStock ? 'Bajo stock' : 'Disponible'

              return (
                <tr key={item.id}>
                  <td style={td}>
                    <strong style={{ color: 'var(--color-dark)' }}>{item.titulo}</strong>
                    <span style={subTextStyle}>{item.autor}</span>
                  </td>
                  <td style={td}>{item.sku}</td>
                  <td style={td}>{item.ubicacion}</td>
                  <td style={td}>
                    <div style={stockControlStyle}>
                      <button type="button" onClick={() => adjustStock(item, -1)} disabled={saving} style={miniButtonStyle}>
                        -
                      </button>
                      <span style={{ color: lowStock ? 'var(--color-danger)' : '#2d6a4f', fontWeight: 700 }}>
                        {item.disponible} / min {item.minimo}
                      </span>
                      <button type="button" onClick={() => adjustStock(item, 1)} disabled={saving} style={miniButtonStyle}>
                        +
                      </button>
                    </div>
                  </td>
                  <td style={td}>
                    <span style={lowStock ? dangerBadgeStyle : okBadgeStyle}>{stockLabel}</span>
                  </td>
                  <td style={td}>
                    <div style={actionGroupStyle}>
                      <button type="button" onClick={() => startEdit(item)} style={iconButtonStyle} aria-label="Editar item">
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        disabled={saving}
                        style={dangerIconButtonStyle}
                        aria-label="Eliminar item"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
            {!loading && items.length === 0 ? (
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

function Metric({ label, value, tone = 'normal' }) {
  return (
    <article style={metricStyle}>
      <p style={{ color: 'var(--color-muted)', fontSize: 14 }}>{label}</p>
      <strong style={{ color: tone === 'danger' ? 'var(--color-danger)' : 'var(--color-dark)', fontSize: 24 }}>
        {value}
      </strong>
    </article>
  )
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

const metricsGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
  gap: 10,
  marginBottom: 14,
}

const metricStyle = {
  background: '#F0EBE0',
  border: '1px solid var(--color-border)',
  borderRadius: 8,
  padding: 14,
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
  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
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
  height: 40,
  borderRadius: 'var(--radius-sm)',
  border: '1px solid var(--color-border)',
  padding: '0 12px',
  background: '#fff',
  color: 'var(--color-dark)',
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

const disabledGhostButtonStyle = {
  ...ghostButtonStyle,
  cursor: 'not-allowed',
  opacity: 0.65,
}

const toolbarStyle = {
  display: 'flex',
  gap: 10,
  alignItems: 'center',
  marginBottom: 10,
  flexWrap: 'wrap',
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

const stockControlStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  minWidth: 145,
}

const miniButtonStyle = {
  width: 28,
  height: 28,
  borderRadius: 6,
  border: '1px solid var(--color-border)',
  background: '#FAF7F2',
  color: 'var(--color-dark)',
  cursor: 'pointer',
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

const okBadgeStyle = {
  display: 'inline-block',
  borderRadius: 999,
  padding: '4px 9px',
  background: '#E1EFE5',
  color: '#2d6a4f',
  fontWeight: 700,
  whiteSpace: 'nowrap',
}

const dangerBadgeStyle = {
  ...okBadgeStyle,
  background: '#F4DDD4',
  color: 'var(--color-danger)',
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
