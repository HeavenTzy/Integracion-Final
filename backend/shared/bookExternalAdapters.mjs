import { fetchJsonWithResilience, skippedSource, toSourceResult } from './externalApiClient.mjs'

const sourceNames = ['Google Books', 'OpenLibrary', 'Crossref']
const pricingSourceNames = ['Google Books', 'eBay Browse']

export function normalizeBookQuery(input = {}) {
  const title = readOptionalText(input.title || input.titulo)
  const author = readOptionalText(input.author || input.autor)
  const isbn = readOptionalText(input.isbn).replace(/[-\s]/g, '')

  if (!title && !author && !isbn) {
    throwValidationError('Debes enviar titulo, autor o ISBN para consultar fuentes externas.')
  }

  return { title, author, isbn }
}

export async function fetchExternalEnrichmentSources(input) {
  const query = normalizeBookQuery(input)
  const results = await Promise.allSettled([
    fetchGoogleBooks(query),
    fetchOpenLibrary(query),
    fetchCrossref(query),
  ])

  return results.map((result, index) => toSourceResult(sourceNames[index], result))
}

export async function fetchExternalPricingReferences(input) {
  const query = normalizeBookQuery(input)
  const results = await Promise.allSettled([
    fetchGoogleBooksPricing(query),
    fetchEbayBrowsePricing(query),
  ])

  return results.map((result, index) => toSourceResult(pricingSourceNames[index], result))
}

async function fetchGoogleBooks(input) {
  const payload = await fetchGoogleBooksPayload(input, '5')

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

  const payload = await fetchJsonWithResilience(url, { source: 'OpenLibrary' })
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

  const payload = await fetchJsonWithResilience(url, { source: 'Crossref' })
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

async function fetchGoogleBooksPricing(input) {
  const payload = await fetchGoogleBooksPayload(input, '10')

  return (payload.items || [])
    .map((item) => {
      const volume = item.volumeInfo || {}
      const sale = item.saleInfo || {}
      const price = sale.retailPrice || sale.listPrice

      return cleanSuggestion({
        source: 'Google Books',
        titulo: volume.title,
        autor: joinList(volume.authors),
        isbn: readGoogleIsbn(volume.industryIdentifiers),
        currency: price?.currencyCode,
        amount: price?.amount,
        saleability: sale.saleability,
        externalUrl: sale.buyLink || volume.infoLink,
      })
    })
    .filter((item) => item.amount || item.saleability)
}

async function fetchEbayBrowsePricing(input) {
  const token = process.env.EBAY_BROWSE_TOKEN

  if (!token) {
    return skippedSource('eBay Browse', 'EBAY_BROWSE_TOKEN no esta configurado; se omite la fuente opcional de pricing.')
  }

  const url = new URL('https://api.ebay.com/buy/browse/v1/item_summary/search')
  url.searchParams.set('q', [input.title, input.author, input.isbn].filter(Boolean).join(' '))
  url.searchParams.set('limit', '10')

  const payload = await fetchJsonWithResilience(url, {
    source: 'eBay Browse',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-EBAY-C-MARKETPLACE-ID': process.env.EBAY_MARKETPLACE_ID || 'EBAY_US',
    },
  })

  return (payload.itemSummaries || []).map((item) =>
    cleanSuggestion({
      source: 'eBay Browse',
      titulo: item.title,
      condition: item.condition,
      currency: item.price?.currency,
      amount: item.price?.value ? Number(item.price.value) : undefined,
      externalUrl: item.itemWebUrl,
    }),
  )
}

async function fetchGoogleBooksPayload(input, maxResults) {
  const query = input.isbn
    ? `isbn:${input.isbn}`
    : [input.title ? `intitle:${input.title}` : '', input.author ? `inauthor:${input.author}` : '']
        .filter(Boolean)
        .join(' ')

  const url = new URL('https://www.googleapis.com/books/v1/volumes')
  url.searchParams.set('q', query)
  url.searchParams.set('maxResults', maxResults)
  url.searchParams.set('printType', 'books')

  return fetchJsonWithResilience(url, { source: 'Google Books' })
}

export function mergeSuggestions(sources) {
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

function throwValidationError(message) {
  const error = new Error(message)
  error.statusCode = 400
  throw error
}
