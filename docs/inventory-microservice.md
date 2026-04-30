# Microservicio Inventory

## Proposito

El microservicio `inventory` administra las existencias de libros de BookFlow.
Permite consultar, crear, actualizar, eliminar e importar inventario desde CSV.

Este servicio cubre el modulo de inventario del frontend administrativo y se
ejecuta de forma independiente en `http://localhost:4001`.

## Tecnologias utilizadas

- Node.js nativo.
- Modulo `node:http` para exponer la API REST.
- Modulos `node:fs/promises`, `node:path` y `node:url` para persistencia local.
- Persistencia en archivo JSON.
- Escritura atomica mediante `backend/shared/jsonStore.mjs`.
- CSV parser propio para evitar dependencias externas.
- React/Vite en el frontend administrativo.

No se agregaron librerias externas para el backend.

## Ubicacion de archivos

- Servicio: `backend/inventory-service/server.mjs`
- Datos persistidos: `backend/inventory-service/data/inventory.json`
- Helper de persistencia: `backend/shared/jsonStore.mjs`
- Cliente frontend: `src/services/inventoryApi.js`
- Vista frontend: `src/pages/Inventario.jsx`
- CSV valido de prueba: `samples/inventory-import-valid.csv`
- CSV invalido de prueba: `samples/inventory-import-invalid.csv`
- OpenAPI: `docs/inventory-openapi.yaml`

## Ejecucion

Ejecutar todo el proyecto:

```bash
npm run dev
```

Ejecutar solo el microservicio:

```bash
npm run dev:inventory
```

Puerto por defecto:

```text
http://localhost:4001
```

Cambiar puerto:

```bash
INVENTORY_PORT=4010 npm run dev:inventory
```

En PowerShell:

```powershell
$env:INVENTORY_PORT='4010'
npm run dev:inventory
```

## Health check

Endpoint:

```http
GET /health
```

Respuesta:

```json
{
  "service": "inventory",
  "status": "ok"
}
```

## Modelo de datos

Cada item de inventario tiene esta estructura:

```json
{
  "id": "inv-001",
  "titulo": "Clean Code",
  "autor": "R. Martin",
  "sku": "BOOK-CLEANCODE-001",
  "disponible": 1,
  "minimo": 2,
  "ubicacion": "Estante T-01"
}
```

Campos:

| Campo | Tipo | Requerido | Descripcion |
| --- | --- | --- | --- |
| `id` | string | No en request | Identificador generado por el servicio. |
| `titulo` | string | Si | Titulo del libro. |
| `autor` | string | Si | Autor del libro. |
| `sku` | string | Si | Codigo unico de inventario. Se guarda en mayusculas. |
| `disponible` | number | Si | Unidades disponibles. Entero mayor o igual a 0. |
| `minimo` | number | Si | Stock minimo esperado. Entero mayor o igual a 0. |
| `ubicacion` | string | Si | Ubicacion fisica del libro. |

## Endpoints

### Listar inventario

```http
GET /api/inventory
```

Parametro opcional:

| Parametro | Descripcion |
| --- | --- |
| `q` | Busca por titulo, autor, SKU o ubicacion. |

Ejemplo:

```powershell
Invoke-RestMethod -Uri "http://localhost:4001/api/inventory?q=clean"
```

Respuesta:

```json
{
  "data": [
    {
      "id": "inv-001",
      "titulo": "Clean Code",
      "autor": "R. Martin",
      "sku": "BOOK-CLEANCODE-001",
      "disponible": 1,
      "minimo": 2,
      "ubicacion": "Estante T-01"
    }
  ],
  "meta": {
    "total": 1,
    "stockTotal": 1,
    "bajoStock": 1,
    "sinStock": 0
  }
}
```

### Crear item

```http
POST /api/inventory
```

Body:

```json
{
  "titulo": "1984",
  "autor": "George Orwell",
  "sku": "BOOK-1984-010",
  "disponible": 6,
  "minimo": 2,
  "ubicacion": "Estante D-04"
}
```

Ejemplo PowerShell:

```powershell
$body = @{
  titulo = '1984'
  autor = 'George Orwell'
  sku = 'BOOK-1984-010'
  disponible = 6
  minimo = 2
  ubicacion = 'Estante D-04'
} | ConvertTo-Json

Invoke-RestMethod -Uri 'http://localhost:4001/api/inventory' -Method Post -ContentType 'application/json' -Body $body
```

### Actualizar item

```http
PUT /api/inventory/:id
PATCH /api/inventory/:id
```

Body:

