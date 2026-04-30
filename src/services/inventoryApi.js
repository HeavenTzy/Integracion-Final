const INVENTORY_API_URL = normalizeApiUrl(
  import.meta.env.VITE_INVENTORY_API_URL || 'http://localhost:4001/api/inventory',
)

export async function getInventoryItems(query = '') {
  const url = new URL(INVENTORY_API_URL)

  if (query.trim()) {
    url.searchParams.set('q', query.trim())
  }

  return request(url)
}

export async function createInventoryItem(item) {
  return request(INVENTORY_API_URL, {
    method: 'POST',
    body: JSON.stringify(item),
  })
}

export async function updateInventoryItem(itemId, item) {
  return request(apiUrl(encodeURIComponent(itemId)), {
    method: 'PUT',
    body: JSON.stringify(item),
  })
}

export async function deleteInventoryItem(itemId) {
  return request(apiUrl(encodeURIComponent(itemId)), {
    method: 'DELETE',
  })
}

export async function importInventoryCsv(csvText) {
  return request(apiUrl('import-csv'), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/csv',
    },
    body: csvText,
  })
}

function apiUrl(path) {
  return `${INVENTORY_API_URL}/${path}`
}

function normalizeApiUrl(url) {
  return url.replace(/\/+$/, '')
}

async function request(input, options = {}) {
  let response

  try {
    response = await fetch(input, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    })
  } catch {
    throw new Error('No se pudo conectar con el microservicio de inventario.')
  }

  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(payload.error || 'Error inesperado del microservicio de inventario.')
  }

  return payload
}
