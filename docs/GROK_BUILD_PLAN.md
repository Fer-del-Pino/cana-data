# CañaGuard — Plan de implementación para Grok Build

> **Instrucción para el agente:** Leé este documento completo antes de tocar código. Implementá **una fase a la vez**. No cambies el stack. Al terminar cada fase, ejecutá `npm run build` y corregí errores antes de continuar.

---

## 1. Qué es CañaGuard

PWA desktop-first para gestionar cultivo de caña de azúcar (Argentina). Un productor por cuenta. Flujo principal:

**Establecimiento → Lote → Cañaveral → Zafra → Tareas (con costos y estados)**

Prioridad: **PC (1024px+)**. PWA secundaria. Español en toda la UI.

---

## 2. Stack fijo (NO cambiar)

| Capa | Tecnología |
|------|------------|
| Frontend | Vite 5 + React 18 + TypeScript |
| Routing | react-router-dom 6 |
| Estilos | Tailwind CSS 3 (tema Prussian en `tailwind.config.js`) |
| Backend | Firebase Auth + Firestore |
| Hosting | Firebase Hosting (`firebase.json`) |
| PWA | vite-plugin-pwa |

**Prohibido en v1:** migrar a Next.js, usar Vercel como backend, agregar Clerk/Auth0, reescribir desde cero.

**Eliminar deps no usadas (Fase 0):** `@google/generative-ai`, `@react-google-maps/api`, `jszip`, `geojson`, `@types/geojson`.

---

## 3. Estado actual del repo

### Lo que ya funciona
- `src/services/authService.ts` — login email + Google, crea doc en `productores/{uid}`
- `src/hooks/useAuth.ts` — estado de auth
- `src/screens/LoginScreen.tsx` — UI login/registro
- `src/screens/Dashboard.tsx` — lista lotes (links rotos a rutas inexistentes)
- `src/screens/SimuladorFinanciero.tsx` — demo con datos hardcodeados (no conectar en v1)
- `src/App.tsx` — `ProtectedRoute`, rutas `/`, `/login`, `/simulador/:zafraId`
- `src/services/firebase.ts` — init + offline persistence
- `firestore.rules` — rules complejas con paths inconsistentes

### Deuda técnica a corregir en Fase 0
1. **`loteService.ts`** escribe en `establecimientos/{id}/lotes` pero lee establecimientos de `productores/{uid}/establecimientos` — paths duplicados e inconsistentes.
2. **`simuladorService.ts`** usa paths que no coinciden con `firestore.rules`.
3. Rutas `/lote/:id` y `/nuevo-lote` no existen (404 → redirect `/`).
4. **`main.tsx`** registra SW manualmente; vite-plugin-pwa ya lo hace — quitar duplicado.
5. Faltan iconos PNG PWA en `public/icons/` (solo hay `icon.svg`).

### Archivos existentes (referencia)
```
src/
  App.tsx
  main.tsx
  types.ts
  index.css
  hooks/useAuth.ts, useSimulador.ts
  screens/LoginScreen.tsx, Dashboard.tsx, SimuladorFinanciero.tsx
  services/authService.ts, firebase.ts, loteService.ts, simuladorService.ts
```

---

## 4. Modelo de datos Firestore (v1)

Todo anidado bajo el usuario autenticado. **Un solo productor por cuenta.**

```
productores/{uid}
  ├── (perfil: nombre, empresa, email, createdAt)
  ├── plantillasTareas/{plantillaId}
  └── establecimientos/{estId}
        └── lotes/{loteId}
              └── cañaverales/{cañaveralId}
                    └── zafrias/{zafraId}
                          └── tareas/{tareaId}
```

### Helper de paths (crear en Fase 0)

Archivo: `src/lib/firestorePaths.ts`

