# COMPONENTS.md

Componentes compartidos. Antes de crear uno nuevo, busca aquí. Las props completas están en cada archivo.

- `src/components/` — componentes de la app.
- `src/components/ui/` — primitivos shadcn/ui tal como los genera el CLI. **No se editan.**
- `src/components/app/` — extensiones propias. Tienen el mismo nombre que el primitivo; cambia solo el import.

## Extensiones de shadcn

| Importar de | Agrega sobre shadcn |
|---|---|
| `@/components/app/button` | `color`, `tooltip`, variantes `neutral` y `tertiary` |
| `@/components/app/badge` | colores (`green`, `blue-outline`, …), `size`, `tooltip`, `muted` |
| `@/components/app/popover` | `PopoverContent` translúcido, como los menús del preset |
| `@/components/app/sonner` | `Toaster` con posición, colores e íconos |

`Button`, `Badge` y `Popover` se importan siempre desde `components/app`. Para personalizar otro primitivo, crea su extensión ahí en lugar de editar `ui/`. Así `shadcn apply` no borra nada propio.

`lib/utils.ts` y `hooks/use-mobile.ts` también los sobrescribe `shadcn apply`: tienen funciones propias (`parseLocalDate`, `useIsTablet`, …), así que restáuralos desde git después de aplicar.

## Estructura de página

| Componente | Uso |
|---|---|
| `PageWrapper` | Contenedor de listados. `size`: `xl`, `2xl`, `3xl` (por defecto) |
| `FormWrapper` | Contenedor de páginas de formulario. `maxWidth` |
| `TitleComponent` | Título de listado: `title`, `subtitle`, `icon` (nombre de Lucide), `backRoute` |
| `TitleFormComponent` | Título de formulario: `title`, `mode` (`create`, `edit`, `detail`), `icon`, `backRoute` |
| `GroupFormSection` | Sección de formulario con cabecera y grilla: `title`, `icon`, `cols`, `headerExtra` |
| `ActionsWrapper` | Fila de acciones |
| `BackButton` | Volver a una ruta |

## Tablas y listados

| Componente | Uso |
|---|---|
| `DataTable` | Tabla TanStack: `columns`, `data`, `isLoading`, `variant`, `mobileCardRender`, orden y selección de filas. Los `children` son la barra de filtros |
| `DataTablePagination` | `page`, `totalPages`, `onPageChange`, `per_page`, `setPerPage`, `totalData` |
| `FilterWrapper` | Muestra `maxVisible` filtros y manda el resto a un panel "Más filtros" |
| `SearchInput` | Buscador: `value`, `onChange` |
| `ExportButtons` | Excel, PDF y ticket, por `*Endpoint` o por callback `on*Download` |
| `ButtonAction` | Botón de ícono para filas: `icon`, `tooltip`, `color`, `canRender` |
| `ColumnActions` (en `SelectActions.tsx`) | Agrupa las acciones de una fila |

## Campos de formulario (React Hook Form)

Reciben `control` y `name`.

| Componente | Uso |
|---|---|
| `FormInput` | Texto y número: `addonStart`, `addonEnd`, `uppercase`, `required`, `onAfterChange`. Sin `control` funciona como input normal |
| `FormTextArea` | Texto largo |
| `FormSelect` | Lista local (`options: Option[]`): `withValue`, `autoSelectSingle`, `enableCodeSearch` |
| `FormSelectAsync` | Lista remota paginada: `useQueryHook`, `mapOptionFn`, `defaultOption`, `preloadItemId`, `useQueryByIdHook`, `additionalParams` |
| `FormMultiSelectAsync` | Igual, con selección múltiple |
| `SelectSearchForm` | Búsqueda controlada desde fuera (`items`, `onSearch`) |
| `FormSwitch` | Booleano: `text`, `textDescription`, `negate` |
| `DatePickerFormField` | Fecha; `dateFormat` por defecto `yyyy-MM-dd` |
| `RequiredField` | Asterisco de obligatorio |

`Option` es `{ label, value: string, description?, searchCode? }`.

### Selects asíncronos al editar

El valor guardado puede no estar en la primera página. Usa `defaultOption`, o `preloadItemId` junto con `useQueryByIdHook`.

## Controles fuera de formularios (filtros)

| Componente | Uso |
|---|---|
| `SearchableSelect` | Select con búsqueda, controlado por `value` y `onChange` |
| `SearchableSelectAsync` | Igual, contra un hook paginado |
| `DatePicker` | Fecha suelta; muestra `dd/MM/yyyy` |
| `DateRangePickerFilter` | Rango: `dateFrom`, `dateTo`, `onDateChange` |
| `MonthPicker` | Mes en formato `yyyy-MM`, con `min` y `max` |
| `DataTableColumnFilter` | Visibilidad de columnas |

## Modales, paneles y diálogos

| Componente | Uso |
|---|---|
| `GeneralModal` | Modal; pasa a drawer en móvil y tablet. `size` de `md` a `full` |
| `GeneralSheet` | Panel lateral; `footer`, `preventAutoClose` |
| `SimpleDeleteDialog` | Confirmación de borrado. Exporta también `DeleteButton` |
| `ConfirmationDialog` | Confirmación genérica (textos por defecto de "cancelar formulario") |

## Carga, vacío y resumen

`FormSkeleton`, `PageSkeleton`, `TableSkeleton`, `ui/empty`, `EmptyState` (sus textos por defecto hablan de "objetivos": pásalos siempre), `SummaryCard`, `charts/*`.

## Dominio

`payments/PaymentHistory`, `TraceabilityTimeline` (`entityType`, `entityId`), `NotificationPopover`, `AttendanceMarkWidget`.

## Toasts (`src/lib/core.function.ts`)

`successToast`, `errorToast`, `warningToast`, `infoToast`, `loadingToast`, `promiseToast`. Para CRUD usa `SUCCESS_MESSAGE(MODEL, "create" | "edit" | "delete")` y `ERROR_MESSAGE(MODEL, …)`.

## Formato y cálculo

| Función | Archivo | Uso |
|---|---|---|
| `formatCurrency`, `formatNumber` | `lib/formatCurrency.ts` | Montos (locale `es-PE`) |
| `matchCurrency` | `lib/core.function.ts` | `PEN` → `S/`, `USD` → `$` |
| `parseLocalDate`, `formatDateSafe` | `lib/utils.ts` | Fechas sin desfase de zona horaria |
| `formatQuantityWithUnit` | `lib/utils.ts` | Cantidad según unidad |
| `calcItemAmounts`, `roundTo*`, `truncTo2` | `lib/saleCalculations.ts` | Montos de ventas e IGV |
| `requiredStringId`, `requiredNumberId`, etc. | `lib/core.schema.ts` | Validaciones Zod comunes |
| `cn` | `lib/utils.ts` | Combinar clases Tailwind |
