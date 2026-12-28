# Dr. Device Web (`@dr-device/web`)

Aplicación Frontend de **Dr. Device** construida con Next.js, TypeScript, Tailwind CSS v4, componentes propios, TanStack Query, React Hook Form y React Toastify.

## Requisitos y ejecución local

El servidor de desarrollo corre en el puerto **`3001`** para convivir con `@dr-device/api` (`3000`) y coincidir con `FRONTEND_URL=http://localhost:3001` en `compose.yaml`.

```bash
pnpm install
pnpm web:dev
```

## Scripts disponibles

- `pnpm web:dev` — Levanta Next.js en `http://localhost:3001`.
- `pnpm web:build` — Compila la aplicación para producción.
- `pnpm web:typecheck` — Ejecuta `tsc --noEmit` en modo estricto.
- `pnpm web:lint` — Ejecuta ESLint con reglas Next.js y TypeScript (`no-explicit-any`).
- `pnpm web:test` — Ejecuta pruebas unitarias y de componentes con Vitest y Testing Library.
- `pnpm web:test:e2e` — Ejecuta pruebas E2E con Playwright.

## Estructura (`src/`)

- `app/` — Rutas de Next.js App Router, `layout.tsx` y `globals.css`.
- `components/` — Componentes presentacionales puros (`layout/` y primitivas propias en `ui/`).
- `hooks/` — Custom hooks de estado, TanStack Query, navegación por rol, notificaciones y formularios.
- `providers/` — Providers globales (`QueryClientProvider`, `ToastContainer`).
- `services/` — Cliente HTTP tipado, manejo de `ApiErrorResponse` y registro de handlers mockeados.
- `types/` y `enums/` — Contratos DTO alineados con `@dr-device/api` y enumeraciones de dominio (un archivo por enum).
