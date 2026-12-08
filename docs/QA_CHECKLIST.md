# Checklist de QA manual — CañaGuard V1

**Entorno:** https://cana-data.web.app  
**Antes de probar:** Ctrl+F5 (recarga forzada) para evitar caché del service worker.

**Estrategia V1:** QA manual con esta lista. Cypress queda fuera de alcance para no frenar la V1.

---

## Cómo usar esta lista

| Columna | Significado |
|---------|-------------|
| ☐ | Pendiente |
| ✅ | OK |
| ❌ | Falla — anotar en [Registro de bugs](#registro-de-bugs) |
| N/A | No aplica en esta sesión |

**Flujo recomendado (happy path completo):**

```
Registro/login → Productor → Establecimiento → Lote → Cañaveral
→ Tareas de plantación (cañaveral) → Abrir zafra → Tareas desde plantilla
→ Ejecutar cosecha → Cerrar zafra → Verificar amortización
```

---

## 0. Preparación

| # | Caso | Resultado | Notas |
|---|------|-----------|-------|
| 0.1 | Usar correo nuevo o cuenta de prueba dedicada | ☐ | |
| 0.2 | Navegador actualizado (Chrome/Edge recomendado) | ☐ | |
| 0.3 | Datos v2 bajo `cuentas/{uid}/productores/...` (no datos v1 antiguos) | ☐ | |

---

## 1. Autenticación y sesión

| # | Caso | Resultado | Notas |
|---|------|-----------|-------|
| 1.1 | Registro con nombre, correo y contraseña (≥6 caracteres) | ☐ | Mensajes en español |
| 1.2 | Login con credenciales correctas redirige a la app | ☐ | |
| 1.3 | Login con correo vacío / inválido muestra error en español (sin tooltip del navegador) | ☐ | |
| 1.4 | Login con contraseña incorrecta: mensaje en español | ☐ | |
| 1.5 | Cerrar sesión vuelve a `/login` | ☐ | |
| 1.6 | Recargar página mantiene sesión activa | ☐ | |

---

## 2. Productores (multi-productor)

| # | Caso | Resultado | Notas |
|---|------|-----------|-------|
| 2.1 | Sin productores, la app guía a crear uno | ☐ | |
| 2.2 | Crear productor **con** empresa | ☐ | |
| 2.3 | Crear productor **sin** empresa (campo vacío) — no debe fallar | ☐ | Bug conocido corregido |
| 2.4 | Selector de productor en barra lateral cambia contexto | ☐ | |
| 2.5 | Navegación Inicio / Lotes / Zafras respeta el productor activo | ☐ | |
| 2.6 | Crear segundo productor y alternar entre ambos | ☐ | |

---

## 3. Establecimientos

| # | Caso | Resultado | Notas |
|---|------|-----------|-------|
| 3.1 | Crear establecimiento desde Inicio | ☐ | |
| 3.2 | Nombre requerido — error en español si falta | ☐ | |
| 3.3 | Establecimiento aparece en listado del productor | ☐ | |
| 3.4 | Breadcrumb / navegación de vuelta coherente | ☐ | |

---

## 4. Lotes y mapas

| # | Caso | Resultado | Notas |
|---|------|-----------|-------|
| 4.1 | Crear lote con superficie (ha) > 0 | ☐ | |
| 4.2 | Lote nuevo aparece como **Disponible** | ☐ | |
| 4.3 | Subir polígono `.geojson` válido — mapa visible | ☐ | |
| 4.4 | Subir `.kmz` válido — mapa visible | ☐ | |
| 4.5 | Archivo inválido — mensaje en español | ☐ | |
| 4.6 | Tras crear cañaveral, lote pasa a **Ocupado** | ☐ | |
| 4.7 | Recargar página: estado Disponible/Ocupado persiste | ☐ | `syncDisponibilidad` |

---

## 5. Cañaverales

| # | Caso | Resultado | Notas |
|---|------|-----------|-------|
| 5.1 | Crear cañaveral en lote disponible | ☐ | **No** debe auto-crear zafra |
| 5.2 | Superficie cañaveral ≤ superficie lote — OK | ☐ | |
| 5.3 | Suma de ha de cañaverales > ha del lote — rechazado con mensaje claro | ☐ | |
| 5.4 | Detalle del cañaveral muestra mapa (propio o del lote) | ☐ | |
| 5.5 | Edad / tipo de cañaveral se muestran correctamente | ☐ | |
| 5.6 | Lista de zafras del cañaveral vacía al inicio | ☐ | |

---

## 6. Tareas de cañaveral (plantación / suelo)

| # | Caso | Resultado | Notas |
|---|------|-----------|-------|
| 6.1 | Crear tarea **Preparación de suelo** con costo e insumos | ☐ | |
| 6.2 | Crear tarea **Plantación** con costo e insumos | ☐ | |
| 6.3 | Tareas listadas en detalle del cañaveral | ☐ | |
| 6.4 | Costos se suman / muestran de forma coherente | ☐ | |
| 6.5 | Errores de guardado en español | ☐ | |

---

## 7. Zafras — apertura

| # | Caso | Resultado | Notas |
|---|------|-----------|-------|
| 7.1 | Pantalla **Zafras** lista cañaverales pendientes del período actual | ☐ | |
| 7.2 | Abrir zafra desde Zafras navega al detalle de la zafra | ☐ | |
| 7.3 | Abrir zafra desde detalle del cañaveral — mismo resultado | ☐ | |
| 7.4 | No permitir segunda zafra **abierta** en el mismo cañaveral | ☐ | |
| 7.5 | No permitir duplicar zafra del mismo período | ☐ | |
| 7.6 | Filtros Todas / Abiertas / Cerradas funcionan | ☐ | |

---

## 8. Tareas de zafra

| # | Caso | Resultado | Notas |
|---|------|-----------|-------|
| 8.1 | Crear tarea **desde plantilla** en zafra abierta | ☐ | Requiere plantillas en Configuración |
| 8.2 | Crear tarea **manual** en zafra abierta | ☐ | |
| 8.3 | Avanzar estados de tarea (planificación → ejecución, según flujo UI) | ☐ | |
| 8.4 | Tarea de **cosecha** ejecutada dispara sugerencia de cerrar zafra | ☐ | |
| 8.5 | Resumen de costos en detalle de zafra (comprometido / ejecutado) | ☐ | |
| 8.6 | Errores y validaciones en español | ☐ | |

---

## 9. Cierre de zafra y amortización

| # | Caso | Resultado | Notas |
|---|------|-----------|-------|
| 9.1 | Modal **Cerrar zafra** con rendimiento (TCH, toneladas, etc.) | ☐ | |
| 9.2 | Tras cerrar, zafra aparece como **Cerrada** | ☐ | |
| 9.3 | Línea de **amortización plantación** visible en resumen de costos | ☐ | Solo si hubo tarea PLANTACION |
| 9.4 | Abrir nueva zafra en período siguiente (cuando aplique) | ☐ | |
| 9.5 | Simulador financiero accesible desde zafra (si está enlazado) | ☐ | Ruta `/simulador/:zafraId` |

---

## 10. Plantillas (Configuración)

| # | Caso | Resultado | Notas |
|---|------|-----------|-------|
| 10.1 | Ir a Configuración → Plantillas de tareas | ☐ | |
| 10.2 | Crear plantilla con categoría e insumos | ☐ | |
| 10.3 | Plantilla disponible al crear tarea en zafra | ☐ | |
| 10.4 | Desactivar plantilla — confirmación en español | ☐ | |

---

## 11. Centro de tareas, datos y edad automática

| # | Caso | Resultado | Notas |
|---|------|-----------|-------|
| 11.1 | **Centro de tareas** (`/productor/:id/tareas`): crear tarea zafra (plantilla y manual) | ☐ | |
| 11.2 | Cambiar estados desde el listado (Aprobar / Ejecutar) | ☐ | |
| 11.3 | **Panel Datos**: KPIs y gráficos cargan | ☐ | Menú lateral → Datos |
| 11.4 | Filtro por establecimiento en Panel Datos | ☐ | |
| 11.5 | Exportar CSV desde Panel Datos | ☐ | |
| 11.6 | Edad del cañaveral es automática (no editable en formulario) | ☐ | |
| 11.7 | Al cerrar zafra, edad avanza una soca | ☐ | |
| 11.8 | Banner **Sincronizar edad** si hay datos viejos inconsistentes | ☐ | |
| 11.9 | Cañaveral con descepe marcado **Inactivo** y no suma en superficie del lote | ☐ | |
| 11.10 | **Simulador** desde detalle de zafra usa costos reales de tareas | ☐ | |
| 11.11 | Detalle y edición de **tarea de cañaveral** | ☐ | |

---

## 12. UI, idioma y PWA

| # | Caso | Resultado | Notas |
|---|------|-----------|-------|
| 12.1 | Menú: **Inicio**, **Estructura**, **Tareas**, **Zafras**, **Datos**, **Configuración** | ☐ | |
| 12.2 | Mensajes de error visibles al usuario en español | ☐ | |
| 12.3 | Footer indica soporte sin conexión / PWA | ☐ | |
| 12.4 | App usable en viewport móvil (~375px) | ☐ | |
| 12.5 | Instalar como PWA (opcional) y abrir offline con caché básica | ☐ | |

---

## Registro de bugs

Copiá esta plantilla por cada falla:

```
### BUG-___
- Fecha:
- Módulo: (ej. Zafras / Login)
- Pasos para reproducir:
  1.
  2.
- Resultado esperado:
- Resultado actual:
- Mensaje de error (si hay):
- Navegador:
- Captura: (opcional)
```

| ID | Resumen | Severidad | Estado |
|----|---------|-----------|--------|
| | | Alta / Media / Baja | Abierto / Corregido |

---

## Fuera de alcance V1

- Tests E2E con Cypress (post-V1 si se necesita)
- Migración de datos v1 → v2
- Tests automatizados en CI

---

## Deploy tras correcciones

```bash
npm run deploy
```

Luego Ctrl+F5 en producción antes de re-probar.