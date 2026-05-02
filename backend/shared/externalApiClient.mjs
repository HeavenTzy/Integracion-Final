const DEFAULT_TIMEOUT_MS = Number(process.env.EXTERNAL_API_TIMEOUT_MS || 7000)
const DEFAULT_RETRIES = Number(process.env.EXTERNAL_API_RETRIES || 1)

export async function fetchJsonWithResilience(url, options = {}) {
  const source = options.source || url.hostname
  const timeoutMs = Number(options.timeoutMs || DEFAULT_TIMEOUT_MS)
  const retries = Number(options.retries ?? DEFAULT_RETRIES)
  let lastError

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

    try {
      const response = await fetch(url, {
        headers: {
          Accept: 'application/json',
          ...(options.headers || {}),
        },
        signal: controller.signal,
      })

      if (!response.ok) {
        throw new ExternalApiError(source, `La fuente externa respondio ${response.status}.`, response.status)
      }

      return response.json()
    } catch (error) {
      lastError = normalizeExternalError(error, source)

      if (!shouldRetry(lastError, attempt, retries)) {
        throw lastError
      }
    } finally {
      clearTimeout(timeoutId)
    }
  }

  throw lastError
}

export function toSourceResult(source, result) {
  if (result.status === 'fulfilled') {
    return { source, status: 'ok', items: result.value }
  }

  return {
    source,
    status: result.reason?.code === 'EXTERNAL_SOURCE_SKIPPED' ? 'skipped' : 'error',
    error: result.reason?.message || 'No se pudo consultar la fuente externa.',
    items: [],
  }
}

export function skippedSource(source, message) {
  const error = new ExternalApiError(source, message)
  error.code = 'EXTERNAL_SOURCE_SKIPPED'
  return Promise.reject(error)
}

class ExternalApiError extends Error {
  constructor(source, message, statusCode = 0) {
    super(message)
    this.name = 'ExternalApiError'
    this.source = source
    this.statusCode = statusCode
    this.code = statusCode ? 'EXTERNAL_SOURCE_HTTP_ERROR' : 'EXTERNAL_SOURCE_ERROR'
  }
}

function normalizeExternalError(error, source) {
  if (error instanceof ExternalApiError) {
    return error
  }

  if (error.name === 'AbortError') {
    const timeoutError = new ExternalApiError(source, 'La fuente externa excedio el tiempo maximo de respuesta.')
    timeoutError.code = 'EXTERNAL_SOURCE_TIMEOUT'
    return timeoutError
  }

  return new ExternalApiError(source, error.message || 'No se pudo consultar la fuente externa.')
}

function shouldRetry(error, attempt, retries) {
  if (attempt >= retries) return false
  if (error.code === 'EXTERNAL_SOURCE_TIMEOUT') return true
  if (!error.statusCode) return true
  return error.statusCode >= 500
}
