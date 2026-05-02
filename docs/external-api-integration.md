# Integracion con APIs Externas - Sprint 2 Dev8

## Proposito

Este modulo cubre el Dev8 del Sprint 2: conectar BookFlow con fuentes externas
de forma robusta y desacoplada para enriquecer datos bibliograficos y soportar
decisiones de pricing sin que una API externa inestable colapse el sistema.

## Archivos principales

- Cliente resiliente: `backend/shared/externalApiClient.mjs`
- Adaptadores de fuentes externas: `backend/shared/bookExternalAdapters.mjs`
- Servicio HTTP demostrable: `backend/external-api-service/server.mjs`
- Integracion con enrichment: `backend/enrichment-service/server.mjs`

## Fuentes integradas

| Fuente | Uso | Estado |
| --- | --- | --- |
| Google Books | Metadatos, portadas, categorias y referencias de precio cuando existen. | Publica |
| OpenLibrary | Metadatos bibliograficos alternativos. | Publica |
| Crossref | Metadatos academicos y DOI. | Publica |
| eBay Browse | Referencias de mercado para pricing. | Opcional con `EBAY_BROWSE_TOKEN` |

## Robustez implementada

- Timeout configurable por `EXTERNAL_API_TIMEOUT_MS`.
- Reintentos controlados por `EXTERNAL_API_RETRIES`.
- `Promise.allSettled` para aislar fallos por fuente.
- Respuesta parcial cuando una fuente falla.
- Estado `skipped` para fuentes opcionales no configuradas.
- Adaptadores compartidos para evitar acoplar la logica externa al servicio de
  enriquecimiento o a un futuro servicio de pricing.

## Endpoints

### Health check

```http
GET /health
```

Respuesta:

```json
{
  "service": "external-api",
  "status": "ok",
  "adapters": ["Google Books", "OpenLibrary", "Crossref", "eBay Browse"],
  "optionalAdapters": {
    "ebayBrowse": false
  }
}
```

### Consultar referencias bibliograficas

```http
GET /api/external/books?title=Clean%20Code&author=Robert%20C.%20Martin
POST /api/external/books
```

Body para `POST`:

```json
{
  "title": "Clean Code",
  "author": "Robert C. Martin",
  "isbn": ""
}
```

Respuesta:

```json
{
  "query": {
    "title": "Clean Code",
    "author": "Robert C. Martin",
    "isbn": ""
  },
  "sources": [
    {
      "source": "Google Books",
      "status": "ok",
      "items": []
    }
  ],
  "suggestions": []
}
```

### Consultar referencias de pricing

```http
GET /api/external/pricing?title=Clean%20Code
POST /api/external/pricing
```

Respuesta:

```json
{
  "query": {
    "title": "Clean Code",
    "author": "",
    "isbn": ""
  },
  "sources": [
    {
      "source": "Google Books",
      "status": "ok",
      "items": []
    },
    {
      "source": "eBay Browse",
      "status": "skipped",
      "error": "EBAY_BROWSE_TOKEN no esta configurado; se omite la fuente opcional de pricing.",
      "items": []
    }
  ],
  "references": []
}
```

## Ejecucion

Ejecutar todo el proyecto:

```bash
npm run dev
```

Ejecutar solo el servicio:

```bash
npm run dev:external
```

Puerto por defecto:

```text
http://localhost:4003
```

Cambiar puerto:

```powershell
$env:EXTERNAL_API_PORT='4016'
npm run dev:external
```

## Casos de prueba sugeridos

1. Health check:

```powershell
Invoke-RestMethod -Uri 'http://localhost:4003/health'
```

2. Consulta bibliografica:

```powershell
Invoke-RestMethod -Uri 'http://localhost:4003/api/external/books?title=Clean%20Code&author=Robert%20C.%20Martin'
```

3. Consulta de pricing:

```powershell
Invoke-RestMethod -Uri 'http://localhost:4003/api/external/pricing?title=Clean%20Code'
```

4. Payload invalido:

```powershell
Invoke-RestMethod -Uri 'http://localhost:4003/api/external/books' -Method Post -ContentType 'application/json' -Body '{}'
```

Resultado esperado: error `400`.

## Criterios de aceptacion cubiertos

- El sistema puede consultar fuentes externas desde un modulo dedicado.
- Una fuente externa fallida no interrumpe toda la respuesta.
- La integracion queda documentada y es ejecutable localmente.
- Enrichment consume los adaptadores compartidos, evitando duplicidad.
- Pricing queda soportado por un endpoint de referencias externas preparado para
  Google Books y eBay Browse.
