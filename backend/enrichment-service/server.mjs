import { createServer } from 'node:http'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  fetchExternalEnrichmentSources,
  mergeSuggestions,
  normalizeBookQuery,
} from '../shared/bookExternalAdapters.mjs'
import { readJsonArray, writeJsonArrayAtomic } from '../shared/jsonStore.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const dataFile = join(__dirname, 'data', 'enrichment.json')
const port = Number(process.env.ENRICHMENT_PORT || 4002)
const cacheTtlMs = Number(process.env.ENRICHMENT_CACHE_TTL_MS || 24 * 60 * 60 * 1000)

const jsonHeaders = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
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
      sendJson(res, 200, { service: 'ai-enrichment', status: 'ok' })
      return
    }

    if (pathname === '/api/enrichment/history' && req.method === 'GET') {
      const history = await readEnrichmentHistory()
      sendJson(res, 200, { data: history.slice(0, 20) })
      return
    }

    if (pathname === '/api/enrichment' && (req.method === 'GET' || req.method === 'POST')) {
      const input = req.method === 'GET' ? readQueryInput(url) : await readJsonBody(req)
      const normalizedInput = normalizeInput(input)
      const history = await readEnrichmentHistory()
      const cachedRecord = findCachedRecord(history, normalizedInput)

      if (cachedRecord) {
        sendJson(res, 200, {
          ...cachedRecord,
          cacheHit: true,
          cachedAt: cachedRecord.createdAt,
        })
        return
      }

      const sources = await fetchExternalEnrichmentSources(normalizedInput)
      const suggestions = mergeSuggestions(sources)
      const response = {
        id: createId(),
        query: normalizedInput,
        createdAt: new Date().toISOString(),
        cacheHit: false,
        sources,
        suggestions,
      }

      await saveEnrichmentRecord(response, history)
      sendJson(res, 200, response)
      return
    }

    sendJson(res, 404, { error: 'Ruta no encontrada.' })
  } catch (error) {
    const status = error.statusCode || 500
    sendJson(res, status, { error: error.message || 'Error interno del microservicio.' })
  }
})

server.listen(port, () => {
  console.log(`AI enrichment microservice running on http://localhost:${port}`)
})

function readQueryInput(url) {
  return {
    title: url.searchParams.get('title') || '',
    author: url.searchParams.get('author') || '',
    isbn: url.searchParams.get('isbn') || '',
  }
}

function normalizeInput(input) {
  try {
    return normalizeBookQuery(input)
  } catch (error) {
    error.message = error.message.replace('fuentes externas', 'referencias')
    throw error
  }
}

async function readEnrichmentHistory() {
  return readJsonArray(dataFile)
}

async function saveEnrichmentRecord(record, currentHistory = null) {
  const history = currentHistory || (await readEnrichmentHistory())
  const nextHistory = [record, ...history].slice(0, 50)
  await writeJsonArrayAtomic(dataFile, nextHistory)
}

function findCachedRecord(history, query) {
  const queryKey = createQueryKey(query)
  const now = Date.now()

  return history.find((record) => {
    if (createQueryKey(record.query || {}) !== queryKey) return false
    const createdAt = new Date(record.createdAt).getTime()
    return Number.isFinite(createdAt) && now - createdAt <= cacheTtlMs
  })
}

function createQueryKey(query) {
  return [query.title || '', query.author || '', query.isbn || ''].map((value) => value.toLowerCase().trim()).join('|')
}

async function readJsonBody(req) {
  const chunks = []

  for await (const chunk of req) {
    chunks.push(chunk)
  }

  const body = Buffer.concat(chunks).toString('utf8')
  if (!body) return {}

  try {
    return JSON.parse(body)
  } catch {
    throwValidationError('El cuerpo de la solicitud debe ser JSON valido.')
  }
}

function normalizePathname(pathname) {
  const normalized = pathname.replace(/\/+/g, '/').replace(/\/$/, '')
  return normalized || '/'
}

function throwValidationError(message) {
  const error = new Error(message)
  error.statusCode = 400
  throw error
}

function createId() {
  return `enr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function sendJson(res, statusCode, payload) {
  send(res, statusCode, JSON.stringify(payload))
}

function send(res, statusCode, body = '') {
  res.writeHead(statusCode, jsonHeaders)
  res.end(body)
}
