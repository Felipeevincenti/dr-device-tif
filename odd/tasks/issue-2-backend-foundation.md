# Issue #2 — Backend foundation
Objective: Implement the open infrastructure issue against `global-spec.md` in an `apps/*` monorepo without changing GitHub remotely.
Branch: `feature/issue-2-infra` (local `dev` fast-forwarded to `main`); delivery: ask-on-risk; runner: pnpm/Jest/PostgreSQL integration.

## Specs

S1. "El entorno levanta localmente con `docker compose up` exponiendo PostgreSQL y la API NestJS saludable (`/health`)." Scope: Docker Compose, backend startup and health endpoint. Check: Compose validation, health unit test and runtime smoke test.
S2. "Todas las entidades, claves primarias UUID, claves foráneas, restricciones `UNIQUE`/`CHECK` (`rating` 1-5) y enums coinciden con el Diccionario de Datos del documento de viabilidad." Scope: seven entities, `certifications_categories`, six `history_*` tables, seven enums and current `global-spec.md` rules, including active-only email/user_name uniqueness and retained account relationships. Check: PostgreSQL schema integration test.
S3. "Las migraciones TypeORM se ejecutan desde cero sin errores y existe un script de seed idempotente para desarrollo." Scope: initial migration and development seed. Check: apply migration on an empty test database and run seed twice.
S4. "El proyecto compila con TypeScript estricto (`pnpm build` / `tsc --noEmit`)." Scope: backend compiler configuration and build. Check: both commands.
S5. "Integration test: levantar PostgreSQL de test, correr migraciones TypeORM desde cero y verificar creación de tablas, enums y constraints." Scope: real database test. Check: Jest integration command using isolated test data.
S6. "Unit test: validar endpoint `/health` y configuración de variables de entorno." Scope: endpoint and environment validation. Check: Jest unit command.
S7. "esto va a ser un mono repo donde va a estar el backend y frontend en carpetas separadas. crea la carpeta backend y move los archivos que sientas necesarios. la carpeta raiz va a ser dr-device-tif y backend y frontend van a existir dentro de una carpeta llamada apps." Scope: root workspace, `apps/backend` and `apps/frontend`, backend runtime files moved under the backend package. Check: workspace install/build/tests and Docker Compose smoke test from repository root.

S8. "ok, implementa esos cambios propuestos, el multistage y el modo watch." Scope: multi-stage backend image with a production runtime and a separate Compose development watch mode. Check: both image targets build, Compose configuration validates, and backend checks remain green.

## Tasks

- [x] T1 (S1, S4, S6): inline — implemented and verified in the backend foundation work unit. Risk: item 5 (dependencies/environment).
- [x] T2 (S2, S5): inline — implemented and verified in the backend foundation work unit. Risk: item 5 (dependencies/environment).
- [x] T3 (S3, S4, S5): inline — implemented and verified in the backend foundation work unit. Risk: item 5 (dependencies/environment).
- [x] T4 (S7, S1-S6): inline — implemented and verified in the backend foundation work unit. Risk: item 5 (dependencies/environment).

- [x] T5 (S8): inline — implemented and verified in the backend foundation work unit. Risk: item 5 (development/runtime environment).

## Log

L1 (2026-12-16): User request verbatim: "ahora que actualizamos los RN y los conflictos, podes iniciar la issue?"
L2 (2026-12-16): User branch decision verbatim: "a la primera, sincronizar dev con main localmente y crear la rama desde dev"
L3 (2026-12-16): `origin/dev` is an ancestor of `main`; local `dev` now points at `main`, and `feature/issue-2-infra` was created from it. Pre-existing edits to `.gitignore`, `AGENTS.md`, `global-spec.md` and `.codegraph/` were preserved. The user-owned `global-spec.md` is untracked and supersedes the old local document name in `AGENTS.md`.
L4 (2026-12-16): Forecast: more than 400 authored changed lines. Delivery strategy is ask-on-risk; no commit, push or remote issue mutation authorized yet. Engram project binding is currently unavailable; mirror pending.
L5 (2026-12-16): Observed RED: unit tests initially failed for missing health/environment implementation; integration test initially failed for missing DataSource and then seed. GREEN: unit tests 5/5, integration tests 5/5, full Jest suite 10/10, `pnpm typecheck`, `pnpm build`, and `docker compose config --quiet` passed. An independent scratch-copy verifier passed S1-S6, including a fresh Docker build, HTTP 200 health response, schema migration, idempotent seed and preservation of technician links. Parent spot-checked `pnpm build` successfully. Test scratch and its dedicated Docker volume were removed.
L6 (2026-12-16): A local PostgreSQL service already occupies host port 5432, so Compose publishes its development database on host port 5433 while the container still listens on 5432. TypeORM migration generation emitted the shared `provider` enum twice; the duplicate create/drop was removed manually before successful integration testing. pnpm dependency build scripts were explicitly denied where optional or nonessential. The development Compose database volume is preserved.
L7 (2026-12-16): No commits or remote issue updates have been made. The pre-existing user edits to `.gitignore`, `AGENTS.md` and untracked `global-spec.md` remain in the working tree; `global-spec.md` must be versioned for a reviewable branch because `AGENTS.md` now points to it. The CodeGraph-generated `.codegraph/` remains untracked and is outside issue scope.
L8 (2026-12-16): User requirement change verbatim: "esto va a ser un mono repo donde va a estar el backend y frontend en carpetas separadas. crea la carpeta backend y move los archivos que sientas necesarios. la carpeta raiz va a ser dr-device-tif y backend y frontend van a existir dentro de una carpeta llamada apps." Reopened T1-T3 verification under T4 because all package, script and Docker paths change. No new commit authorization was given.
L9 (2026-12-16): Moved backend source, tests, manifest, compiler/Jest configs, Dockerfile and `.env.example` under `apps/backend`; created root workspace manifest and `apps/frontend/README.md`. Root `pnpm test:unit` passed 5/5, `pnpm test:integration` passed 5/5, full `pnpm test` passed 10/10, root `pnpm typecheck`, `pnpm build`, and `docker compose config --quiet` passed. An independent fresh scratch-copy verifier passed S1-S7, including Docker build/start, HTTP 200 health, migration and idempotent seed through root scripts. Parent spot-checked root build. Verifier scratch and its dedicated volume were removed. No commits or remote changes were made.

L10 (2026-12-16): User requirement verbatim: "ok, implementa esos cambios propuestos, el multistage y el modo watch." T5 covers the production/runtime image separation and Compose development watch mode. The local feasibility document was previously renamed to `global-spec.md`; no account business rules are changed here.
L11 (2026-12-16): RED: `docker compose -f compose.yaml -f compose.dev.yaml config --quiet` failed before the new override existed. GREEN: both Docker targets built; Compose base/development configs validated; unit tests 5/5, full Jest suite 10/10, build and typecheck passed. Independent isolated verifier observed fresh tmpfs PostgreSQL migration, production and development `/health` 200, and Node watch restart after a changed TypeScript controller was copied into the development container. Compose sync itself was configuration-validated but not exercised end-to-end. All verifier scratch resources were removed. Native review remained unavailable because the working tree contains untracked issue files requiring an intended-untracked selection; no candidate was started.