```typescript
export const paths = {
  productor: (uid: string) => `productores/${uid}`,
  plantillasTareas: (uid: string) => `productores/${uid}/plantillasTareas`,
  plantillaTarea: (uid: string, id: string) => `productores/${uid}/plantillasTareas/${id}`,
  establecimientos: (uid: string) => `productores/${uid}/establecimientos`,
  establecimiento: (uid: string, estId: string) => `productores/${uid}/establecimientos/${estId}`,
  lotes: (uid: string, estId: string) => `productores/${uid}/establecimientos/${estId}/lotes`,
  lote: (uid: string, estId: string, loteId: string) =>
    `productores/${uid}/establecimientos/${estId}/lotes/${loteId}`,
  cañaverales: (uid: string, estId: string, loteId: string) =>
    `productores/${uid}/establecimientos/${estId}/lotes/${loteId}/cañaverales`,
  cañaveral: (uid: string, estId: string, loteId: string, cañaveralId: string) =>
    `productores/${uid}/establecimientos/${estId}/lotes/${loteId}/cañaverales/${cañaveralId}`,
  zafrias: (uid: string, estId: string, loteId: string, cañaveralId: string) =>
    `productores/${uid}/establecimientos/${estId}/lotes/${loteId}/cañaverales/${cañaveralId}/zafrias`,
  zafra: (uid: string, estId: string, loteId: string, cañaveralId: string, zafraId: string) =>
    `productores/${uid}/establecimientos/${estId}/lotes/${loteId}/cañaverales/${cañaveralId}/zafrias/${zafraId}`,
  tareas: (uid: string, estId: string, loteId: string, cañaveralId: string, zafraId: string) =>
    `.../zafrias/${zafraId}/tareas`,
  tarea: (uid: string, estId: string, loteId: string, cañaveralId: string, zafraId: string, tareaId: string) =>
    `.../zafrias/${zafraId}/tareas/${tareaId}`,
};
```

**Todos los services deben usar `paths.*` — nunca hardcodear strings de colección.**

### Reglas Firestore (reemplazar `firestore.rules` completo)

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /productores/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

---

## 5. Tipos TypeScript

Agregar en `src/types.ts` (mantener tipos existentes, agregar los nuevos):

```typescript
// --- TAREAS (v1) ---

export type CategoriaTarea =
  | 'AGROQUIMICOS'
  | 'FERTILIZACION'
  | 'MANUAL'
  | 'MECANICA'
  | 'COSECHA'
  | 'FLETE'
  | 'RIEGO';

export type EstadoTarea = 'EN_PLAN' | 'PLAN_APROBADO' | 'LABOR_EJECUTADA';

export const ESTADO_TAREA_LABELS: Record<EstadoTarea, string> = {
  EN_PLAN: 'En Plan',
  PLAN_APROBADO: 'Plan Aprobado',
  LABOR_EJECUTADA: 'Labor Ejecutada',
};

export interface InsumoTarea {
  nombre: string;
  dosisHa: number;
  costoUnitario: number;
}

export interface InsumoTareaConSubtotal extends InsumoTarea {
  subtotal: number; // dosisHa * costoUnitario * superficieHa (calculado)
}

export interface PlantillaTarea {
  id: string;
  nombre: string;
  categoria: CategoriaTarea;
  descripcion?: string;
  insumos: InsumoTarea[];
  costoManoObraHa: number;
  costoMaquinariaHa: number;
  costoContratistaHa: number;
  notas?: string;
  activa: boolean;
  createdAt: Timestamp;
}

export interface TareaZafra {
  id: string;
  plantillaId?: string;
  nombre: string;
  categoria: CategoriaTarea;
  estado: EstadoTarea;
  superficieHa: number;
  insumos: InsumoTareaConSubtotal[];
  costoManoObraHa: number;
  costoMaquinariaHa: number;
  costoContratistaHa: number;
  costoTotal: number;
  fechaPlanificada?: Timestamp;
  fechaEjecucion?: Timestamp;
  contratista?: string;
  maquina?: string;
  notas?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// --- ENTIDADES MVP (campos mínimos) ---

export type EstadoZafra = 'ABIERTA' | 'CERRADA';

export interface Zafra {
  id: string;
  cañaveralId: string;
  campaña: string;           // ej. "2025/26"
  estado: EstadoZafra;
  // Rendimiento (al cerrar)
  tch?: number;
  toneladas?: number;
  bolsas?: number;
  precioBolsa?: number;
  // Costos agregados (calculados desde tareas)
  costoTotalUsd?: number;
  margenNetoHa?: number;
  createdAt: Timestamp;
  closedAt?: Timestamp;
}

export interface CañaveralMVP {
  id: string;
  loteId: string;
  nombre: string;
  variedad: string;
  edad: EdadCañaveral;
  superficieHa: number;
  fechaPlantacion: Timestamp;
  createdAt: Timestamp;
}
```

### Función de cálculo de costos

Archivo: `src/lib/calcularCostoTarea.ts`

