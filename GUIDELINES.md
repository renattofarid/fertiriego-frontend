# GUIDELINES.md

> **Borrador para revisar.** Las convenciones salen del código actual; lo marcado como *(propuesta)* aún no es un acuerdo del equipo.

## Nombres

| Qué | Cómo |
|---|---|
| Carpeta de módulo | `kebab-case`, en inglés |
| Componente | `PascalCase.tsx` |
| Archivos de `lib` | `<modulo>.actions.ts`, `.hook.ts`, `.store.ts`, `.interface.ts`, `.schema.ts` |
| Constante de módulo | `MAYUSCULAS` (`BRAND`) |
| Rutas de la URL | En español (`/pedidos/agregar`) |
| Campos del backend | Tal cual llegan (`snake_case`) |

## TypeScript

- `strict`, sin variables ni parámetros sin usar.
- `verbatimModuleSyntax`: importa tipos con `import type`.
- `erasableSyntaxOnly`: no uses `enum` ni `namespace`.
- *(propuesta)* No agregar `any` nuevos.

## React

- Importa `Button` y `Badge` desde `components/app`, no desde `components/ui`.
- No llames hooks dentro de condicionales ni de callbacks `render`. Hay código que lo hace (`BrandModal`, `FormSelect`): **no lo copies**.
- Zod: no uses `.partial()` ni `.extend()` sobre un esquema con `refine`/`superRefine`; falla al cargar la app y el build no lo detecta. Parte del objeto base (ver `person.schema.ts`).
- Al cambiar un filtro, vuelve a `page = 1`.
- *(propuesta)* Para datos del servidor en código nuevo, usar React Query (`useQuery`, `useMutation`) en lugar de ampliar stores de Zustand.
- *(propuesta)* Tras crear, editar o borrar, usar `queryClient.invalidateQueries({ queryKey: [X.QUERY_KEY] })`, como `useBajaOrder`. Un `refetch` de un hook llamado con otros parámetros no actualiza la lista visible.

## Formularios

- React Hook Form con `zodResolver`; el esquema va en `lib/<modulo>.schema.ts`.
- Usa los campos compartidos (ver [COMPONENTS.md](COMPONENTS.md)).
- El botón de guardar se deshabilita mientras envía y muestra el estado.
- Mensajes de validación en español.

## Errores

```ts
try {
  await deleteBrand(id);
  successToast(SUCCESS_MESSAGE(MODEL, "delete"));
} catch (error: any) {
  errorToast(
    error.response?.data?.message ?? error.response?.data?.error,
    ERROR_MESSAGE(MODEL, "delete"),
  );
}
```

Usa `?.`: si no hay respuesta (red caída), `error.response` es `undefined`. No captures el 401; lo maneja el interceptor.

## Fechas, montos y cantidades

- **Fechas `yyyy-MM-dd`:** usa `parseLocalDate` o `formatDateSafe`. `new Date("2026-11-09")` se lee como UTC y en Perú muestra el día anterior.
- **Montos:** `formatCurrency` / `formatNumber`; no concatenes `toFixed` en la vista.
- **Cálculos de ventas:** usa `saleCalculations.ts`. No cambies redondeos o truncamientos sin confirmarlo: afectan totales, IGV y cuotas.

## Tamaño de archivos *(propuesta)*

Varios formularios superan las 800 líneas (`SaleForm` y `PurchaseForm` pasan de 2000). Al agregar funciones ahí, extrae la sección nueva a su propio componente.

## Antes de dar por terminado

1. `npm run build` sin errores.
2. ESLint sobre los archivos tocados: `npx eslint <archivos>`.
3. Probar la pantalla en el navegador, en móvil y en modo oscuro si hubo cambios visuales.
4. Actualizar la documentación si cambió un patrón.

## Git *(propuesta)*

- Commits que digan qué cambió y dónde (`pedidos: agrega N° de OC`), en vez de "cambios" o "editar".
- No subir `.env`.

## Deuda conocida

A la fecha de este documento (diciembre 2026):

- `tsc -b` pasa sin errores.
- `npm run lint` reporta unos 930 problemas. Los principales: `no-explicit-any` (~660), `exhaustive-deps` (~120), variables sin usar (~110) y `rules-of-hooks` (21).
- No hay tests.
- `README.md` sigue siendo el de la plantilla de Vite.
