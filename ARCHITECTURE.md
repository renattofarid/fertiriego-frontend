# ARCHITECTURE.md

## Carpetas

```
src/
  main.tsx              Arranque: fuentes, React Query, Toaster
  App.tsx               Todas las rutas y ProtectedRoute
  index.css             Tokens de tema y estilos globales
  components/           Componentes compartidos de la app
    ui/                 Primitivos shadcn/ui, sin modificar
    app/                Extensiones propias de esos primitivos
    charts/, payments/
  hooks/                use-mobile, useNotifications
  lib/                  Cliente HTTP, utilidades, esquemas y cálculos comunes
  providers/            ReactQueryProvider
  pages/<modulo>/
    components/         Páginas, tablas, formularios, modales
    lib/                actions, hook, store, interface, schema
```

El alias `@/` apunta a `src/`.

## Anatomía de un módulo

`src/pages/brand/` es la referencia de un CRUD simple.

| Archivo | Responsabilidad |
|---|---|
| `lib/<m>.interface.ts` | Objeto de configuración del módulo y tipos de respuesta |
| `lib/<m>.schema.ts` | Esquemas Zod de crear y actualizar |
| `lib/<m>.actions.ts` | Funciones HTTP, sin estado |
| `lib/<m>.hook.ts` | Hooks de React Query y accesos al store |
| `lib/<m>.store.ts` | Store de Zustand: envíos, detalle por id, listas completas |
| `components/<M>Page.tsx` | Estado de filtros y paginación; compone la pantalla |
| `components/<M>Table.tsx`, `<M>Columns.tsx` | Tabla y columnas |
| `components/<M>Form.tsx` | Formulario |
| `components/<M>Modal.tsx` o `<M>AddPage` / `<M>EditPage` | Alta y edición en modal o en página |
| `components/<M>Actions.tsx`, `<M>Options.tsx` | Botones de cabecera y filtros |

### Objeto de configuración

Cada módulo exporta una constante (`BRAND`, `ORDER`, …) tipada con `ModelComplete<T>` (`src/lib/core.interface.ts`):

`MODEL` (nombre, plural, género), `ICON`, `ICON_REACT`, `ENDPOINT`, `QUERY_KEY`, `ROUTE`, `ROUTE_ADD`, `ROUTE_UPDATE`, `TITLES`, `EMPTY`.

De ahí salen rutas, menú, títulos, endpoints y mensajes. `MODEL.gender` es `true` para femenino y `false` para masculino. Algunos módulos más nuevos (predictivo, dashboard, asistencia, vacaciones) exportan constantes sueltas como `*_ROUTE` y `*_META`.

## Flujo de datos

```
Componente → hook (React Query)        → actions → api (axios) → backend
Componente → store (Zustand) → actions → api
```

- **Listados paginados:** `useQuery` con `queryKey: [QUERY_KEY, params]`.
- **Crear, actualizar, detalle por id y listas `all: true`:** mayormente store de Zustand. Unos pocos hooks usan `useMutation`.
- **Caché de `useAll<X>`:** el store guarda la lista y no vuelve a pedirla mientras exista. Tras crear un registro hay que llamar a `refetch`.
- **Paginación:** la API responde `{ data, links, meta }`; el tamaño por defecto es `DEFAULT_PER_PAGE = 10`.

## Cliente HTTP (`src/lib/config.ts`)

- `baseURL` = `VITE_API_BASE_URL`; `prodAssetURL` = `VITE_ASSET_BASE_URL`.
- Agrega `Authorization: Bearer <token>` desde `localStorage`.
- En un **401** borra el token, muestra "SESIÓN EXPIRADA", redirige a `/` y devuelve una promesa que nunca se resuelve. No manejes el 401 en los componentes.

`vite.config.ts` define un proxy `/api-proxy` hacia el servidor de desarrollo, pero el código no lo usa salvo que `VITE_API_BASE_URL` apunte a él.

## Autenticación y permisos

- `useAuthStore` (`src/pages/auth/lib/auth.store.ts`) persiste `token`, `user` y `access` en `localStorage`.
- `AuthInitializer`, montado en el layout, llama a `/authenticate`.
- `ProtectedRoute` (en `App.tsx`) exige token y, si se pasa `path`, verifica el permiso.
- `user.rol_id === 1` ve todo. `ENABLE_PERMISSION_VALIDATION` (`src/lib/permissions.config.ts`) desactiva la validación.
- `hasAccessToRoute` compara **solo el último segmento** de la ruta con `permissions[].routes` que envía el backend. Dos rutas con el mismo último segmento comparten permiso.

## Agregar un módulo

1. Crear `src/pages/<modulo>/lib` y `components` tomando como base el módulo más parecido.
2. Registrar las rutas en `src/App.tsx` dentro de `ProtectedRoute`.
3. Agregar la entrada de menú en `src/components/app-sidebar.tsx`.
4. Pedir en el backend el permiso para esa ruta.

## Dominios

| Dominio | Módulos en `src/pages/` |
|---|---|
| Comercial | quotation, order, sale, credit-note, debit-note, accounts-receivable |
| Compras | purchase-order, purchase-order-batch, purchase, purchase-shipping-guide, accounts-payable |
| Logística | guide, shipping-guide-carrier, carrier, driver, vehicle |
| Inventario y productos | product, category, brand, unit, product-type, product-tag, product-price-category, warehouse, warehouse-product, warehouse-document |
| Producción | production-order, production-document |
| Caja | box, box-shift, box-movement, box-movement-history, box-daily-balance, userboxassignment |
| Personas y seguridad | person, client, supplier, worker, users, type-users, role, permission, menu-group, company, branch |
| RR. HH. | hr-schedule, hr-attendance, hr-justification, hr-vacation, hr-vacation-report, hr-overtime, hr-report |
| Planillas | payroll, payroll-salary, payroll-income, payroll-deduction, payroll-pension-system, payroll-report |
| Analítica | home, dashboard, predictive |

## Despliegue

`vercel.json` reescribe todas las rutas a `/` (SPA).
