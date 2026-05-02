# BookFlow Admin

Front administrativo (rol: administrador) para una libreria, con un modulo de apoyo por IA (modo demo).

## Ejecutar

```bash
npm run dev
```

Este comando levanta el front Vite y los microservicios locales.

- Front: `http://localhost:5173`
- Inventory API: `http://localhost:4001`
- AI Enrichment API: `http://localhost:4002`
- External API Integration: `http://localhost:4003`
- Health check: `http://localhost:4001/health`
- Enrichment health check: `http://localhost:4002/health`
- External API health check: `http://localhost:4003/health`

Si necesitas cambiar el puerto del microservicio:

```bash
INVENTORY_PORT=4010 npm run dev:inventory
```

El front consume `VITE_INVENTORY_API_URL` y por defecto apunta a
`http://localhost:4001/api/inventory`.

## Microservicio inventory

Documentacion completa:

- Guia del microservicio: `docs/inventory-microservice.md`
- Especificacion OpenAPI: `docs/inventory-openapi.yaml`

Endpoints disponibles:

- `GET /api/inventory?q=texto`
- `POST /api/inventory`
- `POST /api/inventory/import-csv`
- `PUT /api/inventory/:id`
- `DELETE /api/inventory/:id`

Los datos se guardan en `backend/inventory-service/data/inventory.json`.

Formato CSV para importar:

```csv
titulo,autor,sku,disponible,minimo,ubicacion
1984,George Orwell,BOOK-1984-010,6,2,Estante D-04
```

Archivos de prueba:

- Valido: `samples/inventory-import-valid.csv`
- Invalido: `samples/inventory-import-invalid.csv`

## Microservicio AI enrichment

Representa el bloque `AI Enrichment Service` del diagrama. Su funcion es consultar
referencias externas para enriquecer datos de libros antes de registrarlos o
clasificarlos.

Fuentes externas consultadas:

- Google Books
- OpenLibrary
- Crossref

Endpoints disponibles:

- `GET /health`
- `POST /api/enrichment`
- `GET /api/enrichment/history`

Ejemplo:

```json
{
  "title": "Clean Code",
  "author": "Robert C. Martin",
  "isbn": ""
}
```

Los resultados consultados se guardan como cache/historial en
`backend/enrichment-service/data/enrichment.json`.

## Integracion con APIs externas (Sprint 2 Dev8)

El entregable Dev8 queda centralizado en un modulo robusto y desacoplado:

- Cliente resiliente: `backend/shared/externalApiClient.mjs`
- Adaptadores bibliograficos/pricing: `backend/shared/bookExternalAdapters.mjs`
- Servicio demostrable: `backend/external-api-service/server.mjs`
- Guia tecnica: `docs/external-api-integration.md`

Endpoints disponibles:

- `GET /health`
- `GET /api/external/books?title=Clean%20Code&author=Robert%20C.%20Martin`
- `POST /api/external/books`
- `GET /api/external/pricing?title=Clean%20Code`
- `POST /api/external/pricing`

El servicio usa timeouts, reintentos controlados y degradacion por fuente: si
Google Books, OpenLibrary, Crossref o eBay Browse fallan, la respuesta marca la
fuente con `error` o `skipped` sin tumbar el sistema completo. eBay Browse es
opcional y se activa con `EBAY_BROWSE_TOKEN`.

## Optimizacion y persistencia

Para mantener rendimiento aceptable y persistencia consistente se agrego:

- Escritura atomica de JSON para evitar archivos parcialmente escritos si una
  operacion falla.
- Helper compartido `backend/shared/jsonStore.mjs` para leer arreglos JSON y
  guardar con archivo temporal + `rename`.
- Cache local de enrichment por `title + author + isbn` durante 24 horas, para
  evitar repetir llamadas a Google Books, OpenLibrary y Crossref.
- Limite de historial de enrichment a 50 consultas para que el archivo no crezca
  indefinidamente.

La duracion del cache puede cambiarse con:

```bash
ENRICHMENT_CACHE_TTL_MS=3600000 npm run dev:enrichment
```

## Flujo paso a paso (Wizard)

1. Entra por `/login` (demo local).
2. Ve a `Libros`.
3. Click en `Nuevo libro`.
4. Completa el wizard:
   - Datos
   - Inventario
   - IA (sugerencias)
   - Confirmar

## Modulo IA (demo)

- Pantalla `IA`: responde preguntas operativas (inventario, prestamos, usuarios).
- Herramienta `Enriquecer libro`: sugiere categorias/tags/descripcion para estandarizar el catalogo.

Nota: actualmente la IA es simulada en `src/app/ai/mockAi.ts`. Cuando tengas tu backend/API, se reemplaza por una llamada real.
