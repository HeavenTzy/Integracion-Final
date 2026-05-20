const DEFAULT_GATEWAY_URL = 'http://localhost:8080'
const gatewayUrl = normalizeApiUrl(import.meta.env.VITE_SMARTCOMMERCE_GATEWAY_URL || DEFAULT_GATEWAY_URL)

export const API_URLS = {
  gateway: gatewayUrl,
  auth: normalizeApiUrl(import.meta.env.VITE_AUTH_API_URL || 'http://localhost:8006/auth'),
  catalog: normalizeApiUrl(import.meta.env.VITE_CATALOG_API_URL || 'http://localhost:8004/api/catalog'),
  inventory: normalizeApiUrl(import.meta.env.VITE_INVENTORY_API_URL || 'http://localhost:8010/api/inventory'),
  enrichment: normalizeApiUrl(import.meta.env.VITE_ENRICHMENT_API_URL || 'http://localhost:8005/enrichment/process'),
  orders: normalizeApiUrl(import.meta.env.VITE_ORDERS_API_URL || 'http://localhost:8002/orders'),
  assistant: normalizeApiUrl(
    import.meta.env.VITE_ASSISTANT_API_URL || `${gatewayUrl}/assistant/chat`,
  ),
}

export function normalizeApiUrl(url) {
  return String(url || '').replace(/\/+$/, '')
}

export async function requestJson(input, options = {}) {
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
    throw new Error('No se pudo conectar con smartcommerce-microservices.')
  }

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(getErrorMessage(payload, 'La solicitud al backend fallo.'))
  }

  return payload
}

export async function requestForm(input, formData, options = {}) {
  let response

  try {
    response = await fetch(input, {
      method: 'POST',
      ...options,
      body: formData,
    })
  } catch {
    throw new Error('No se pudo conectar con smartcommerce-microservices.')
  }

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(getErrorMessage(payload, 'La solicitud al backend fallo.'))
  }

  return payload
}

export function getErrorMessage(payload, fallback) {
  if (!payload) return fallback
  if (typeof payload.detail === 'string') return payload.detail
  if (Array.isArray(payload.detail)) {
    return payload.detail
      .map((item) => item?.msg || item?.message || JSON.stringify(item))
      .filter(Boolean)
      .join(' ')
  }
  if (typeof payload.error === 'string') return payload.error
  if (typeof payload.message === 'string') return payload.message
  return fallback
}
