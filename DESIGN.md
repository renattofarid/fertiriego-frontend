# DESIGN.md

Lo que el código hace hoy. Los tokens viven en `src/index.css` (Tailwind 4, sin `tailwind.config`). shadcn/ui usa el preset `b7BFcVLrG`: estilo `radix-nova`, base `mist`, íconos Lucide (`components.json`). Sobre el preset se mantienen el `primary` y los fondos oscuros anteriores.

## Color

Usa tokens semánticos, no valores fijos.

| Token | Uso |
|---|---|
| `primary` | Verde de marca, `oklch(0.6493 0.184 133)`: acciones principales, títulos, foco |
| `background`, `foreground` | Fondo y texto |
| `card`, `popover`, `modal` | Superficies (`modal` está mapeado, pero sin valor definido) |
| `muted`, `muted-foreground` | Fondos suaves y texto secundario |
| `destructive` | Borrar y errores |
| `border`, `input`, `ring` | Bordes y foco |
| `sidebar-*` | Menú lateral: claro en tema claro, oscuro en tema oscuro |
| `chart-1` … `chart-5` | Gráficos (escala de verdes; el preset los trae grises: restáuralos si vuelves a aplicarlo) |

### Modo oscuro

Se activa con la clase `.dark` (`ThemeProvider`, por defecto el del sistema). Todo cambio visual debe revisarse en claro y oscuro.

## Tipografía

Poppins (`@fontsource/poppins`, pesos 100–900, importados en `main.tsx`) como `--font-sans` en `index.css`. El preset trae Inter: si vuelves a aplicarlo, restaura Poppins.

| Elemento | Clases habituales |
|---|---|
| Título de página | `md:text-xl font-bold text-primary` |
| Subtítulo | `text-xs md:text-sm text-muted-foreground` |
| Título de sección | `text-sm md:text-base font-semibold` |
| Códigos | `font-mono` |

## Forma y espaciado

- Radio base `--radius: 0.625rem`.
- Separación entre bloques: `space-y-4` o `space-y-6`; dentro de grillas, `gap-3` o `gap-4`.
- Ícono de título: fondo `bg-primary`, texto blanco, `rounded-md p-2`, `size-5`.

## Layout

`SidebarProvider` → menú lateral colapsable + cabecera de `h-16` + contenido con `p-2`.

## Responsive

- Móvil `< 768px`, tablet `< 1024px` (`useIsMobile`, `useIsTablet`).
- Breakpoint extra `3xl` = 1920px.
- `DataTable` oculta la tabla en móvil y muestra tarjetas (`mobileCardRender`).
- `GeneralModal` y `GeneralSheet` se vuelven drawer en pantallas chicas.

**Menús sólidos, sin translúcido.** `components.json` usa `menuColor: "default"`. El preset trae `default-translucent`; si vuelves a aplicarlo, regrésalo a `default`.

## Botones (`app/button`)

- **`variant`:** `default`, `destructive`, `outline`, `secondary`, `ghost`, `link`, `neutral`, `tertiary`.
- **`color`:** `primary`, `muted` y la paleta de Tailwind (`red`, `blue`, `emerald`, …).
- **`size`:** `default`, `xs`, `sm`, `lg`, `icon`, `icon-xs`, `icon-sm`, `icon-lg`.
- **`tooltip`:** texto de ayuda integrado.

Convenciones: guardar usa `default`; cancelar usa `neutral`; acciones de fila usan `outline` + `icon`.

## Movimiento

`.dash-rise` (entrada escalonada del dashboard) respeta `prefers-reduced-motion`. Haz lo mismo con animaciones nuevas.

## Inconsistencias conocidas

- `tertiary` y `quaternary` están comentados en `index.css`: clases como `bg-quaternary` en `header` no pintan nada.
- `color="primary"` en botones se ve **azul** en modo oscuro, no verde.
- `src/App.css` es de la plantilla de Vite y no se importa.
- Los diálogos de shadcn miden `sm` por defecto. Para agrandar uno usa `sm:max-w-*`, no `max-w-*`.