```typescript
import { InsumoTarea, InsumoTareaConSubtotal } from '../types';

export function calcularCostoTarea(
  insumos: InsumoTarea[],
  costoManoObraHa: number,
  costoMaquinariaHa: number,
  costoContratistaHa: number,
  superficieHa: number
): { insumos: InsumoTareaConSubtotal[]; costoTotal: number } {
  const insumosConSubtotal = insumos.map((i) => ({
    ...i,
    subtotal: i.dosisHa * i.costoUnitario * superficieHa,
  }));
  const costoInsumos = insumosConSubtotal.reduce((s, i) => s + i.subtotal, 0);
  const costoLabores =
    (costoManoObraHa + costoMaquinariaHa + costoContratistaHa) * superficieHa;
  return { insumos: insumosConSubtotal, costoTotal: costoInsumos + costoLabores };
}

export function tareaCuentaEnCostoZafra(estado: EstadoTarea): boolean {
  return estado === 'PLAN_APROBADO' || estado === 'LABOR_EJECUTADA';
}
```

---

## 6. Rutas de la aplicación

| Ruta | Componente | Fase |
|------|------------|------|
| `/login` | `LoginScreen` | existe |
| `/` | `Dashboard` | F1 |
| `/establecimiento/nuevo` | `EstablecimientoForm` | F1 |
| `/lotes/nuevo` | `LoteForm` | F1 |
| `/lote/:estId/:loteId` | `LoteDetail` | F1 |
| `/lote/:estId/:loteId/cañaveral/nuevo` | `CañaveralForm` | F2 |
| `/cañaveral/:estId/:loteId/:cañaveralId` | `CañaveralDetail` | F2 |
| `/zafra/:estId/:loteId/:cañaveralId/:zafraId` | `ZafraDetail` | F2 + F2b |
| `/zafra/:estId/:loteId/:cañaveralId/:zafraId/tarea/nueva` | `TareaForm` | F2b |
| `/zafra/.../tarea/:tareaId` | `TareaDetail` | F2b |
| `/configuracion` | `Configuracion` | F2b |
| `/configuracion/tareas` | `PlantillasTareas` | F2b |
| `/simulador/:zafraId` | `SimuladorFinanciero` | existe (no modificar en v1) |

---

## 7. UI / diseño

