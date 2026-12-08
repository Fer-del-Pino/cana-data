/** Textos de ayuda (tooltips) del CanaROI original V9.8 */

export const CANAROI_HELP = {
  tch: {
    title: 'Rendimiento TCH',
    body: 'Toneladas de caña por hectárea. Es el volumen de materia prima que entrega el cañaveral.',
  },
  rtoFabril: {
    title: 'Rendimiento fabril',
    body: '% del peso de la caña que se convierte en azúcar. Varía según variedad, madurez y momento de cosecha. Un valor base de 10% es razonable para simular.',
  },
  trash: {
    title: 'Trash (materia extraña)',
    body: '% de tierra, hojas y tallos secos en la cosecha. A mayor trash, menor rendimiento efectivo. Estándar industria: 8%.',
  },
  participacion: {
    title: 'Participación del cañero',
    body: '% del azúcar producida que le corresponde al productor. Base legal: 58% (Ley 25.113). Puede ajustarse por acuerdo entre partes.',
  },
  eeaoc: {
    title: 'Descuento EEAOC',
    body: 'Descuento obligatorio sobre el azúcar del cañero para financiar la Estación Experimental Agroindustrial Obispo Colombres (Ley Prov. N° 9.312). Valor típico: 0,6%.',
  },
  ipaat: {
    title: 'Descuento IPAAT',
    body: 'Descuento obligatorio para el Instituto de Promoción del Azúcar y Alcohol de Tucumán (Ley Prov. N° 8.573). Valor típico: 0,35%.',
  },
  precioBolsa: {
    title: 'Precio bolsa 50 kg',
    body: 'Precio de la bolsa de azúcar de 50 kg sin IVA, en pesos. En CanaROI se usa para ingresos y para valorizar el arriendo en bolsas.',
  },
  tipoCambio: {
    title: 'Tipo de cambio',
    body: 'Pesos por dólar. Convierte costos en USD (labores, flete, etc.) a pesos para el margen.',
  },
  amort: {
    title: 'Amortización de plantación',
    body: 'En cuántos años se reparte el costo de implantar el cultivo. Si son 5 años, se descuenta 1/5 del costo cada año hasta Soca 4. Desde Soca 5 la plantación ya está amortizada.',
  },
  costoPlantacion: {
    title: 'Costo de plantación',
    body: 'Inversión total de implantación (preparación de suelo, caña semilla, plantación, etc.). Se amortiza según los años o las zafras configuradas.',
  },
  arriendo: {
    title: 'Arriendo',
    body: 'Se pacta en bolsas por hectárea. El valor en pesos es bolsas × precio de bolsa.',
  },
  manejo: {
    title: 'Manejo del ciclo',
    body: 'Costo de labores e insumos de la campaña (herbicidas, fertilización, etc.) en USD/ha. Con datos de la app se pre-carga desde tareas de zafra aprobadas y ejecutadas.',
  },
  cosecha: {
    title: 'Costo de cosecha',
    body: 'Tarifa de cosecha por tonelada de caña.',
  },
  arranque: {
    title: 'Arranque',
    body: 'Tarifa mínima del transporte por tonelada, independiente de la distancia (“bajada de bandera”).',
  },
  flete: {
    title: 'Costo de flete',
    body: 'Costo adicional por transportar cada tonelada por cada kilómetro. Total por tonelada: Arranque + (Flete × km).',
  },
  distancia: {
    title: 'Distancia al ingenio',
    body: 'Kilómetros promedio de flete. Si el lote tiene distancia cargada en la estructura, se usa ese valor automáticamente.',
  },
  admin: {
    title: 'Administración y estructura',
    body: 'Gastos de gestión anual por hectárea (oficina, supervisión, etc.).',
  },
} as const;
