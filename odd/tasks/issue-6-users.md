# Issue #6 — Perfil, cambio de contraseña, baja lógica e inactivación a los 30 días (`CU-05`, `CU-06`, `CU-07`, `CU-10`)
Branch: `feature/issue-6-users` (desde `dev` en `ebf0548`) | Milestone: `Sprint 1 - Base, Auth, Usuarios y Categorias` | Delivery: `single-pr` con commits separados (forecast: ~1200-1500 líneas, mayormente tests)
Runners: `pnpm typecheck`, `pnpm build`, `pnpm test:unit`, `pnpm test:integration`, `pnpm test:e2e`

## Specs

- **S1** (Cierre de `/api/auth/update-user`): la ruta nativa de `better-auth` permite enviar `role` (`input: true` en `auth.factory.ts`). Debe quedar deshabilitada: `POST /api/auth/update-user` -> `404` y ningún dato del usuario cambia. El resto de `/api/auth/*` no cambia.
- **S2** (`CU-05` / `RN-42`): "CU-05 / RN-42: Permite actualizar `name`, `last_name`, `user_name`, `email` y `phone` validando unicidad de `email` y `user_name`."
  - `GET /api/users/me` -> `200` con `{ id, name, lastName, userName, email, phone, role, emailVerified }`; `401` sin sesión.
  - `PATCH /api/users/me` (parcial, entrada `snake_case`) -> `200` con el perfil; `400` datos inválidos o sin campos editables; `409` si `email` o `user_name` pertenecen a otra cuenta con `is_active = TRUE` (incluidas las dadas de baja hace menos de 30 días). `phone` vacío o `null` lo limpia. `role` no es editable.
  - Supuesto: si cambia `email`, `emailVerified` vuelve a `false`.
  - Decisión del usuario (L10): cambiar `email` exige `current_password` -> `400 CURRENT_PASSWORD_REQUIRED` si falta y `400 INVALID_PASSWORD` si no coincide.
  - Supuesto: un campo desconocido o no editable (`role`, `lastName`) responde `400 NON_EDITABLE_PROFILE_FIELD` en lugar de ignorarse.
- **S3** (`CU-06`): "CU-06: Rechaza el cambio de contraseña si la contraseña actual no coincide." `POST /api/auth/change-password` con `current_password` y `new_password` (8 a 16 caracteres) -> `200 { status: true }`; `400 INVALID_PASSWORD` si la actual no coincide; `401` sin sesión. Cierra las demás sesiones, renueva la cookie actual y no devuelve el token.
- **S4** (`CU-07` / `RN-14`, `RN-31`, `RN-36`):
  - "CU-07 / RN-36: Bloquea la baja lógica si el usuario tiene órdenes en `IN_PROGRESS`, `WORKING` o `READY_TO_PAY` (como cliente o técnico asignado)." -> `409` sin modificar datos.
  - "CU-07 / RN-14: Al darse de baja marca `deleted_at`; si es cliente pasa sus órdenes `SEARCHING`/`PENDING` y las ofertas asociadas a `CANCELED`; si es técnico pasa sus ofertas `PENDING`/`DISCARDED` a `CANCELED` y desvincula su `ProviderAccount`."
  - `RN-31`: una orden ajena `PENDING` que queda sin ofertas `PENDING` "vuelve a SEARCHING".
  - `DELETE /api/users/me` -> `204`, en una única transacción, y cierra todas las sesiones. Desvincular = `DISCONNECTED` con tokens y vencimiento en `NULL`. Las ofertas `REVOKED` se conservan.
