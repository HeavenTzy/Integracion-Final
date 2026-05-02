import { createServer } from 'node:http'
import {
  fetchExternalEnrichmentSources,
  fetchExternalPricingReferences,
  mergeSuggestions,
  normalizeBookQuery,
} from '../shared/bookExternalAdapters.mjs'

const port = Number(process.env.EXTERNAL_API_PORT || 4003)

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
      sendJson(res, 200, {
        service: 'external-api',
        status: 'ok',
        adapters: ['Google Books', 'OpenLibrary', 'Crossref', 'eBay Browse'],
        optionalAdapters: {
          ebayBrowse: Boolean(process.env.EBAY_BROWSE_TOKEN),
        },
      })
      return
    }

    if (pathname === '/api/external/books' && (req.method === 'GET' || req.method === 'POST')) {
      const input = req.method === 'GET' ? readQueryInput(url) : await readJsonBody(req)
      const query = normalizeBookQuery(input)
      const sources = await fetchExternalEnrichmentSources(query)

      sendJson(res, 200, {
        query,
        sources,
        suggestions: mergeSuggestions(sources),
      })
      return
    }

    if (pathname === '/api/external/pricing' && (req.method === 'GET' || req.method === 'POST')) {
      const input = req.method === 'GET' ? readQueryInput(url) : await readJsonBody(req)
      const query = normalizeBookQuery(input)
      const sources = await fetchExternalPricingReferences(query)

      sendJson(res, 200, {
        query,
        sources,
        references: sources.flatMap((source) => source.items || []),
      })
      return
    }

    sendJson(res, 404, { error: 'Ruta no encontrada.' })
  } catch (error) {
    const status = error.statusCode || 500
    sendJson(res, status, { error: error.message || 'Error interno del microservicio.' })
  }
})

server.listen(port, () => {
  console.log(`External API integration service running on http://localhost:${port}`)
})

function readQueryInput(url) {
  return {
    title: url.searchParams.get('title') || '',
    author: url.searchParams.get('author') || '',
    isbn: url.searchParams.get('isbn') || '',
  }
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
    const error = new Error('El cuerpo de la solicitud debe ser JSON valido.')
    error.statusCode = 400
    throw error
  }
}

function normalizePathname(pathname) {
  const normalized = pathname.replace(/\/+/g, '/').replace(/\/$/, '')
  return normalized || '/'
}

function sendJson(res, statusCode, payload) {
  send(res, statusCode, JSON.stringify(payload))
}

function send(res, statusCode, body = '') {
  res.writeHead(statusCode, jsonHeaders)
  res.end(body)
}
