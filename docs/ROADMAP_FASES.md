# Cana-Data — Roadmap de fases futuras

**Producción:** https://cana-data.web.app (Firebase `cana-data`)

**Última sesión (jul 2026):** Fases 1–5 implementadas en código (pendiente QA manual en producción).

### Completado en código (jul 2026 — segunda pasada)

- Fase 1: QA checklist ampliado (§11 Centro tareas, datos, edad)
- Fase 2a: Banner sincronizar edad + `repararEdadDesdeZafras`
- Fase 2b: Campo `activo` en cañaverales; descepe → inactivo; superficie excluye inactivos
- Fase 3: `TareaCañaveralDetail`, edición costos tarea zafra (EN_PLAN / PLAN_APROBADO)
- Fase 4: Simulador desde zafra real; Panel Datos con filtro establecimiento + CSV
- Fase 5: Import Excel con vista previa antes de confirmar

---

## Estado actual (baseline)

### Implementado

- Hub Estructura + import Excel
- Mapas Esri + polígonos Firestore
- Zafras abrir/cerrar + amortización plantación
- Tareas zafra (estados, plantillas, costos)
- Tareas cañaveral (crear)
- Edad automática desde zafras cerradas
- Centro de Tareas (`/productor/:id/tareas`)
- Panel de Datos (`/productor/:id/datos`)

### Huecos conocidos

- QA manual sin ejecutar ([`QA_CHECKLIST.md`](./QA_CHECKLIST.md))
- Cañaverales viejos con edad manual inconsistente
- Detalle/edición de tareas incompleto (sobre todo tareas de cañaveral)
- Campo `activo` en cañaverales MVP (descepados siguen sumando ha)
- Simulador sigue en demo (datos fijos en `App.tsx`)
- README y GROK_BUILD_PLAN desactualizados

### Archivos clave

| Área | Archivos |
|------|----------|
| Edad / zafras | `src/lib/edadCañaveral.ts`, `src/services/zafraService.ts`, `src/screens/CañaveralForm.tsx` |
| Tareas | `src/screens/tareas/TareasCentro.tsx`, `src/screens/TareaForm.tsx`, `src/screens/TareaDetail.tsx` |
| Datos | `src/screens/DatosProductor.tsx`, `src/services/datosProductorService.ts` |
| QA | `docs/QA_CHECKLIST.md` |

---

## Fase 1 — Cierre V1 (QA + bugs)

**Objetivo:** Validar el happy path en producción y corregir fallas.

**Actividades:**

- Ejecutar `docs/QA_CHECKLIST.md` sección por sección (Ctrl+F5 antes de probar).
- Registrar bugs en la tabla del checklist.
- Priorizar: auth, validaciones en español, flujo zafra → tarea → cierre → amortización.
- Agregar casos nuevos al checklist: Centro de Tareas, Panel Datos, edad automática.

**Done:** Happy path en verde; bugs Alta/Media resueltos; redeploy.

---

## Fase 2 — Integridad de datos (edad + cañaverales activos)

**Objetivo:** Robustecer datos cargados antes de la edad rígida.

### 2a — Reparación de edad legacy

- UI para detectar `edad !== zafras cerradas` y botón **Sincronizar edad**.
- Mensaje claro cuando `createZafra` rechace por desincronización.

### 2b — Campo `activo` en `CañaveralMVP`

- `activo: boolean` (default `true`) en tipos y Firestore.
- Descepe → `activo: false`; excluir de suma de superficie del lote.
- Replanteo futuro: nuevo cañaveral con edad Planta y nueva fecha de plantación.

**Done:** Superficie no cuenta inactivos; edad siempre coherente con zafras.

---

## Fase 3 — Tareas completas (CRUD + UX)

| Tarea | Estado | Trabajo pendiente |
|-------|--------|-------------------|
| Tarea zafra — crear | OK | — |
| Tarea zafra — estados | OK | — |
| Tarea zafra — editar costos | Parcial | Editar insumos mientras EN_PLAN / PLAN_APROBADO |
| Tarea cañaveral — crear | OK | — |
| Tarea cañaveral — detalle | Falta | `TareaCañaveralDetail.tsx` + ruta |

Opcional: redirigir listas legacy al Centro de Tareas.

**Done:** Ciclo de tareas sin depender solo del detalle de zafra.

---

## Fase 4 — Panel de datos + Simulador real

### 4a — Ampliar Panel Datos

- Filtros por período zafra / establecimiento.
- Mapa resumen (Leaflet / `MapaPoligono`).
- Export CSV.

### 4b — Simulador conectado

- Reemplazar `SimuladorWrapper` demo en `App.tsx`.
- Enlace desde `ZafraDetail` con edad y superficie reales.
- Costos de tareas alimentan egresos en `simuladorService.ts`.

**Done:** Simulador desde zafra real; panel útil para decisiones.

---

## Fase 5 — Estructura e importación (pulido)

- UX de `ImportarEstructura`: preview, errores por fila, plantilla Excel.
- Validar edad/fecha en importación.
- Consolidar `ProductorHub` como entrada post-login.

---

## Fase 6 — V2 (post-MVP)

Solo después de Fases 1–4 estables.

| Tema | Descripción |
|------|-------------|
| Cypress E2E | Happy path automatizado |
| CI | build + lint en PR |
| Multi-usuario / roles | Fuera de V1 |
| Export PDF | Zafras, costos, márgenes |
| PWA mobile | UX 375px (checklist §11) |
| Limpiar `campaña` | Campo legacy en `Zafra` |

---

## Orden recomendado

```
Fase 1 (QA) → Fase 2 (integridad) → Fase 3 (tareas) → Fase 4 (datos + simulador) → Fase 5 (import) → Fase 6 (V2)
```

**Próxima sesión sugerida:** Fase 1 en producción; si hay edades viejas inconsistentes, encadenar Fase 2a.

---

## Comandos

```bash
npm run dev
npm run build
npm run deploy
```

Tras deploy: **Ctrl+F5** en https://cana-data.web.app

---

## Docs a actualizar (transversal)

- `README.md` — rutas, menú, modelo `cuentas/{uid}/productores/...`
- `docs/GROK_BUILD_PLAN.md` — marcar fases completadas
- `docs/QA_CHECKLIST.md` — casos Centro Tareas, Datos, edad automática