### Tema (usar clases Tailwind existentes)
- Fondo: `bg-background` (#0B0D10)
- Superficie cards: `bg-surface border border-gray-850 rounded-xl`
- Primario: `text-primary`, `bg-primary`
- Acento/dorado: `text-accent`, `border-accent`
- Éxito: `text-success` | Peligro: `text-danger`
- Números: `font-mono` (cifras tabulares)

### Layout desktop (`AppShell`)
- Sidebar fija 240px izquierda
- Links: Dashboard, Lotes, Campañas, Configuración, Cerrar sesión
- Contenido: `ml-60 p-6 max-w-7xl`
- Crear: `src/components/AppShell.tsx`

### Badges de estado tarea
```tsx
const badgeClass: Record<EstadoTarea, string> = {
  EN_PLAN: 'bg-gray-850 text-gray-300',
  PLAN_APROBADO: 'bg-primary/20 text-accent',
  LABOR_EJECUTADA: 'bg-success/20 text-success',
};
```

### Convenciones de código
- Componentes en `src/screens/` (páginas) y `src/components/` (reutilizables)
- Services en `src/services/` — solo lógica Firestore, sin JSX
- Hooks en `src/hooks/`
- Textos UI en español
- No agregar tests en v1
- Cambios mínimos por archivo; no refactorizar lo que no toca la fase

---

## 8. Fases de implementación

---

### FASE 0 — Fundación

**Objetivo:** paths consistentes, types nuevos, services base, rules simplificadas, limpieza.

#### Tareas

- [ ] Crear `src/lib/firestorePaths.ts`
- [ ] Crear `src/lib/calcularCostoTarea.ts`
- [ ] Agregar types de tareas y entidades MVP en `src/types.ts`
- [ ] Reemplazar `firestore.rules` con regla catch-all por uid
- [ ] Refactorizar `src/services/loteService.ts` para usar paths bajo `productores/{uid}/establecimientos/{estId}/lotes`
- [ ] Crear `src/services/establecimientoService.ts` (CRUD)
- [ ] Actualizar `src/services/authService.ts` si hace falta alinear perfil productor
- [ ] Eliminar deps no usadas de `package.json` y correr `npm install`
- [ ] Quitar registro manual SW en `src/main.tsx` (dejar solo vite-plugin-pwa)
- [ ] Generar `public/icons/icon-192.png` y `icon-512.png` (desde SVG o placeholder)
- [ ] Actualizar `public/manifest.webmanifest` con rutas correctas de iconos

#### `establecimientoService.ts` — métodos mínimos
```typescript
createEstablecimiento(uid, data) → Establecimiento
getEstablecimientos(uid) → Establecimiento[]
getEstablecimiento(uid, estId) → Establecimiento | null
```

#### `loteService.ts` — métodos (todos reciben `uid` como primer arg)
```typescript
createLote(uid, estId, data) → Lote
getLote(uid, estId, loteId) → Lote | null
getLotesByEstablecimiento(uid, estId) → Lote[]
getLotesByProductor(uid) → Lote[]  // iterar establecimientos
updateLote(uid, estId, loteId, partial) → void
```

#### Criterios de aceptación Fase 0
- [ ] `npm run build` pasa sin errores
- [ ] `firestore.rules` desplegable
- [ ] Ningún service usa paths viejos (`establecimientos/{id}/lotes` sin uid)
- [ ] Types `PlantillaTarea`, `TareaZafra`, `EstadoTarea` existen

#### Prompt Grok Build — Fase 0
```
Leé docs/GROK_BUILD_PLAN.md sección FASE 0.
Implementá únicamente la Fase 0. No toques pantallas ni rutas nuevas.
Usá src/lib/firestorePaths.ts en todos los services.
Reemplazá firestore.rules con la regla simplificada del documento.
Al terminar ejecutá npm run build y corregí errores TypeScript.
```

---

### FASE 1 — Lotes y layout

**Objetivo:** AppShell desktop, onboarding, CRUD lotes, dashboard funcional.

#### Archivos a crear
```
src/components/AppShell.tsx
src/components/LoadingSpinner.tsx
src/screens/EstablecimientoForm.tsx
src/screens/LoteForm.tsx
src/screens/LoteDetail.tsx
src/hooks/useEstablecimiento.ts   (opcional)
```

#### Archivos a modificar
- `src/App.tsx` — rutas nuevas, envolver rutas protegidas con AppShell
- `src/screens/Dashboard.tsx` — links correctos `/lote/:estId/:loteId`, botón nuevo lote

#### Lógica onboarding
- Al login, si `getEstablecimientos(uid).length === 0` → redirect `/establecimiento/nuevo`
- Formulario establecimiento: nombre, zona (texto libre)

#### Formulario lote (campos mínimos v1)
- nombre (requerido)
- superficieTotalHa (number > 0)
- regionAgroecologica (texto)
- clasificacionSuelo (texto, default "No especificado")
- riegoInstalado: select SI | NO | DRIP
- latitud, longitud (number, default 0)
- napaFreatica, posibilidadRiego, pluviometro, disponible — defaults razonables

#### Criterios de aceptación Fase 1
- [ ] Sidebar visible en todas las rutas protegidas
- [ ] Crear establecimiento → crear lote → ver en dashboard
- [ ] Click en lote abre detalle (lista vacía de cañaverales OK)
- [ ] `/lote/:estId/:loteId` funciona (no redirect a `/`)
- [ ] `npm run build` pasa

#### Prompt Grok Build — Fase 1
```
Leé docs/GROK_BUILD_PLAN.md sección FASE 1.
Implementá AppShell, onboarding de establecimiento, CRUD de lotes y arreglá Dashboard.
Usá los services de Fase 0. Desktop-first, tema Tailwind existente.
Rutas exactas según sección 6 del documento.
npm run build al final.
```

---

### FASE 2 — Cañaverales y Zafras

**Objetivo:** ciclo de campaña perenne, cerrar zafra con rendimiento. Costos vendrán de tareas en F2b.

#### Archivos a crear
```
src/services/cañaveralService.ts
src/services/zafraService.ts
src/screens/CañaveralForm.tsx
src/screens/CañaveralDetail.tsx
src/screens/ZafraDetail.tsx
src/screens/Campañas.tsx          (lista zafras abiertas/cerradas)
```

#### `cañaveralService.ts`
```typescript
createCañaveral(uid, estId, loteId, data) → CañaveralMVP
getCañaverales(uid, estId, loteId) → CañaveralMVP[]
getCañaveral(uid, estId, loteId, cañaveralId) → CañaveralMVP | null
```

#### `zafraService.ts`
```typescript
createZafra(uid, estId, loteId, cañaveralId, campaña) → Zafra
getZafrias(uid, estId, loteId, cañaveralId) → Zafra[]
getZafra(uid, ..., zafraId) → Zafra | null
cerrarZafra(uid, ..., zafraId, rendimiento: { tch, toneladas, bolsas, precioBolsa }) → void
getZafrasAbiertas(uid) → Zafra[]  // collection group o iterar (iterar OK para v1)
agregarCostosDesdeTareas(uid, ..., zafraId, costoTotal) → void  // llamado desde tareaService
```

#### Pantalla ZafraDetail (parcial — completar tareas en F2b)
- Header: campaña, cañaveral, estado ABIERTA/CERRADA
- Sección rendimiento (visible al cerrar)
- Botón "Abrir zafra" si no hay zafra abierta para campaña actual
- Botón "Cerrar zafra" → modal con TCH, toneladas, bolsas, precio bolsa
- Placeholder sección tareas: "Las tareas se implementan en Fase 2b"

#### Cálculo margen al cerrar zafra
```
ingreso = bolsas * precioBolsa  (o toneladas * precioTon si preferís)
margenNetoHa = (ingreso - costoTotalUsd) / superficieHa
```
`costoTotalUsd` = 0 hasta F2b (tareas).

#### Criterios de aceptación Fase 2
- [ ] Crear cañaveral en lote con variedad y edad
- [ ] Abrir zafra campaña "2025/26"
- [ ] Cerrar zafra con rendimiento
- [ ] Vista Campañas lista zafras
- [ ] `npm run build` pasa

#### Prompt Grok Build — Fase 2
```
Leé docs/GROK_BUILD_PLAN.md sección FASE 2.
Implementá cañaverales, zafras, pantalla ZafraDetail y Campañas.
No implementes tareas aún — dejá placeholder en ZafraDetail.
npm run build al final.
```

---

### FASE 2b — Tareas y Configuración

**Objetivo:** catálogo de plantillas + tareas en zafra con estados y costos automáticos.

#### Archivos a crear
```
src/services/plantillaTareaService.ts
src/services/tareaService.ts
src/screens/Configuracion.tsx
src/screens/PlantillasTareas.tsx
src/screens/TareaForm.tsx
src/screens/TareaDetail.tsx
src/components/TareaEstadoBadge.tsx
src/components/ResumenCostosZafra.tsx
```

#### `plantillaTareaService.ts`
```typescript
createPlantilla(uid, data) → PlantillaTarea
getPlantillas(uid, soloActivas?) → PlantillaTarea[]
getPlantilla(uid, id) → PlantillaTarea | null
updatePlantilla(uid, id, partial) → void
deletePlantilla(uid, id) → void  // soft: activa=false preferible
```

#### `tareaService.ts`
```typescript
createTareaDesdePlantilla(uid, pathParams, plantillaId, superficieHa) → TareaZafra
createTareaAdHoc(uid, pathParams, data) → TareaZafra
getTareas(uid, pathParams, zafraId) → TareaZafra[]
getTarea(uid, pathParams, zafraId, tareaId) → TareaZafra | null
updateTarea(uid, pathParams, zafraId, tareaId, partial) → void
cambiarEstado(uid, pathParams, zafraId, tareaId, nuevoEstado) → void
calcularResumenCostos(tareas: TareaZafra[]) → { estimado, comprometido, ejecutado, totalCierre }
```

**Al guardar/actualizar tarea:** llamar `calcularCostoTarea()` y persistir `costoTotal`.
**Al cambiar estado o guardar tarea:** recalcular y actualizar `zafra.costoTotalUsd` sumando tareas con `tareaCuentaEnCostoZafra(estado)`.

#### Transiciones de estado (UI)
| Desde | Acción | Hacia |
|-------|--------|-------|
| EN_PLAN | "Aprobar plan" | PLAN_APROBADO |
| PLAN_APROBADO | "Registrar ejecución" | LABOR_EJECUTADA |
| PLAN_APROBADO | "Volver a planificación" (confirmar) | EN_PLAN |
| LABOR_EJECUTADA | editar | solo notas y fechaEjecucion |

#### Pantalla `/configuracion/tareas`
- Tabla plantillas: nombre, categoría, costo ref/ha, activa
- Formulario crear/editar con lista dinámica de insumos (nombre, dosisHa, costoUnitario)
- Campos costoManoObraHa, costoMaquinariaHa, costoContratistaHa

#### Pantalla ZafraDetail (completar)
- Tabla tareas: nombre, categoría, estado (badge), costoTotal, acciones
- Botones: "Nueva tarea desde plantilla", "Nueva tarea manual"
- Componente `ResumenCostosZafra`: estimado | comprometido | ejecutado | total al cierre

#### Seed plantillas (crear en `src/lib/seedPlantillas.ts`, ejecutar una vez desde UI o script)

Plantillas sugeridas:
1. Herbicida pre-emergente (AGROQUIMICOS)
2. Fertilización base NPK (FERTILIZACION)
3. Aplicación foliar (FERTILIZACION)
4. Deshoje manual (MANUAL)
5. Rastra + rollo (MECANICA)
6. Cosecha mecanizada (COSECHA)
7. Flete a ingenio (FLETE)
8. Riego por goteo — ciclo (RIEGO)

Botón en Configuración: "Cargar plantillas de ejemplo" (solo si no hay plantillas).

#### Criterios de aceptación Fase 2b
- [ ] CRUD plantillas en Configuración
- [ ] Crear tarea desde plantilla en zafra → estado EN_PLAN, costos pre-llenados
- [ ] Crear tarea ad-hoc
- [ ] Transiciones En Plan → Plan Aprobado → Labor Ejecutada
- [ ] costoTotal calculado automáticamente
- [ ] zafra.costoTotalUsd se actualiza al aprobar/ejecutar tareas
- [ ] Al cerrar zafra, margen usa costos de tareas
- [ ] `npm run build` pasa

#### Prompt Grok Build — Fase 2b
```
Leé docs/GROK_BUILD_PLAN.md sección FASE 2b.
Implementá plantillas en Configuración y tareas en zafra con estados y costos.
Usá calcularCostoTarea.ts. Completá ZafraDetail con tabla de tareas y resumen de costos.
npm run build al final.
```

---

### FASE 3 — Deploy y pulido

**Objetivo:** producción en Firebase Hosting, verificación final.

#### Tareas
- [ ] Verificar `.env.example` documentado
- [ ] `npm run build` sin warnings críticos
- [ ] `firebase deploy` (hosting + firestore rules)
- [ ] Probar login → flujo completo en producción
- [ ] Probar offline: cargar lotes sin red, reconectar, verificar sync
- [ ] Actualizar README.md con scope real v1 (quitar claims de IA/mapas)

#### Criterios de aceptación Fase 3 (checklist final v1)
- [ ] Login/registro funcional
- [ ] CRUD establecimiento, lotes, cañaverales, zafra
- [ ] CRUD plantillas en Configuración
- [ ] Tareas en zafra con estados y costos
- [ ] Costo zafra = suma tareas aprobadas/ejecutadas
- [ ] Cerrar zafra con margen/ha
- [ ] Deploy Firebase Hosting activo
- [ ] PC Chrome 1024px+ usable

#### Prompt Grok Build — Fase 3
```
Leé docs/GROK_BUILD_PLAN.md sección FASE 3.
Pulí README, verificá build, prepará firebase deploy.
Listá cualquier paso manual que requiera credenciales Firebase del usuario.
```

---

## 9. Variables de entorno

Archivo `.env` (no commitear):

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_USE_EMULATORS=false
```

---

## 10. Comandos útiles

```bash
# Desarrollo
npm install
npm run dev          # http://localhost:5173

# Verificar
npm run build
npm run preview

# Firebase (requiere firebase login + proyecto linkeado)
firebase deploy --only firestore:rules
firebase deploy --only hosting
firebase deploy      # rules + hosting

# Emuladores (opcional)
# VITE_USE_EMULATORS=true en .env
firebase emulators:start
```

---

## 11. Fuera de alcance v1 (NO implementar)

- Simulador conectado a zafras reales
- Google Maps, KMZ, GeoJSON
- Gemini / IA
- Multi-usuario, roles ADMIN/OPERADOR
- Export PDF
- Fotos en tareas (Firebase Storage)
- Tests Jest/Cypress
- Migración a Next.js o Vercel
- Optimización mobile

---

## 12. Orden de ejecución recomendado

```
Fase 0 → Fase 1 → Fase 2 → Fase 2b → Fase 3
```

**No saltar fases.** Cada fase depende de la anterior.

---

## 13. Prompt general (inicio de sesión Grok Build)

```
Estoy en el repo canaguard-pwa, una PWA React+Firebase para gestión de caña de azúcar.

Leé docs/GROK_BUILD_PLAN.md completo.
Confirmá qué fases ya están implementadas revisando el código.
Implementá la siguiente fase pendiente según el documento.
Reglas: no cambiar stack, desktop-first, UI en español, npm run build al final.
```

---

*Última actualización: plan MVP CañaGuard — lotes, zafras, tareas con estados En Plan / Plan Aprobado / Labor Ejecutada.*
