import { createServer } from 'node:http'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readJsonArray, writeJsonArrayAtomic } from '../shared/jsonStore.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const dataFile = join(__dirname, 'data', 'inventory.json')
const port = Number(process.env.INVENTORY_PORT || 4001)

const jsonHeaders = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

const server = createServer(async (req, res) => {
  try {
    if (req.method === 'OPTIONS') {
      send(res, 204)
      return
    }

    const url = new URL(req.url, `http://${req.headers.host}`)
    const pathname = normalizePathname(url.pathname)

    if (pathname === '/health' && req.method === 'GET') {
      sendJson(res, 200, { service: 'inventory', status: 'ok' })
      return
    }

    if (pathname === '/api/inventory' && req.method === 'GET') {
      const items = await readInventory()
      const query = (url.searchParams.get('q') || '').trim().toLowerCase()
      const filteredItems = query
        ? items.filter((item) => {
            const text = `${item.titulo} ${item.autor} ${item.sku} ${item.ubicacion}`.toLowerCase()
            return text.includes(query)
          })
        : items

      sendJson(res, 200, {
        data: filteredItems,
        meta: getInventoryMeta(filteredItems),
      })
      return
    }

    if (pathname === '/api/inventory' && req.method === 'POST') {
      const payload = await readJsonBody(req)
      const item = normalizeInventoryItem(payload)
      const items = await readInventory()

      if (items.some((current) => current.sku.toLowerCase() === item.sku.toLowerCase())) {
        sendJson(res, 409, { error: 'Ya existe un item con ese SKU.' })
        return
      }

      const createdItem = { id: createId(), ...item }
      const nextItems = [createdItem, ...items]
      await writeInventory(nextItems)
      sendJson(res, 201, { data: createdItem })
      return
    }

    if (pathname === '/api/inventory/import-csv' && req.method === 'POST') {
      const csvText = await readTextBody(req)
      const items = await readInventory()
      const importedItems = importInventoryCsv(csvText, items)
      const nextItems = [...importedItems, ...items]

      await writeInventory(nextItems)
      sendJson(res, 201, {
        data: importedItems,
        meta: {
          inserted: importedItems.length,
          ...getInventoryMeta(nextItems),
        },
      })
      return
    }

    const itemMatch = pathname.match(/^\/api\/inventory\/([^/]+)$/)

    if (itemMatch && (req.method === 'PUT' || req.method === 'PATCH')) {
      const itemId = decodeURIComponent(itemMatch[1])
      const payload = await readJsonBody(req)
      const items = await readInventory()
      const index = items.findIndex((item) => item.id === itemId)

      if (index === -1) {
        sendJson(res, 404, { error: 'Item de inventario no encontrado.' })
        return
      }

      const normalized = normalizeInventoryItem({ ...items[index], ...payload })
      const updatedItem = { ...items[index], ...normalized }
      const duplicateSku = items.some(
        (item) => item.id !== itemId && item.sku.toLowerCase() === updatedItem.sku.toLowerCase(),
      )

      if (duplicateSku) {
        sendJson(res, 409, { error: 'Ya existe otro item con ese SKU.' })
        return
      }

      const nextItems = items.toSpliced(index, 1, updatedItem)
      await writeInventory(nextItems)
      sendJson(res, 200, { data: updatedItem })
      return
    }

    if (itemMatch && req.method === 'DELETE') {
      const itemId = decodeURIComponent(itemMatch[1])
      const items = await readInventory()
      const nextItems = items.filter((item) => item.id !== itemId)

      if (nextItems.length === items.length) {
        sendJson(res, 404, { error: 'Item de inventario no encontrado.' })
        return
      }

      await writeInventory(nextItems)
      sendJson(res, 200, { data: { id: itemId } })
      return
    }

    sendJson(res, 404, { error: 'Ruta no encontrada.' })
  } catch (error) {
    const status = error.statusCode || 500
    sendJson(res, status, { error: error.message || 'Error interno del microservicio.' })
  }
})

server.listen(port, () => {
  console.log(`Inventory microservice running on http://localhost:${port}`)
})

function normalizePathname(pathname) {
  const normalized = pathname.replace(/\/+/g, '/').replace(/\/$/, '')
  return normalized || '/'
}

async function readInventory() {
  return readJsonArray(dataFile)
}

async function writeInventory(items) {
  await writeJsonArrayAtomic(dataFile, items)
}

function getInventoryMeta(items) {
  return {
    total: items.length,
    stockTotal: items.reduce((sum, item) => sum + item.disponible, 0),
    bajoStock: items.filter((item) => item.disponible < item.minimo).length,
    sinStock: items.filter((item) => item.disponible === 0).length,
  }
}

async function readJsonBody(req) {
  const body = await readTextBody(req)
  if (!body) return {}

  try {
    return JSON.parse(body)
  } catch {
    const error = new Error('El cuerpo de la solicitud debe ser JSON valido.')
    error.statusCode = 400
    throw error
  }
}

