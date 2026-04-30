const ENRICHMENT_API_URL = normalizeApiUrl(
  import.meta.env.VITE_ENRICHMENT_API_URL || 'http://localhost:4002/api/enrichment',
)

export async function enrichBook(input) {
  return request(ENRICHMENT_API_URL, {
    method: 'POST',
    body: JSON.stringify(input),
  })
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
    throw new Error('No se pudo conectar con el microservicio de enriquecimiento.')
  }

  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(payload.error || 'Error inesperado del microservicio de enriquecimiento.')
  }

  return payload
}
