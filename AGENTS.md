# AGENTS.md — Dr. Device

Guía técnica concisa para agentes y colaboradores del repositorio **Dr. Device**.

---

## 1. Introducción

**Dr. Device** es una plataforma digital tipo *marketplace* que conecta **Clientes** con dispositivos electrónicos averiados y **Técnicos** especializados para gestionar diagnósticos, presupuestos y reparaciones de principio a fin.

**Alcance general del sistema:**
- **Usuarios y roles (`ROLE`)**: `CUSTOMER`, `TECHNICIAN`, `SUPERVISOR` y `ADMINISTRATOR` (una misma cuenta puede combinar roles; baja lógica con ventana de reactivación de 30 días).
- **Categorías y certificaciones**: los técnicos acreditan su formación con adjuntos y los supervisores aprueban o rechazan cada certificación para habilitar categorías de trabajo.
- **Órdenes y ofertas**: los clientes publican órdenes con imágenes; los técnicos habilitados con cuenta de cobro activa envían ofertas; el cliente compara reputación/precio y acepta una propuesta.
- **Cuentas de cobro, pagos y calificaciones**: vinculación OAuth con Mercado Pago, pago al finalizar la reparación (`READY_TO_PAY` → `COMPLETED` vía webhook/conciliación) y calificación 1–5 con reseña.
- **Auditoría**: registro histórico automático (`history_*`) de altas, modificaciones y bajas en entidades críticas.

---

## 2. Stack

- **Backend**: NestJS, TypeScript, PostgreSQL, TypeORM, `better-auth`.
- **Frontend**: Next.js, React, TypeScript, TanStack Query, React Hook Form, React Toastify.
- **Servicios e infraestructura**: Docker, pnpm, Cloudinary (imágenes y adjuntos), Mercado Pago (OAuth y pasarela de pagos).
- **Testing**: Jest / Supertest (Backend), Vitest / Testing Library (Frontend), Playwright (E2E).
- *Nota*: Pueden incorporarse librerías complementarias puntuales (por ejemplo `class-validator`, `class-transformer` o utilidades de cifrado/fechas) cuando resuelvan una necesidad concreta sin duplicar capacidades existentes.

---

## 3. Arquitectura (Clean Architecture + SOLID)

El proyecto sigue **Clean Architecture** y **principios SOLID**, priorizando el **Principio de Responsabilidad Única (SRP)** y la **Inversión de Dependencias (DIP)**: el dominio no depende de frameworks, ORMs ni clientes HTTP externos.

### Backend (NestJS)
- `domain/`:
  - `entities/`: entidades ricas de negocio puras (sin frameworks ni ORM).
  - `enums/`: un archivo `*.enum.ts` por enum (**sin** `index.ts`).
  - `repositories/`: `BaseRepository<TDomain, TId>` y contratos específicos (`interface` + token `Symbol`).
  - `errors/`: clase base `DomainError` con categorías semánticas (sin códigos HTTP); subclases `<Entidad>Error` (ej. `UserError`, `StorageError`, sin redundar `Domain`).
- `application/`: `dtos/`, `services/` y `use-cases/` (orquestación de casos de uso `CU-xx`).
- `infrastructure/`: `config/`, `database/`, `persistence/typeorm/models/` (`*.model.ts`), `persistence/typeorm/repositories/` (`BaseTypeOrmRepository` e implementaciones sin sufijo `.impl`), `services/` (adaptadores externos como Cloudinary o `better-auth`).
- `presentation/http/`: `controllers/`, `decorators/`, `guards/`, `filters/` (`GlobalExceptionFilter`), `contracts/` (`ApiErrorResponse`, `PaginatedResponse<T>`), `modules/`.

> **Convención DI en NestJS:** definir contratos con **`interface` + token `Symbol` + `@Inject(TOKEN)`** (evitar `abstract class` como token y *magic strings*).

### Frontend (Next.js)
- `components/`: componentes presentacionales puros; reciben datos y callbacks por props.
- `hooks/`: custom hooks que encapsulan estado, TanStack Query (`useQuery` / `useMutation`) y lógica de formularios (React Hook Form).
- `services/`: funciones HTTP tipadas y contratos DTO hacia la API.
- `types/` y `enums/`: tipos de dominio, interfaces y enumeraciones compartidas.

> **Regla de separación (ejemplo clave):** No realices peticiones HTTP ni lógica de estado complejo dentro de componentes de interfaz (por ejemplo, nunca llames `fetch` o `useQuery` directo en `Navbar`). Extrae esa lógica a un hook (`useCurrentUser`, `useAuthActions`) y deja el componente enfocado en renderizar.

