import { createServer } from 'node:http'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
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

      const sources = await fetchEnrichmentSources(normalizedInput)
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
  const title = readOptionalText(input.title)
  const author = readOptionalText(input.author)
  const isbn = readOptionalText(input.isbn).replace(/[-\s]/g, '')

  if (!title && !author && !isbn) {
    throwValidationError('Debes enviar titulo, autor o ISBN para consultar referencias.')
  }

  return { title, author, isbn }
}

async function fetchEnrichmentSources(input) {
  const results = await Promise.allSettled([
    fetchGoogleBooks(input),
    fetchOpenLibrary(input),
    fetchCrossref(input),
  ])

  return results.map((result, index) => {
    const source = ['Google Books', 'OpenLibrary', 'Crossref'][index]

    if (result.status === 'fulfilled') {
      return { source, status: 'ok', items: result.value }
    }

    return {
      source,
      status: 'error',
      error: result.reason?.message || 'No se pudo consultar la fuente externa.',
      items: [],
    }
  })
}

async function fetchGoogleBooks(input) {
  const query = input.isbn
    ? `isbn:${input.isbn}`
    : [input.title ? `intitle:${input.title}` : '', input.author ? `inauthor:${input.author}` : '']
        .filter(Boolean)
        .join(' ')

  const url = new URL('https://www.googleapis.com/books/v1/volumes')
  url.searchParams.set('q', query)
  url.searchParams.set('maxResults', '5')
  url.searchParams.set('printType', 'books')

  const payload = await fetchJson(url)
  return (payload.items || []).map((item) => {
    const volume = item.volumeInfo || {}

    return cleanSuggestion({
      source: 'Google Books',
      titulo: volume.title,
      autor: joinList(volume.authors),
      editorial: volume.publisher,
      fechaPublicacion: volume.publishedDate,
      descripcion: volume.description,
      categorias: volume.categories || [],
      paginas: volume.pageCount,
      idioma: volume.language,
      isbn: readGoogleIsbn(volume.industryIdentifiers),
      portadaUrl: volume.imageLinks?.thumbnail,
      externalUrl: volume.infoLink,
    })
  })
}

async function fetchOpenLibrary(input) {
  const url = new URL('https://openlibrary.org/search.json')

  if (input.isbn) {
    url.searchParams.set('isbn', input.isbn)
  } else {
    if (input.title) url.searchParams.set('title', input.title)
    if (input.author) url.searchParams.set('author', input.author)
  }

  url.searchParams.set('limit', '5')
  url.searchParams.set(
    'fields',
    'key,title,author_name,first_publish_year,publisher,subject,language,isbn,cover_i,number_of_pages_median',
  )

  const payload = await fetchJson(url)
  return (payload.docs || []).map((item) =>
    cleanSuggestion({
      source: 'OpenLibrary',
      titulo: item.title,
      autor: joinList(item.author_name),
      editorial: firstValue(item.publisher),
      fechaPublicacion: item.first_publish_year ? String(item.first_publish_year) : '',
      categorias: (item.subject || []).slice(0, 6),
      paginas: item.number_of_pages_median,
      idioma: firstValue(item.language),
      isbn: firstValue(item.isbn),
      portadaUrl: item.cover_i ? `https://covers.openlibrary.org/b/id/${item.cover_i}-M.jpg` : '',
      externalUrl: item.key ? `https://openlibrary.org${item.key}` : '',
    }),
  )
}

async function fetchCrossref(input) {
  const url = new URL('https://api.crossref.org/works')
  const bibliographic = [input.title, input.author, input.isbn].filter(Boolean).join(' ')

  url.searchParams.set('query.bibliographic', bibliographic)
  url.searchParams.set('rows', '5')
  url.searchParams.set('select', 'title,author,publisher,published-print,published-online,ISBN,DOI,URL,type,subject')

  const payload = await fetchJson(url)
  const items = payload.message?.items || []

  return items.map((item) =>
    cleanSuggestion({
      source: 'Crossref',
      titulo: firstValue(item.title),
      autor: joinCrossrefAuthors(item.author),
      editorial: item.publisher,
      fechaPublicacion: readCrossrefDate(item['published-print']) || readCrossrefDate(item['published-online']),
      categorias: item.subject || [],
      isbn: firstValue(item.ISBN),
      doi: item.DOI,
      tipo: item.type,
      externalUrl: item.URL,
    }),
  )
}

async function fetchJson(url) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 7000)

  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })

    if (!response.ok) {
      throw new Error(`La fuente externa respondio ${response.status}.`)
    }

    return response.json()
  } finally {
    clearTimeout(timeoutId)
  }
}

function mergeSuggestions(sources) {
  const seen = new Set()

  return sources
    .flatMap((source) => source.items || [])
    .filter((item) => {
      const key = `${item.isbn || ''}|${item.titulo || ''}|${item.autor || ''}`.toLowerCase()
      if (!key.trim() || seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, 8)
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

function cleanSuggestion(suggestion) {
  return Object.fromEntries(
    Object.entries(suggestion).filter(([, value]) => {
      if (Array.isArray(value)) return value.length > 0
      return value !== undefined && value !== null && value !== ''
    }),
  )
}

function readOptionalText(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function readGoogleIsbn(identifiers = []) {
  const isbn13 = identifiers.find((item) => item.type === 'ISBN_13')
  const isbn10 = identifiers.find((item) => item.type === 'ISBN_10')
  return isbn13?.identifier || isbn10?.identifier || ''
}

function joinList(value) {
  return Array.isArray(value) ? value.filter(Boolean).join(', ') : ''
}

function firstValue(value) {
  return Array.isArray(value) ? value[0] || '' : value || ''
}

function joinCrossrefAuthors(authors = []) {
  return authors
    .map((author) => [author.given, author.family].filter(Boolean).join(' '))
    .filter(Boolean)
    .join(', ')
}

function readCrossrefDate(value) {
  const dateParts = value?.['date-parts']?.[0]
  return Array.isArray(dateParts) ? dateParts.join('-') : ''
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
