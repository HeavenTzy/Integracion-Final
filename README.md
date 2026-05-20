# BookFlow Admin

Frontend administrativo para BookFlow. En esta integracion el proyecto queda como
frontend exclusivamente y consume `smartcommerce-microservices` como backend.

## Ejecutar con SmartCommerce

1. Levanta el backend desde el repo hermano:

```bash
cd ../smartcommerce-microservices
docker compose up --build
```

2. O ejecuta solo este frontend:

```bash
cd ../bookFlow-adminnpnode
npm install
npm run dev
```

Front: `http://localhost:5173`

Credenciales de desarrollo:

- Correo: `admin@bookflow.co`
- Contrasena: `admin123`

## Endpoints consumidos

El frontend usa estas variables, disponibles en `.env.example`:

- `VITE_AUTH_API_URL`: Auth Service.
- `VITE_CATALOG_API_URL`: Catalog Service.
- `VITE_INVENTORY_API_URL`: Inventory Service.
- `VITE_ENRICHMENT_API_URL`: AI Enrichment Service.
- `VITE_ORDERS_API_URL`: Orders Service.
- `VITE_ASSISTANT_API_URL`: ruta de asistente del Gateway.

Valores por defecto locales:

```bash
VITE_SMARTCOMMERCE_GATEWAY_URL=http://localhost:8080
VITE_AUTH_API_URL=http://localhost:8006/auth
VITE_CATALOG_API_URL=http://localhost:8004/api/catalog
VITE_INVENTORY_API_URL=http://localhost:8010/api/inventory
VITE_ENRICHMENT_API_URL=http://localhost:8005/enrichment/process
VITE_ORDERS_API_URL=http://localhost:8002/orders
VITE_ASSISTANT_API_URL=http://localhost:8080/assistant/chat
```

## Notas de integracion

- `npm run dev` ahora inicia solo Vite.
- Los scripts `dev:legacy` y `dev:legacy:node` quedan para levantar la demo anterior con backend local si se necesitara comparar.
- La pantalla de inventario mantiene el formulario existente y traduce los datos al contrato de Inventory Service.
- La rama de asistente IA queda integrada mediante `ChatAssistant` y el endpoint `/assistant/chat` del Gateway.
