# AGENTS.md

Guía de entrada para cualquier agente de IA (y para quien llega nuevo) en `fertiriego-frontend`.

## Qué es

Frontend de un ERP para Fert & Riego: ventas, compras, inventario, producción, caja, RR. HH. y planillas. Es una SPA que consume un backend REST externo (no está en este repositorio).

**Stack:** React 19 · TypeScript 5.8 (`strict`) · Vite 7 · Tailwind CSS 4 · shadcn/ui (estilo `radix-nova`, Radix) · TanStack Query y Table · Zustand · React Hook Form + Zod 4 · React Router 7 · Axios · date-fns · Recharts · Sonner.

## Comandos

| Comando | Para qué |
|---|---|
| `npm install` | Instalar dependencias |
| `npm run dev` | Servidor de desarrollo (puerto 5173) |
| `npm run host` | Igual, accesible desde la red local |
| `npm run build` | `tsc -b` y build de producción |
| `npm run lint` | ESLint |

No hay tests automatizados: verifica con `npm run build`.

### Variables de entorno

No se versionan y no hay archivo de ejemplo. Crear `.env` en la raíz con:

```
VITE_API_BASE_URL=     # URL base del API
VITE_ASSET_BASE_URL=   # URL base de imágenes y archivos
```

Si apunta al servidor de producción, lo que guardes o borres en local es real.

## Qué leer según la tarea

| Si vas a… | Lee |
|---|---|
| Entender carpetas, rutas, datos, auth y permisos | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Construir una pantalla o un formulario | [COMPONENTS.md](COMPONENTS.md) |
| Tocar estilos, colores o layout | [DESIGN.md](DESIGN.md) |
| Escribir o modificar cualquier código | [GUIDELINES.md](GUIDELINES.md) |
| Saber qué hay pendiente | [CAMBIOS_NUEVOS.md](CAMBIOS_NUEVOS.md) |

## Reglas esenciales

1. **Reutiliza antes de crear.** Revisa `src/components/` y un módulo parecido en `src/pages/`.
   **No edites `src/components/ui/`:** es código generado por shadcn. Extiéndelo en `src/components/app/`.
2. **Sigue la estructura de módulo** `src/pages/<modulo>/{components,lib}`.
3. **Todo en español para el usuario** (etiquetas, toasts, errores). Los identificadores del código van en inglés.
4. **Las llamadas HTTP pasan por `api`** (`src/lib/config.ts`) y viven en `lib/<modulo>.actions.ts`.
5. **No inventes campos del backend.** Si el contrato no está en una `interface` existente, pregunta.
6. **Verifica con `npm run build`.** El lint ya tiene muchos errores previos: revisa solo que tus archivos no agreguen nuevos.
7. **No hagas commit ni push sin que te lo pidan.**

## Mantener esta documentación

Si cambias un patrón, un componente compartido o la estructura, actualiza el `.md` correspondiente en el mismo cambio.
