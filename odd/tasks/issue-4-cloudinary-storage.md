# Issue #4 Cloudinary storage
Branch: `feature/issue-4-cloudinary`; delivery: three local commits approved by user, no push or PR.
Runner: `pnpm test:unit`, `pnpm test:integration`, `pnpm typecheck`, `pnpm build`.

## Specs
S1. Implement shared Cloudinary upload and deletion for orders and certifications, with credentials from environment variables and controlled provider errors. Source: issue #4.
S2. Validate MIME and actual content before upload: JPEG, PNG, WebP for orders, plus PDF for certifications; maximum 10 MiB per file. Source: issue #4 and user decision "lo recomendado".
S3. Persist Cloudinary-generated `asset_id`, not application UUID or URL, as the reference. Source: user correction "No, UUID no, eso me habia confundido, usemos el ID que genera cloudinary." No existing file data requires backfill: "no hay ningun dato, asi que podes hacer el cambio".
S4. Provide unit tests for validation and SDK errors, plus integration tests with mocked Cloudinary. Source: issue #4.

## Tasks
T1 [S1-S2,S4] inline complete: storage adapter and validation; RED (missing module), GREEN (unit tests); commit HEAD (`feat(storage): integra Cloudinary y valida archivos`).
T2 [S3-S4] inline complete: persistence migration; PostgreSQL integration 7/7 passed; risk item 1; commit 283b9c4, native review approved and acknowledged.
T3 [S1-S4] inline complete: configuration/docs; unit 16/16, integration 7/7, typecheck and build passed; commit HEAD (`feat(storage): integra Cloudinary y valida archivos`).

## Log
L1 2026-12-17: "analiza la issue #4 mediante gh y arma un plan para luego implementarlo."
L2 2026-12-17: "lo recomendado"
L3 2026-12-17: "si, pero me confundi, utilicemos ID."
L4 2026-12-17: "no hay ningun dato, asi que podes hacer el cambio"
L5 2026-12-17: "No, UUID no, eso me habia confundido, usemos el ID que genera cloudinary."
L6 2026-12-17: "implementa el plan"
L7 2026-12-17: "me habia faltado hacer el pull de dev, fijate de nuevo ahora, crea la rama para esta issue desde dev"
L8 2026-12-17: `dev` at 8bf5fcf contains backend; feature branch created. Engram mirror unavailable: resolved project key is not backed by store.
L9 2026-12-17: Cloudinary 2.12.0 added with exact version. Unit tests 15/15 and mocked StorageModule integration pass. TypeScript typecheck and build pass. Schema integration fails before tests because Docker Desktop Linux engine is not running. Independent verifier found no demonstrated blocker; PostgreSQL proof remains unavailable.
L10 2026-12-17: User started Docker Desktop. Full integration suite rerun with authorized Docker access: 6/6 passed, including PostgreSQL migration checks. No commit or push performed.
L11 2026-12-17: Native RDD assessment reports high risk (schema item 1) but cannot assess untracked files until provider-bound intended-untracked selection is supplied. STATUS returned a collection slot, not START; no review consent or review was executed.
L12 2026-12-17: Initial whole-workspace review found truncated-file validation bug. Corrected with sharp/pdf-lib and valid fixtures; 16 unit and 6 integration tests passed. The native correction exceeded its 200-line budget because the lockfile gained 380 lines. User approved three local commits; original review was abandoned. Dependency commit 273ce45 received approved, acknowledged native review.
L13 2026-12-17: Schema commit 283b9c4 received approved, acknowledged native review after one correction. RED/GREEN PostgreSQL test verifies upgrade refuses to discard populated legacy image references; integration suite now 7/7. No push or PR.
