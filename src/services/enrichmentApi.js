import { API_URLS, requestJson } from './smartcommerceApi'

export async function enrichBook(input) {
  const payload = await requestJson(API_URLS.enrichment, {
    method: 'POST',
    body: JSON.stringify({
      book_reference: input.isbn?.trim() || `${input.title || ''} ${input.author || ''}`.trim(),
    }),
  })

  if (Array.isArray(payload?.suggestions) && Array.isArray(payload?.sources)) {
    return payload
  }

  return mapSmartcommerceEnrichment(payload, input)
}

function mapSmartcommerceEnrichment(payload, input) {
  const source = payload?.metadata_json?.source || 'SmartCommerce Enrichment'
  const isFallback = source === 'FALLBACK'
  const suggestion = {
    source,
    titulo: payload?.normalized_title || input.title,
    autor: payload?.normalized_author || input.author,
    editorial: payload?.normalized_publisher || '',
    fechaPublicacion: '',
    isbn: input.isbn || '',
    paginas: '',
    categorias: [],
    descripcion: payload?.normalized_description || '',
    portadaUrl: payload?.cover_url || '',
    externalUrl: '',
  }

  return {
    suggestions: suggestion.titulo ? [suggestion] : [],
    sources: [
      {
        source,
        status: suggestion.titulo && !isFallback ? 'ok' : 'error',
        items: suggestion.titulo ? [suggestion] : [],
        error: isFallback
          ? 'No se encontraron referencias externas; se genero una ficha base.'
          : suggestion.titulo
            ? ''
            : 'No se encontraron referencias.',
      },
    ],
    cacheHit: false,
    raw: payload,
  }
}
