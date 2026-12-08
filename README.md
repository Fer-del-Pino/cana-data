# CañaGuard

PWA desktop-first para productores de caña de azúcar (Argentina). Un productor por cuenta.

**Flujo principal:** Establecimiento → Lote → Cañaveral → Zafra → Tareas (con costos y estados)

Prioridad de uso: **PC (1024px+)**. UI en español.

## Alcance v1 (MVP)

| Incluido | No incluido |
|----------|-------------|
| Login/registro (email + Google) | Google Maps, KMZ, GeoJSON |
| CRUD establecimiento y lotes | Gemini / IA predictiva |
| Cañaverales y zafras (abrir/cerrar) | Multi-usuario / roles |
| Plantillas de tareas en Configuración | Simulador conectado a zafras reales |
| Tareas en zafra con estados y costos | Export PDF, fotos en tareas |
| Simulador financiero (demo, datos fijos) | Tests automatizados |
| PWA con offline Firestore | App mobile-first |

### Estados de tarea

- **En Plan** → **Plan Aprobado** → **Labor Ejecutada**
- El costo de zafra suma tareas aprobadas y ejecutadas
- Al cerrar zafra se calcula margen neto/ha con esos costos

## Stack

| Capa | Tecnología |
|------|------------|
| Frontend | Vite 5 + React 18 + TypeScript |
| Routing | react-router-dom 6 |
| Estilos | Tailwind CSS 3 (tema Prusiano) |
| Backend | Firebase Auth + Firestore |
| Hosting | Firebase Hosting |
| PWA | vite-plugin-pwa |

## Requisitos

- Node.js 18+
- Cuenta Firebase con **Authentication** y **Firestore** habilitados

## Instalación

```bash
git clone <repo-url> canaguard-pwa
cd canaguard-pwa
npm install
cp .env.example .env
```

Completá `.env` con las credenciales de Firebase Console → Project Settings → Your apps:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_USE_EMULATORS=false
```

## Desarrollo

```bash
npm run dev      # http://localhost:3000
npm run build    # compila a dist/
npm run preview  # previsualiza el build
```

## Modelo de datos Firestore

Todo anidado bajo el usuario autenticado:

```
productores/{uid}
  ├── (perfil)
  ├── plantillasTareas/{plantillaId}
  └── establecimientos/{estId}
        └── lotes/{loteId}
              └── cañaverales/{cañaveralId}
                    └── zafrias/{zafraId}
                          └── tareas/{tareaId}
```

Reglas: cada usuario solo accede a `productores/{su-uid}/**`.

## Rutas de la app

| Ruta | Pantalla |
|------|----------|
| `/login` | Login / registro |
| `/` | Dashboard (lotes) |
| `/establecimiento/nuevo` | Onboarding establecimiento |
| `/lotes/nuevo` | Nuevo lote |
| `/lote/:estId/:loteId` | Detalle lote |
| `/cañaveral/:estId/:loteId/:cañaveralId` | Detalle cañaveral |
| `/zafra/:estId/:loteId/:cañaveralId/:zafraId` | Detalle zafra + tareas |
| `/campañas` | Lista de zafras |
| `/configuracion` | Configuración |
| `/configuracion/tareas` | Plantillas de tareas |
| `/simulador/:zafraId` | Simulador demo (no conectado) |

## Deploy a Firebase

### Pasos manuales (requieren credenciales del usuario)

1. Instalar Firebase CLI: `npm install -g firebase-tools`
2. Iniciar sesión: `firebase login`
3. Crear o seleccionar proyecto en [Firebase Console](https://console.firebase.google.com/)
4. Vincular proyecto: `firebase use --add` (crea `.firebaserc`)
5. En Firebase Console:
   - Habilitar **Authentication** → Email/Password y Google
   - Crear **Firestore** en modo producción
   - Agregar dominio de Hosting a dominios autorizados de Auth (si usás Google Sign-In)
6. Completar `.env` con las credenciales del proyecto
7. Desplegar:

```bash
npm run deploy
# equivalente a: npm run build && firebase deploy --only hosting,firestore:rules
```

Solo reglas: `firebase deploy --only firestore:rules`  
Solo hosting: `firebase deploy --only hosting`

### Verificación post-deploy

- [ ] Login y registro funcionan en la URL de Hosting
- [ ] Crear establecimiento → lote → cañaveral → zafra
- [ ] Crear tarea, aprobar, ver costo en zafra
- [ ] Cerrar zafra con margen/ha
- [ ] Offline: cargar lotes sin red, reconectar y verificar sincronización

## Emuladores (opcional)

```bash
# En .env: VITE_USE_EMULATORS=true
firebase emulators:start
npm run dev
```

## Estructura del proyecto

```
src/
  components/     AppShell, badges, spinners
  screens/        Páginas (Dashboard, ZafraDetail, etc.)
  services/       Lógica Firestore (sin JSX)
  hooks/          useAuth, useEstablecimiento
  lib/            firestorePaths, calcularCostoTarea, seedPlantillas
```

Documentación de implementación por fases: [`docs/GROK_BUILD_PLAN.md`](docs/GROK_BUILD_PLAN.md)

## Licencia

MIT — ver [LICENSE](LICENSE)