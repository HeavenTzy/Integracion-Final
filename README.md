# BookFlow Admin

Front administrativo (rol: administrador) para una libreria, con un modulo de apoyo por IA (modo demo).

## Ejecutar

```bash
npm run dev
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