async function readTextBody(req) {
  const chunks = []

  for await (const chunk of req) {
    chunks.push(chunk)
  }

  return Buffer.concat(chunks).toString('utf8')
}

function importInventoryCsv(csvText, currentItems) {
  const rows = parseCsv(csvText)

  if (rows.length < 2) {
    throwValidationError('El CSV debe incluir encabezados y al menos una fila de datos.')
  }

  const headers = rows[0].map((header) => header.trim().toLowerCase())
  const requiredHeaders = ['titulo', 'autor', 'sku', 'disponible', 'minimo', 'ubicacion']
  const missingHeaders = requiredHeaders.filter((header) => !headers.includes(header))

  if (missingHeaders.length > 0) {
    throwValidationError(`El CSV no incluye los encabezados requeridos: ${missingHeaders.join(', ')}.`)
  }

  const currentSkus = new Set(currentItems.map((item) => item.sku.toLowerCase()))
  const importedSkus = new Set()
  const importedItems = []

  for (let index = 1; index < rows.length; index++) {
    const row = rows[index]
    const lineNumber = index + 1

    if (row.every((value) => !value.trim())) {
      continue
    }

    const payload = Object.fromEntries(
      requiredHeaders.map((header) => [header, row[headers.indexOf(header)] ?? '']),
    )

    let normalized

    try {
      normalized = normalizeInventoryItem(payload)
    } catch (error) {
      throwValidationError(`Linea ${lineNumber}: ${error.message}`)
    }

    const skuKey = normalized.sku.toLowerCase()

    if (currentSkus.has(skuKey)) {
      throwValidationError(`Linea ${lineNumber}: el SKU ${normalized.sku} ya existe en el inventario.`)
    }

    if (importedSkus.has(skuKey)) {
      throwValidationError(`Linea ${lineNumber}: el SKU ${normalized.sku} esta duplicado en el CSV.`)
    }

    importedSkus.add(skuKey)
    importedItems.push({ id: createId(), ...normalized })
  }

  if (importedItems.length === 0) {
    throwValidationError('El CSV no contiene filas validas para importar.')
  }

  return importedItems
}

function parseCsv(csvText) {
  const cleanText = csvText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim()

  if (!cleanText) {
    throwValidationError('El archivo CSV esta vacio.')
  }

  const separator = detectSeparator(cleanText)
  const rows = []
  let row = []
  let value = ''
  let insideQuotes = false

  for (let index = 0; index < cleanText.length; index++) {
    const char = cleanText[index]
    const nextChar = cleanText[index + 1]

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        value += '"'
        index++
      } else {
        insideQuotes = !insideQuotes
      }
      continue
    }

    if (char === separator && !insideQuotes) {
      row.push(value.trim())
      value = ''
      continue
    }

    if (char === '\n' && !insideQuotes) {
      row.push(value.trim())
      rows.push(row)
      row = []
      value = ''
      continue
    }

    value += char
  }

  if (insideQuotes) {
    throwValidationError('El CSV tiene comillas sin cerrar.')
  }

  row.push(value.trim())
  rows.push(row)

  return rows
}

function detectSeparator(csvText) {
  const headerLine = csvText.split('\n', 1)[0]
  const commaCount = (headerLine.match(/,/g) || []).length
  const semicolonCount = (headerLine.match(/;/g) || []).length

  return semicolonCount > commaCount ? ';' : ','
}

function throwValidationError(message) {
  const error = new Error(message)
  error.statusCode = 400
  throw error
}

function normalizeInventoryItem(payload) {
  const titulo = readText(payload.titulo, 'titulo')
  const autor = readText(payload.autor, 'autor')
  const sku = readText(payload.sku, 'sku').toUpperCase()
  const ubicacion = readText(payload.ubicacion, 'ubicacion')
  const disponible = readStockNumber(payload.disponible, 'disponible')
  const minimo = readStockNumber(payload.minimo, 'minimo')

  return {
    titulo,
    autor,
    sku,
    disponible,
    minimo,
    ubicacion,
  }
}

function readText(value, fieldName) {
  if (typeof value !== 'string' || !value.trim()) {
    const error = new Error(`El campo ${fieldName} es obligatorio.`)
    error.statusCode = 400
    throw error
  }

  return value.trim()
}

function readStockNumber(value, fieldName) {
  const numberValue = Number(value)

  if (!Number.isInteger(numberValue) || numberValue < 0) {
    const error = new Error(`El campo ${fieldName} debe ser un entero mayor o igual a 0.`)
    error.statusCode = 400
    throw error
  }

  return numberValue
}

function createId() {
  return `inv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function sendJson(res, statusCode, payload) {
  send(res, statusCode, JSON.stringify(payload))
}

function send(res, statusCode, body = '') {
  res.writeHead(statusCode, jsonHeaders)
  res.end(body)
}
