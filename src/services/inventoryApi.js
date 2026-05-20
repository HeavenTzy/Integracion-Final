import { ensureBookForInventory, getCatalogBooks } from './catalogApi'
import { API_URLS, requestForm, requestJson } from './smartcommerceApi'

const INVENTORY_COLUMNS = [
  'external_code',
  'book_reference',
  'quantity_available',
  'quantity_reserved',
  'condition',
  'defects',
  'observations',
]

export async function getInventoryItems(query = '') {
  const url = new URL(`${API_URLS.inventory}/items`)
  url.searchParams.set('limit', '500')

  const [items, books] = await Promise.all([
    requestJson(url),
    getCatalogBooks().catch(() => []),
  ])
  const bookById = new Map(books.map((book) => [book.id, book]))
  const mappedItems = items.map((item) => mapInventoryItem(item, bookById))
  const cleanQuery = normalizeText(query)
  const cleanDigits = onlyDigits(query)
  const filteredItems = cleanQuery
    ? mappedItems.filter((item) => {
        const text = normalizeText(
          `${item.titulo} ${item.autor} ${item.sku} ${item.ubicacion} ${item.condition} ${item.book_reference} ${item.isbn} ${item.issn}`,
        )
        return text.includes(cleanQuery) || Boolean(cleanDigits && onlyDigits(text).includes(cleanDigits))
      })
    : mappedItems

  return {
    data: filteredItems,
    meta: buildInventoryMeta(filteredItems),
  }
}

export async function createInventoryItem(item) {
  const book = await ensureBookForInventory(item)

  return importInventoryRows([
    {
      external_code: item.sku,
      book_reference: book.id,
      quantity_available: toNonNegativeInteger(item.disponible),
      quantity_reserved: 0,
      condition: 'new',
      defects: '',
      observations: encodeInventoryMetadata(item),
    },
  ])
}

export async function updateInventoryItem(itemId, item) {
  const current = await findInventoryItem(itemId)
  const book = await ensureBookForInventory(item)

  return importInventoryRows([
    {
      external_code: item.sku || current.external_code,
      book_reference: book.id || current.book_reference,
      quantity_available: toNonNegativeInteger(item.disponible),
      quantity_reserved: Math.min(
        toNonNegativeInteger(current.quantity_reserved || 0),
        toNonNegativeInteger(item.disponible),
      ),
      condition: current.condition || 'new',
      defects: current.defects || '',
      observations: encodeInventoryMetadata(item),
    },
  ])
}

export async function deleteInventoryItem(itemId) {
  return requestJson(`${API_URLS.inventory}/items/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
  })
}

export async function importInventoryCsv(csvText, fileName = `bookflow-import-${Date.now()}.csv`) {
  if (!csvText.trim()) {
    throw new Error('El CSV no tiene filas para importar.')
  }

  const formData = new FormData()
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' })
  formData.append('file', blob, fileName)
  formData.append('file_name', fileName)

  const payload = await requestForm(`${API_URLS.inventory}/imports`, formData)

  return {
    ...payload,
    meta: {
      inserted: payload.batch?.valid_rows ?? 0,
      invalid: payload.batch?.invalid_rows ?? 0,
    },
  }
}

export async function importInventoryFile(file) {
  if (!file) {
    throw new Error('Selecciona un archivo para importar.')
  }

  const formData = new FormData()
  formData.append('file', file, file.name)
  formData.append('file_name', file.name)

  const payload = await requestForm(`${API_URLS.inventory}/imports`, formData)

  return {
    ...payload,
    meta: {
      inserted: payload.batch?.valid_rows ?? 0,
      invalid: payload.batch?.invalid_rows ?? 0,
    },
  }
}

async function findInventoryItem(itemId) {
  const url = new URL(`${API_URLS.inventory}/items`)
  url.searchParams.set('limit', '500')
  const items = await requestJson(url)
  const current = items.find((item) => item.id === itemId || item.external_code === itemId)

  if (!current) {
    throw new Error('El item de inventario solicitado no existe.')
  }

  return current
}

async function importInventoryRows(rows, fileName = `bookflow-item-${Date.now()}.csv`) {
  const csv = stringifyCsv(INVENTORY_COLUMNS, rows)
  const formData = new FormData()
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })

  formData.append('file', blob, fileName)
  formData.append('file_name', fileName)

  return requestForm(`${API_URLS.inventory}/imports`, formData)
}

function mapInventoryItem(item, bookById) {
  const book = bookById.get(item.book_reference)
  const metadata = parseInventoryMetadata(item.observations)
  const minimum = toNonNegativeInteger(metadata.minimo ?? 1)

  return {
    id: item.external_code || item.id,
    backendId: item.id,
    book_reference: item.book_reference,
    titulo: book?.title || metadata.titulo || item.book_reference,
    autor: book?.author || metadata.autor || 'Autor no registrado',
    sku: item.external_code,
    disponible: toNonNegativeInteger(item.quantity_available),
    minimo: minimum,
    ubicacion: metadata.ubicacion || item.observations || 'Sin ubicacion',
    condition: item.condition,
    isbn: metadata.isbn || book?.isbn || '',
    issn: metadata.issn || book?.issn || '',
    import_batch_id: item.import_batch_id,
  }
}

function buildInventoryMeta(items) {
  return items.reduce(
    (meta, item) => ({
      total: meta.total + 1,
      stockTotal: meta.stockTotal + item.disponible,
      bajoStock: meta.bajoStock + (item.disponible < item.minimo ? 1 : 0),
      sinStock: meta.sinStock + (item.disponible === 0 ? 1 : 0),
    }),
    { total: 0, stockTotal: 0, bajoStock: 0, sinStock: 0 },
  )
}

function encodeInventoryMetadata(item) {
  const metadata = {
    minimo: toNonNegativeInteger(item.minimo ?? 1),
    ubicacion: item.ubicacion?.trim() || 'Sin ubicacion',
    titulo: item.titulo?.trim() || item.title?.trim() || '',
    autor: item.autor?.trim() || item.author?.trim() || '',
  }

  return Object.entries(metadata)
    .map(([key, value]) => `${key}=${String(value).replaceAll(';', ',')}`)
    .join('; ')
}

function parseInventoryMetadata(value = '') {
  return String(value)
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce((metadata, part) => {
      const separatorIndex = part.indexOf('=')
      if (separatorIndex === -1) return metadata
      const key = part.slice(0, separatorIndex).trim()
      const itemValue = part.slice(separatorIndex + 1).trim()
      return { ...metadata, [key]: itemValue }
    }, {})
}

function stringifyCsv(columns, rows) {
  const header = columns.join(',')
  const body = rows.map((row) => columns.map((column) => escapeCsv(row[column])).join(','))
  return [header, ...body].join('\n')
}

function escapeCsv(value) {
  const text = String(value ?? '')
  if (/[",\n]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`
  }
  return text
}

function toNonNegativeInteger(value) {
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}

function normalizeText(value = '') {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

function onlyDigits(value = '') {
  return String(value).replace(/\D/g, '')
}
