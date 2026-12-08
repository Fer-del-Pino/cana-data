# Changelog

Todos los cambios notables en CañaGuard serán documentados en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/),
y este proyecto adhiere a [Semantic Versioning](https://semver.org/lang/es/).

## [1.0.0] - 2026-02-14

### 🎉 Lanzamiento Inicial

Primera versión estable de CañaGuard PWA.

### ✨ Agregado

#### Core Features
- **Autenticación completa** con Firebase Auth (Email/Password + Google)
- **Dashboard responsive** con visualización de lotes en grid
- **Gestión de lotes** con datos completos (superficie, suelo, riego, coordenadas)
- **Estructura temporal de 3 niveles** (Establecimientos → Cañaverales → Zafras)
- **Gestión de edad de cañaverales** (PLANTA → SOCA_15)

#### Simulador Financiero
- Cálculo automático de **margen neto** (por ha/sco/bolsas)
- **Proyección de rendimientos** por soca con decrecimiento 8% anual
- Soporte para **riego por goteo** con ahorro automático del 45%
- **Sustainability Score** basado en estándares Bonsucro
- Gráficos interactivos con Recharts (egresos, proyección TCH)
- Exportación a CSV
- Alertas de renovación (20% anual)

#### Gestión Agrícola
- **Órdenes de trabajo** (agroquímicos, fertilización, mecánica, riego)
- **Monitoreo de malezas** con gravedad 1-5 y fotos
- **Monitoreo de plagas y enfermedades**
- **Mediciones de stand** con comparación vs estándar
- **Control de fertilización** con eficiencia
- **Tareas mecánicas** (rastra, subsolador, descompactación, etc.)
- **Registro de cosechas** con TCH, TAH, condición, toneladas diarias

#### Catálogos Globales
- **Insumos** con históricos de costos, mecanismo de acción, grupo HRAC
- **Labores** con históricos de costos por año
- **Campañas/Zafras** auto-gestionadas

#### PWA & Offline
- **Service Worker** con cacheo agresivo
- **Persistencia offline** con Firestore IndexedDB
- **Manifest.webmanifest** completo con iconos adaptativos
- **Instalable** en iOS/Android (Add to Home Screen)
- **Sincronización automática** al reconectar red

#### UX/UI
- **Tema Dark Mode Absoluto** con paleta prusiana
- Animaciones suaves (fade-in, slide-up, pulse-glow)
- **Tipografía Inter** con números tabulares para cifras
- **Iconos lucide-react** minimalistas
- **Filtros inteligentes** por zona, riego, disponibilidad
- **Estadísticas en tiempo real** (total lotes, disponibles, superficie)

#### Developer Experience
- **TypeScript estricto** (no `any`, interfaces explícitas)
- **Arquitectura SOA** (separación Vista/Hooks/Servicios)
- **Vite** para builds ultra-rápidos
- **Tailwind CSS** con configuración prusiana
- **Firebase Emulators** para desarrollo local
- **Reglas de seguridad Firestore/Storage** completas
- **Índices optimizados** para queries

### 🔒 Seguridad

- Autenticación obligatoria para todas las rutas
- Reglas Firestore por usuario (`userId` match)
- Validación de tamaño/tipo en Firebase Storage
- Solo admins pueden editar catálogos globales

### 📊 Performance

- Lazy loading de componentes pesados
- Cacheo de assets estáticos (31536000s)
- Service Worker con NetworkFirst para Firestore
- Optimización de imágenes

### 📚 Documentación

- README completo con instalación paso a paso
- CONTRIBUTING.md con guías de código
- Comentarios JSDoc en funciones críticas
- `.env.example` con todas las variables
- Script de seed data para catálogos

### 🐛 Conocidos

- Mapas GIS básicos (sin polígonos KMZ completos) - Próxima versión
- Yields Forecast con IA (pendiente integración Gemini) - Próxima versión
- Sin soporte multi-idioma - Solo español

## [Unreleased]

### 🚧 En Desarrollo

- Visualización de polígonos KMZ en mapas Google Maps
- Yields Forecasting con Gemini AI
- Heatmaps de rendimientos por lote
- Comparación convencional vs orgánico
- Análisis HRAC para rotación de herbicidas
- Exportación PDF de reportes

### 💡 Planeado para v1.1.0

- [ ] Integración completa Google Maps con polígonos
- [ ] IA predictiva con Gemini para TCH
- [ ] Modo orgánico completo
- [ ] Análisis de tendencias históricas
- [ ] Notificaciones push
- [ ] Modo multi-establecimiento
- [ ] Importación masiva de datos (Excel/CSV)

### 💡 Roadmap v2.0

- [ ] API abierta para terceros
- [ ] Suscripciones Stripe (freemium model)
- [ ] Certificación Bonsucro automatizada
- [ ] Integración sensores IoT
- [ ] App móvil nativa (React Native)
- [ ] Machine Learning avanzado (visión computacional)

---

## Tipos de Cambios

- `Agregado` para nuevas funcionalidades
- `Cambiado` para cambios en funcionalidad existente
- `Obsoleto` para funcionalidades que serán removidas
- `Removido` para funcionalidades removidas
- `Corregido` para bugs corregidos
- `Seguridad` en caso de vulnerabilidades

---

**Formato de versiones**: MAJOR.MINOR.PATCH
- MAJOR: Cambios incompatibles con versiones anteriores
- MINOR: Nueva funcionalidad compatible
- PATCH: Correcciones de bugs

[1.0.0]: https://github.com/tu-usuario/canaguard-pwa/releases/tag/v1.0.0
[Unreleased]: https://github.com/tu-usuario/canaguard-pwa/compare/v1.0.0...HEAD
