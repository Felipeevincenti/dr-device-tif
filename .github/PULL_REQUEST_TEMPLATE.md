<!-- LEER ANTES DE ENVIAR
  Toda PR debe estar vinculada a una issue del tablero con `Closes #<número>`.
  Respetar el flujo GitFlow y completar los checks indicados abajo.
  Ver AGENTS.md para el flujo de contribución completo.
-->

## Issue vinculada

Closes #

<!-- Usar una palabra clave de cierre (Closes, Fixes o Resolves) seguida del número de issue para cerrarla al mergear; usar Refs <número> para un vínculo que no cierra. -->

---

## Tipo de PR

¿Qué tipo de cambio introduce esta PR?

- [ ] `feat` — Nueva funcionalidad
- [ ] `fix` — Corrección de error
- [ ] `refactor` — Refactorización (sin cambio funcional)
- [ ] `docs` — Solo documentación
- [ ] `test` — Solo pruebas
- [ ] `chore` — Mantenimiento, build, CI o tooling
- [ ] `style` — Formato o estilo de código
- [ ] `breaking-change` — Cambio incompatible (altera comportamiento o contratos existentes)

---

## Resumen

<!-- Descripción clara y concisa de qué hace esta PR y por qué. -->

---

## Cambios

| Archivo / Área | Qué cambió |
|----------------|------------|
| `ruta/al/archivo` | Descripción breve |

---

## Plan de pruebas

**Unit tests**
```bash
pnpm test:unit
```

**Integration tests** (requiere Docker)
```bash
pnpm test:integration
```

**E2E tests de API** (requiere Docker)
```bash
pnpm test:e2e
```

**Typecheck**
```bash
pnpm typecheck
```

**Build**
```bash
pnpm build
```

- [ ] Unit tests pasan (`pnpm test:unit`)
- [ ] Integration tests pasan (`pnpm test:integration`)
- [ ] E2E tests pasan (`pnpm test:e2e`)
- [ ] Typecheck pasa (`pnpm typecheck`)
- [ ] Build pasa (`pnpm build`)
- [ ] Probado manualmente en local

<!-- Describir pasos manuales adicionales o evidencia TDD (RED/GREEN) si corresponde. -->

---

## Checklist del autor

- [ ] La PR está vinculada a una issue con `Closes #<número>`
- [ ] La rama respeta GitFlow: `feature/*` o `fix/*` desde `dev` hacia `dev` (`release/*` y `hotfix/*` hacia `main` y `dev`)
- [ ] Los commits siguen Conventional Commits (español) y no incluyen trailers `Co-Authored-By`
- [ ] Sin `any`; se usan `enum` para conjuntos cerrados de valores
- [ ] No se exponen `password`, `access_token` ni `refresh_token` (RN-27)
- [ ] Las migraciones son reversibles (`up`/`down`) y se actualizó `global-spec.md` si cambió el contrato
- [ ] Se actualizó la documentación (`README.md`, `global-spec.md`) si cambió el comportamiento
- [ ] Revisé y me responsabilizo por el contenido completo de la entrega

---

## Notas para revisores

<!-- Opcional: puntos a los que los revisores deberían prestar especial atención. -->