---

## 4. Buenas prácticas

- **Cero `any` por defecto**: evita el tipo `any` (explícito o implícito). Cuando desconozcas la forma de un dato externo, utiliza `unknown` y aplica *type guards*, DTOs validados (`class-validator`) o narrowing explícito. `any` queda reservado únicamente como último recurso, acompañado de un comentario que justifique por qué no pudo tiparse.
- **Usar `enum` para opciones cerradas**: ante múltiples estados, roles o variantes fijas, define un `enum` de TypeScript alineado al DER en lugar de usar *magic strings* (`ROLE`, `STATUS_ORDER`, `STATUS_OFFERS`, `STATUS_CERTIFICATIONS`, `STATUS_PAYMENTS`, `STATUS_PROVIDER_ACCOUNTS`, `PROVIDER`).
- **Contrato REST directo**: devolver el recurso directo en `200`/`201` (sin envelope `{ success, data }`), `PaginatedResponse<T>` (`{ data, meta: { page, limit, total, totalPages } }`) en listados paginados, y `ApiErrorResponse` (`statusCode`, `code`, `message`, `details?`, `path`, `timestamp`) para todo error `4xx`/`5xx` (generado por `GlobalExceptionFilter` usando `instanceof DomainError`, y alineado también en rutas fuera de NestJS como `/api/auth/*`).
- **Idioma y nombres en HTTP**: código, archivos, identificadores y códigos de error (`code`) en **inglés**; campos de entrada HTTP en **`snake_case` minúscula** alineados a [global-spec.md](./global-spec.md); mensajes públicos (`message`) en **español neutral**.
- **Funciones pequeñas y sin duplicación**: extrae validaciones compartidas, reglas de transición y mapeos en helpers/servicios reutilizables.
- **Seguridad y auditoría**: jamás expongas `password`, `access_token` ni `refresh_token` en respuestas HTTP, logs ni tablas `history_*` (`RN-27`).

---

## 5. TDD (Test-Driven Development)

Todo desarrollo funcional o corrección debe respetar el ciclo **Red → Green → Refactor**:
1. **Red**: escribir primero la prueba que falla describiendo el comportamiento del caso de uso (`CU-xx`) y sus reglas de negocio (`RN-xx`) o el bug a corregir.
2. **Green**: implementar el código mínimo y limpio necesario para que el test pase.
3. **Refactor**: mejorar estructura, nombres y abstracciones manteniendo toda la suite en verde.

**Criterio por capa:**
- **Backend**: unit tests sobre reglas de dominio/casos de uso + tests de integración/E2E de endpoints.
- **Frontend**: unit/component tests con servicios mockeados validando formularios, estados y permisos visuales.
- **E2E**: flujos críticos completos con Playwright al cierre de cada etapa.

---

## 6. Flujo de trabajo

- **Fuente de verdad funcional**: consultar [global-spec.md](./global-spec.md) para validar diccionario de datos, `CU-01`–`CU-68` y `RN-01`–`RN-44` antes de implementar.
- **Gestión en GitHub**: trabajar por Sprints de 15 días en el tablero del repositorio, respetando dependencias (`blocked-by`), criterios de aceptación y checklist de tests de cada issue.
- **Git Flow**: usar `main` para versiones estables/producción y `dev` como rama de integración; cada issue se desarrolla en ramas `feature/*` o `fix/*` creadas desde `dev` (con PR hacia `dev`), y los despliegues/correcciones urgentes pasan por `release/*` o `hotfix/*` integrando en `main` y `dev`.
- **Pull Requests (PRs)**: toda PR debe indicar explícitamente en su descripción qué issue cierra utilizando una palabra clave de GitHub (por ejemplo, `Closes #<número>` o `Fixes #<número>`), para vincular el cambio al tablero y cerrar la issue automáticamente al hacer merge.
- **Versionado (`package.json`)**: mantener el versionado semántico `X.Y.Z` (`MAJOR.MINOR.PATCH`: `X` cambios incompatibles, `Y` nuevas funcionalidades retrocompatibles, `Z` correcciones) tanto en el campo `version` de cada `package.json` (actualizado en `release/*` y `hotfix/*`) como fijando versiones exactas `X.Y.Z` (sin prefijos `^` ni `~`) en las dependencias para asegurar entornos reproducibles junto con `pnpm-lock.yaml`.
- **Commits**: usar **Conventional Commits en español** (`feat`, `fix`, `refactor`, `test`, `docs`, `style`, `chore`), siguiendo el flujo de [smart-commit](./.agents/skills/smart-commit/SKILL.md) y sin agregar líneas de atribución automática de IA.
