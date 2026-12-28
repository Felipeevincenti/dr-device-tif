# Issue #41 — Refactor de storage según Clean Architecture y migración a ENUM
Branch: `feature/issue-41-storage-refactor` (desde `dev` en `3db4b2d`) | Milestone: `Sprint 1 - Base, Auth, Usuarios y Categorias`
Runner: `pnpm test:unit`, `pnpm test:integration`, `pnpm typecheck`, `pnpm build`

## Specs

- **S1** (`StorageError` en dominio): "Mover `StorageError` desde `apps/api/src/application/use-cases/storage.service.ts` a `apps/api/src/domain/errors/storage.error.ts`, heredando de `DomainError`."
- **S2** (Contratos en `application/interfaces/`): "`apps/api/src/application/use-cases/` no importa `sharp`, `pdf-lib` ni referencias específicas a Cloudinary." Extraer validación binaria detrás de `FileContentValidator` (`FILE_CONTENT_VALIDATOR` `Symbol`) y reemplazar `CloudinaryClient` por `StorageProvider` (`STORAGE_PROVIDER` `Symbol`). Por decisión posterior del usuario, la carpeta se denomina `application/interfaces/` (no `application/ports/`) con archivos `*.interface.ts`; `CloudinaryStorageClient` implementa `StorageProvider` y `StorageModule` inyecta ambos contratos mediante `Symbol` + `useExisting`.
- **S3** (Casos de uso separados): "Separar `upload`, `get` y `delete` en casos de uso independientes" dentro de `apps/api/src/application/use-cases/storage/` (`upload-asset.use-case.ts`, `get-asset-url.use-case.ts`, `delete-asset.use-case.ts`), eliminando `storage.service.ts`.
- **S4** (Migración `ENUM` en `stored_assets`): "Migración reversible (`up`/`down`) convierte `stored_assets.resource_type` y `stored_assets.purpose` a `ENUM`" (`storage_resource_type`: `'image'`, `'raw'`; `storage_purpose`: `'ORDER'`, `'CERTIFICATION'`), actualizando `ck_stored_assets_owner_purpose`, eliminando el `CHECK` redundante `ck_stored_assets_purpose`, validando filas preexistentes incompatibles y actualizando `stored-asset.model.ts`, `stored-asset.entity.ts`, `asset.repository.ts` y `global-spec.md`.
- **S5** (Verificación): "`pnpm typecheck`, `pnpm build`, `pnpm test:unit` y `pnpm test:integration` pasan sin errores." Incluye tests de `schema.spec.ts` y `storage.spec.ts`.

## Tasks

- [x] `T1` | `S1`, `S2`, `S3`, `S4`, `S5` | route: `inline` | Risk: none | Tests RED primero: `storage.spec.ts` (unit + integration), `file-content-validator.spec.ts`, `cloudinary.client.spec.ts`, `global-exception.filter.spec.ts`, `schema.spec.ts` | commit: pendiente
- [x] `T2` | `S1`, `S2`, `S3` | route: `inline` | Risk: item 3 (reemplazo de `StorageService`, movimiento de `StorageError` y renombre `CloudinaryClient` → `StorageProvider`) | Enum `StorageResourceType`, `StorageError` en `domain/errors/`, interfaces en `application/interfaces/`, 3 casos de uso en `application/use-cases/storage/`, `BinaryFileContentValidator`, `CloudinaryStorageClient`, `StorageModule` y borrado de `storage.service.ts` | commit: pendiente
- [x] `T3` | `S4`, `S5` | route: `inline` | Risk: item 1 (migración de esquema `stored_assets`: `text` → `ENUM`) | Migración reversible `1797431113137-StoredAssetsEnums.ts`, `stored-asset.model.ts`, `stored-asset.entity.ts`, `asset.repository.ts` y `global-spec.md` | commit: pendiente
- [x] `T4` | `S1`-`S5` | route: `delegated` (independent read-only verifier) | Risk: items 1, 3 | Verificación independiente: PASS en los 6 criterios, 0 blockers, 4 nits no bloqueantes | commit: N/A
- [x] `T5` | `S2`, `S5` | route: `inline` | Risk: none | Renombre `application/ports/` → `application/interfaces/` (`*.interface.ts`) e imports actualizados; `typecheck`, `build`, `test:unit` (10/10, 56/56) y `storage.spec.ts` (1/1) en verde | commit: pendiente

## Log

- **L1** (2026-12-28): Issue #41 creada en `github.com/Felipeevincenti/dr-device-tif` con formulario `task.yml`, milestone `Sprint 1 - Base, Auth, Usuarios y Categorias` (`#1`). Solicitud verbatim: `Bien vamos con la implementación`.
- **L2** (2026-12-28): Solicitud verbatim: `okay, lo que si, ordena todo en carpetas en use-cases`. Los tres casos de uso se movieron a `apps/api/src/application/use-cases/storage/`.
- **L3** (2026-12-28): Verificación completa tras reordenar en `use-cases/storage/`: `pnpm typecheck` PASS, `pnpm build` PASS, `pnpm test:unit` PASS (10/10 suites, 56/56 tests), `pnpm test:integration` PASS (3/3 suites, 14/14 tests).
- **L4** (2026-12-28): Verificador independiente read-only: **PASS**, 0 blockers. Nits no bloqueantes registrados:
  1. Falta test negativo en `schema.spec.ts` para `StoredAssetsEnums.up()` ante filas inválidas preexistentes.
  2. Guard preexistente `!uploaded.secureUrl.startsWith('https://')` en `upload-asset.use-case.ts` lanzaría `TypeError` si un provider devolviera un valor no string.
  3. `NOT IN (...)` en la migración asume columnas `NOT NULL` (garantizado por `StoredAssets1797431113135`).
  4. `pnpm-lock.yaml` figura modificado en `git status` por LF/CRLF (0 líneas de diff real; excluir de commits).
- **L5** (2026-12-28): Decisión verbatim: `intefaces usa`. Se renombró `application/ports/` → `application/interfaces/` con sufijo `*.interface.ts` por preferencia de terminología Clean Architecture sobre Hexagonal. Verificado: `pnpm typecheck` PASS, `pnpm build` PASS, `pnpm test:unit` PASS (10/10, 56/56), `test/integration/storage.spec.ts` PASS (1/1).
- **L6** (2026-12-28): Solicitud verbatim: `registrala en taks odd`. Creado este documento y su espejo en Engram. Commits aún pendientes de confirmación (`refactor(db)` + `refactor(storage)`).