- **S5** (`CU-10` / `RN-35`): "CU-10 / RN-35: La tarea programada establece `is_active = FALSE` en cada cuenta con más de 30 días de baja, en una transacción independiente. No elimina registros ni anula claves foráneas; las cuentas reactivadas no se modifican." Ejecución diaria a las 03:00 (`America/Argentina/Buenos_Aires`). Un error en una cuenta no detiene a las demás.
- **S6** (Calidad): TDD (`RED -> GREEN -> REFACTOR`), sin `any`, límites de Clean Architecture y todas las suites en verde. Tests requeridos por la issue:
  - "Unit tests: cascada de baja lógica (RN-14), bloqueo por órdenes activas (RN-36) e inactivación transaccional (RN-35)."
  - "E2E API tests: perfil, cambio de contraseña, baja lógica con/sin trabajos activos y ejecución controlada de la tarea de inactivación."
  - Fuera de alcance: `history_*` (`RN-10`, issue #13), pantallas (issue #10) y administración de usuarios (issue #7).

## Tasks

- [x] `T1` | `S1`, `S6` | route: `inline` | Risk: item 2 (seguridad: escalada de rol) | `auth.factory.ts`, `users.e2e.spec.ts` | commit: `1a94e59`
- [x] `T2` | `S2`, `S6` | route: `inline` | Risk: item 3 (`UserError` compartido con auth) | errores, entidad, repositorio, casos de uso, controller y módulo de usuarios | commit: `fc92c82`
- [x] `T3` | `S3`, `S6` | route: `inline` | Risk: item 2 (seguridad: contraseñas y sesiones) | `auth.factory.ts` | commit: `b88dfec`
- [x] `T4` | `S4`, `S6` | route: `inline` | Risk: item 4 (concurrencia y transacción) | puerto y repositorio de ciclo de vida, caso de uso y endpoint de baja | commit: `9064474`
- [x] `T5` | `S5`, `S6` | route: `inline` | Risk: item 5 (dependencia `@nestjs/schedule`) | caso de uso de inactivación y tarea programada | commit: `7a2be4e`
- [x] `T6` | `S1`-`S6` | route: `inline` + verificador independiente | Risk: items 2, 4, 5 | `README.md`, suite completa y verificación | commits: `c2e756a`, `0347549`, `61e8b0e`

## Log

- **L1** (2026-12-29): Solicitud original verbatim: `"vamos a hacer la issue #6, feat(users): implementar perfil, cambio de contraseña, baja lógica y cron de purga 30d, fijate si la encontras, no toques codigo. Quiero que a medida que la vayamos haciendo, vayas explicandome brevemente y sencillamente para que yo vaya entendiendo que haces, ya que corresponde a un trabajo grupal y al finalizarlo tenemos que exponer nuestras partes. Cuando la  encuentres y localices, avisame y arrancamos."` Luego: `"ok, segui el metodo de gentle-ai, con odd, fijate en la raiz del proyecto como vienen trabajando los chicos, creando el .md para esa issue."`
- **L2** (2026-12-29): La issue pedía eliminar físicamente las cuentas y `RN-35` de `global-spec.md` indica conservarlas con `is_active = FALSE`. El usuario confirmó seguir la spec y se actualizó la issue #6 en GitHub.
- **L3** (2026-12-29): Hallazgos de la exploración: (1) `/api/auth/update-user` acepta `role`; (2) `RN-31` exige devolver a `SEARCHING` las órdenes que quedan sin ofertas `PENDING`. Plan aprobado por el usuario. Copia en Engram pendiente: herramientas no disponibles en la sesión.
- **L4** (2026-12-29): `T1` completada (`1a94e59`). RED: el test recibió `200` y el rol pasó a `ADMINISTRATOR`. GREEN: `pnpm typecheck` PASS y `pnpm test` 17/17 suites, 145/145 tests. Review nativa (riesgo y confiabilidad): aprobada y confirmada, 0 bloqueantes, 1 sugerencia (`R3-001`: restaurar variables de entorno en el test sin dejar el texto `"undefined"`), se corrige al ampliar el archivo en `T2`.
- **L5** (2026-12-29): A pedido del usuario, `T1` se entrega aparte: rama `fix/issue-6-role-escalation` (desde `origin/dev`), PR #47 hacia `dev` con `Refs #6`. `pnpm build` PASS. PR #47 mergeado el 2026-12-29 (`32c07c1`); `feature/issue-6-users` actualizada a ese commit.
- **L6** (2026-12-29): Punto de retoma antes de limpiar el contexto. Siguiente tarea: `T2`, sin código escrito todavía.
  - Detalle de diseño de cada tarea (endpoints, archivos, reglas): plan aprobado en `C:\Users\maxi\.claude\plans\ok-segui-el-metodo-bubbly-hopper-of-580d51ef-e719-4870-9bca-e68571972f6d.md`.
  - Forma de trabajo pedida: explicar cada tarea de forma breve y sencilla (el usuario la expone) y preguntar antes de pasar a la siguiente.
  - Commits en español sin atribución de IA; push y PR solo con confirmación. `avisos-equipo-issue-6.md` no se commitea.
  - En `T2`, además: corregir `R3-001` en `users.e2e.spec.ts`.
- **L7** (2026-12-30): `T2` completada (`fc92c82`). RED: 11 tests de perfil fallaron (las rutas no existían) y pasó el de `T1`. GREEN: `pnpm typecheck` PASS, `pnpm build` PASS y `pnpm test` 18/18 suites, 158/158 tests. `R3-001` corregido. `Risk: item 3` (`UserError` compartido con auth).
  - `USER_HAS_ACTIVE_JOBS` se agrega en `T4`, junto con su uso.
  - Review nativa: riesgo `medium`, `under_budget` (479 líneas); queda pendiente en el tramo desde `32c07c1`. Verificador independiente en `T6`. Prueba manual con la API levantada: pendiente (`T6`).
  - Siguiente: `T3` (cambio de contraseña), a confirmar con el usuario.
- **L8** (2026-12-30): `T3` completada (`b88dfec`). RED: 4 de 8 tests de contraseña fallaron contra la ruta nativa; GREEN: 8/8, `pnpm typecheck` y `pnpm build` PASS, `pnpm test` 18/18 suites, 166/166 tests. `Risk: item 2`.
  - Review nativa de `T2` + `T3` juntas (desde `32c07c1`, linaje `review-33a49def94ff1f05`, riesgo `high`, 614 líneas): esperando la decisión del usuario.
- **L9** (2026-12-30): Review nativa de `T2` + `T3` (`review-33a49def94ff1f05`, concedida por el usuario): aprobada y confirmada, 0 bloqueantes, 2 advertencias informativas. `R1-001`: `PATCH /api/users/me` permite cambiar el `email` sin pedir la contraseña actual (con una sesión robada se podría tomar la cuenta vía recuperación); la issue no lo pide, queda como decisión de producto. `R3-001`: `change-password` ya no acepta `camelCase`; es intencional (`S3`). Siguiente: `T4`, a confirmar.
- **L10** (2026-12-30): Sobre `R1-001` el usuario pidió verbatim: "implementa, yo anoto lo de la issue #10, y le aviso a los chicos lo del nuevo mail." Commit `f198221`. RED: 5 tests; GREEN: `pnpm typecheck` y `pnpm build` PASS, `pnpm test` 168/168. `Risk: item 2`, `item 3` (contrato de `PATCH`). No verifica la propiedad del email nuevo (no hay envío de correos).
- **L11** (2026-12-30): Review nativa de `f198221` (`review-a3e5e18c756978cf`): aprobada y confirmada, 0 bloqueantes. Pendiente como decisión: la verificación de contraseña del `PATCH` no tiene límite de intentos. Las cuentas sin contraseña no existen hoy (solo email y contraseña). El email sin cambios ya está cubierto sin `current_password`. Siguiente: `T4`.
- **L12** (2026-12-30): `T4` completada (`9064474`). RED: 10 tests de baja con `404`. GREEN: `pnpm typecheck` y `pnpm build` PASS, `pnpm test` 19/19 suites, 185/185 tests (incluye rollback ante una falla en el último paso). `Risk: item 4`. Review nativa: riesgo `medium`, `under_budget` (518 líneas), pendiente en el tramo desde `f198221`; verificador independiente en `T6`.
  - Para el grupo (issues que creen órdenes u ofertas): deben bloquear al usuario y comprobar `deleted_at` en la misma transacción; si no, un alta simultánea puede quedar abierta después de la baja.
  - Sin probar: dos pedidos realmente simultáneos.
- **L13** (2026-12-30): `T5` completada (`7a2be4e`), con `@nestjs/schedule` 6.1.3. RED: las suites no compilaban (no existían el caso de uso ni la tarea). GREEN: `pnpm typecheck` y `pnpm build` PASS, `pnpm test` 20/20 suites, 189/189 tests. `Risk: item 5`. Review nativa: `medium`, `under_budget` según la evaluación (757 líneas desde `f198221`). El Sprint 1 venció el 2026-12-29. Siguiente: `T6`.
- **L14** (2026-12-30): `T6` completada. README (`c2e756a`). `pnpm typecheck`, `pnpm build` y `pnpm test` PASS (20/20 suites, 191/191 tests).
  - Verificador independiente (desde `ebf0548`): `S2`, `S3`, `S5`, `S6` cumplen; dos bloqueantes. B1: una sesión sobrevivía si la baja coincidía con un cambio de contraseña (`0347549`, recheck PASS, 120 pares concurrentes). Queda que en esa carrera se responde `401` pero la contraseña nueva ya quedó guardada.
  - B2 (rutas inexistentes de `/api/auth` con otro cuerpo): el primer arreglo volvió a la respuesta vacía; la review nativa lo marcó `CRITICAL` (`R3-001`) porque `AGENTS.md` exige el contrato de error también ahí. Se restauró (`61e8b0e`). La frase de `S1` "El resto de `/api/auth/*` no cambia" se entiende así: cambian solo los cuerpos de error `404`, que siguen el contrato.
  - Review nativa `review-2e18ed5bd495246c` (desde `f198221`, concedida por el usuario): aprobada y confirmada.
  - Pendientes sin bloquear: la tarea de inactivación no registra la causa de cada fallo (`R3-002`/`R4-001`); un enlace de recuperación pedido con el correo anterior sigue sirviendo tras cambiar el correo (verificador); el `PATCH` no limita intentos de contraseña (`L11`).
  - Siguiente: push y PR hacia `dev`, a confirmar con el usuario.
