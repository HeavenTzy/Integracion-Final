import { API_URLS, requestJson } from './smartcommerceApi'

const DEFAULT_CATEGORY = {
  name: 'Inventario BookFlow',
  description: 'Categoria tecnica para libros creados desde el panel administrativo.',
}

export async function getCatalogSummary() {
  return requestJson(`${API_URLS.catalog}/summary`)
}

export async function getCatalogCategories() {
  return requestJson(`${API_URLS.catalog}/categories`)
}

export async function getCatalogBooks(query = '') {
  const url = new URL(`${API_URLS.catalog}/books`)
  const cleanQuery = query.trim()

  if (cleanQuery) {
    url.searchParams.set('q', cleanQuery)
  }

  return requestJson(url)
}

export async function createCatalogCategory(payload) {
  return requestJson(`${API_URLS.catalog}/categories`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function createCatalogBook(payload) {
  return requestJson(`${API_URLS.catalog}/books`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateCatalogBook(bookId, payload) {
  return requestJson(`${API_URLS.catalog}/books/${encodeURIComponent(bookId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function deleteCatalogBook(bookId) {
  return requestJson(`${API_URLS.catalog}/books/${encodeURIComponent(bookId)}`, {
    method: 'DELETE',
  })
}

export async function ensureInventoryCategory() {
  const categories = await getCatalogCategories()
  const existing = categories.find(
    (category) => category.name.toLowerCase() === DEFAULT_CATEGORY.name.toLowerCase(),
  )

  if (existing) return existing

  try {
    return await createCatalogCategory(DEFAULT_CATEGORY)
  } catch {
    const nextCategories = await getCatalogCategories()
    const createdByAnotherRequest = nextCategories.find(
      (category) => category.name.toLowerCase() === DEFAULT_CATEGORY.name.toLowerCase(),
    )

    if (createdByAnotherRequest) return createdByAnotherRequest
    throw new Error('No se pudo preparar la categoria de inventario en Catalog Service.')
  }
}

export async function ensureBookForInventory(item) {
  const title = item.titulo?.trim() || item.title?.trim()
  const author = item.autor?.trim() || item.author?.trim() || 'Autor no registrado'
  const sku = item.sku?.trim() || item.external_code?.trim() || `BF-${Date.now()}`
  const isbn = item.isbn?.trim() || item.isbn13?.trim() || item.isbn_13?.trim() || ''
  const issn = item.issn?.trim() || ''

  if (!title) {
    throw new Error('El titulo es obligatorio para enlazar inventario con Catalog Service.')
  }

  const searchTerm = isbn || issn || title
  const existingBooks = await getCatalogBooks(searchTerm)
  const existing = existingBooks.find((book) => {
    const sameIsbn = isbn && onlyDigits(book.isbn) === onlyDigits(isbn)
    const sameIssn = issn && normalizeText(book.issn) === normalizeText(issn)
    return (
      sameIsbn ||
      sameIssn ||
      (normalizeText(book.title) === normalizeText(title) &&
        normalizeText(book.author) === normalizeText(author))
    )
  })

  if (existing) return existing

  const category = await ensureInventoryCategory()
  const publicationYear = toPublicationYear(item.publication_year || item.anio)

  return createCatalogBook({
    title,
    subtitle: '',
    author,
    publisher: item.publisher?.trim() || item.editorial?.trim() || 'BookFlow',
    publication_year: publicationYear,
    volume: '',
    isbn,
    issn: issn || (isbn ? '' : buildIssnFromSku(sku)),
    category_id: category.id,
    description:
      item.description?.trim() ||
      item.descripcion?.trim() ||
      'Libro creado automaticamente desde el modulo de inventario.',
    cover_url: item.cover_url?.trim() || item.url_portada?.trim() || '',
    enriched_flag: false,
    published_flag: true,
  })
}

function toPublicationYear(value) {
  const currentYear = new Date().getFullYear()
  const parsed = Number.parseInt(value, 10)
  if (!Number.isFinite(parsed) || parsed < 1000 || parsed > currentYear) {
    return currentYear
  }
  return parsed
}

function buildIssnFromSku(sku) {
  const cleanSku = sku.replace(/[^a-zA-Z0-9]/g, '').slice(0, 24)
  return cleanSku ? `BF-${cleanSku}` : `BF-${Date.now()}`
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
