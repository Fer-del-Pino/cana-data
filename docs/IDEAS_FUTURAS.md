# Ideas futuras (no implementar todavía)

## Recuperar cañaverales históricos descepados

La plantilla e import de onboarding cargan **solo caña activa hoy** (edad actual desde fecha de plantación). No se pide descepe ni historial de parcelas ya descepadas.

Más adelante podría existir una función aparte tipo **"Recuperar histórico"**:

- Cargar cañaverales descepados con fecha de descepe
- Para reportes de rotación, amortización pasada o auditoría
- Fuera del flujo de carga inicial / onboarding

## Polígonos masivos (lotes y cañaverales)

Hoy: KMZ/GeoJSON se suben al **editar** cada lote o cañaveral en la web.

Ideas:

1. **Paso opcional de onboarding** “Mapas y polígonos” después de estructura/cañaverales, con checklist de qué falta y links a editar.
2. **Import por ZIP** de KMZ nombrados por lote/cañaveral (no columnas de path en Excel: frágiles y poco usables).
3. No meter binarios ni rutas de archivo en las plantillas Excel de onboarding.

Preferencia de producto: paso web dedicado > columnas en Excel.