```json
{
  "titulo": "1984",
  "autor": "George Orwell",
  "sku": "BOOK-1984-010",
  "disponible": 8,
  "minimo": 2,
  "ubicacion": "Estante D-04"
}
```

Ejemplo:

```powershell
Invoke-RestMethod -Uri 'http://localhost:4001/api/inventory/inv-001' -Method Put -ContentType 'application/json' -Body $body
```

### Eliminar item

```http
DELETE /api/inventory/:id
```

Ejemplo:

```powershell
Invoke-RestMethod -Uri 'http://localhost:4001/api/inventory/inv-001' -Method Delete
```

Respuesta:

```json
{
  "data": {
    "id": "inv-001"
  }
}
```

### Importar CSV

```http
POST /api/inventory/import-csv
Content-Type: text/csv
```

Formato requerido:

```csv
titulo,autor,sku,disponible,minimo,ubicacion
1984,George Orwell,BOOK-1984-010,6,2,Estante D-04
```

Ejemplo PowerShell:

```powershell
$csv = Get-Content 'samples/inventory-import-valid.csv' -Raw
Invoke-RestMethod -Uri 'http://localhost:4001/api/inventory/import-csv' -Method Post -ContentType 'text/csv' -Body $csv
```

Respuesta exitosa:

```json
{
  "data": [
    {
      "id": "inv-mokralqn-tf02z",
      "titulo": "1984",
      "autor": "George Orwell",
      "sku": "BOOK-1984-010",
      "disponible": 6,
      "minimo": 2,
      "ubicacion": "Estante D-04"
    }
  ],
  "meta": {
    "inserted": 1,
    "total": 5,
    "stockTotal": 16,
    "bajoStock": 2,
    "sinStock": 1
  }
}
```

## Validaciones

El servicio valida:

- `titulo`, `autor`, `sku` y `ubicacion` no pueden estar vacios.
- `disponible` y `minimo` deben ser enteros mayores o iguales a 0.
- `sku` debe ser unico.
- El CSV debe tener los encabezados requeridos.
- La importacion CSV es todo o nada: si una fila falla, no se inserta ninguna.
- El CSV puede usar `,` o `;` como separador.
- El CSV soporta valores entre comillas.

## Respuestas de error

Formato general:

```json
{
  "error": "Mensaje descriptivo del error."
}
```

Codigos usados:

| Codigo | Caso |
| --- | --- |
| `400` | Body invalido, campos faltantes, CSV invalido o numeros no validos. |
| `404` | Ruta o item no encontrado. |
| `409` | SKU duplicado. |
| `500` | Error interno no controlado. |

## Persistencia

Los datos se guardan en:

```text
backend/inventory-service/data/inventory.json
```

La escritura usa `writeJsonArrayAtomic`:

1. Escribe el contenido en un archivo temporal.
2. Reemplaza el JSON final con `rename`.
3. Reduce el riesgo de dejar un archivo corrupto si una operacion se interrumpe.

## Integracion con frontend

La pantalla `Inventario` consume:

```text
src/services/inventoryApi.js
```

Variable opcional:

```text
VITE_INVENTORY_API_URL=http://localhost:4001/api/inventory
```

Funciones usadas en el front:

- `getInventoryItems(query)`
- `createInventoryItem(item)`
- `updateInventoryItem(itemId, item)`
- `deleteInventoryItem(itemId)`
- `importInventoryCsv(csvText)`

## Casos de prueba sugeridos

1. Health check:

```powershell
Invoke-RestMethod -Uri 'http://localhost:4001/health'
```

2. Listar inventario:

```powershell
Invoke-RestMethod -Uri 'http://localhost:4001/api/inventory'
```

3. Importar CSV valido:

```powershell
$csv = Get-Content 'samples/inventory-import-valid.csv' -Raw
Invoke-RestMethod -Uri 'http://localhost:4001/api/inventory/import-csv' -Method Post -ContentType 'text/csv' -Body $csv
```

4. Importar CSV invalido:

```powershell
$csv = Get-Content 'samples/inventory-import-invalid.csv' -Raw
Invoke-RestMethod -Uri 'http://localhost:4001/api/inventory/import-csv' -Method Post -ContentType 'text/csv' -Body $csv
```

Resultado esperado: error `400`.

5. Intentar crear SKU duplicado:

Resultado esperado: error `409`.

## Consideraciones

- La persistencia actual es suficiente para entorno academico/local.
- Para produccion se recomienda reemplazar el JSON por una base de datos.
- El endpoint CSV no inserta parcialmente: esto evita inconsistencias.
- El servicio no requiere autenticacion actualmente; queda protegido solo por el contexto local del proyecto.
