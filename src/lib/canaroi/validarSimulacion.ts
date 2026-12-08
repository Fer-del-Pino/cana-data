import { EDADES_AMORTIZABLES } from './calcularRentabilidad';
import { CanaroiInputs } from './types';

export type SeveridadAviso = 'error' | 'warning' | 'info';

export interface AvisoSimulacion {
  id: string;
  severidad: SeveridadAviso;
  mensaje: string;
}

function num(n: number | undefined): number {
  return typeof n === 'number' && !isNaN(n) ? n : 0;
}

/**
 * Reglas al estilo CanaROI V9.8:
 * - Cosecha, arranque, flete y distancia: requeridos (> 0) para calcular.
 * - Manejo e implantación (si la edad amortiza): aviso; se puede continuar.
 * - Arriendo en 0: se permite con info "ROI sin arriendo".
 * - Administración en 0: aviso informativo.
 */
export function validarInputsCanaroi(input: CanaroiInputs): {
  puedeCalcular: boolean;
  errores: AvisoSimulacion[];
  avisos: AvisoSimulacion[];
} {
  const errores: AvisoSimulacion[] = [];
  const avisos: AvisoSimulacion[] = [];

  if (num(input.tipoCambio) <= 0) {
    errores.push({
      id: 'tc',
      severidad: 'error',
      mensaje: 'Falta el tipo de cambio (ARS por USD).',
    });
  }
  if (num(input.precioBolsa) <= 0) {
    errores.push({
      id: 'bolsa',
      severidad: 'error',
      mensaje: 'Falta el precio de bolsa 50 kg.',
    });
  }
  if (num(input.tch) <= 0) {
    errores.push({
      id: 'tch',
      severidad: 'error',
      mensaje: 'Falta el TCH (toneladas de caña por ha).',
    });
  }
  if (num(input.rtoFabril) <= 0) {
    errores.push({
      id: 'fabril',
      severidad: 'error',
      mensaje: 'Falta el rendimiento fabril.',
    });
  }
  if (num(input.participacionCañero) <= 0) {
    errores.push({
      id: 'part',
      severidad: 'error',
      mensaje: 'Falta la participación del cañero.',
    });
  }

  // Cosecha y flete — requeridos en el original (paso 2)
  if (num(input.costoCosecha) <= 0) {
    errores.push({
      id: 'cosecha',
      severidad: 'error',
      mensaje: 'Falta el costo de cosecha por tonelada.',
    });
  }
  if (num(input.costoArranque) <= 0) {
    errores.push({
      id: 'arranque',
      severidad: 'error',
      mensaje: 'Falta el arranque (USD/t o $/t) del flete.',
    });
  }
  if (num(input.costoFleteKm) <= 0) {
    errores.push({
      id: 'flete',
      severidad: 'error',
      mensaje: 'Falta el costo de flete por t/km.',
    });
  }
  if (num(input.distanciaKm) <= 0) {
    errores.push({
      id: 'km',
      severidad: 'error',
      mensaje: 'Falta la distancia al ingenio (km).',
    });
  }

  // Opcionales con aviso (como warning modal del HTML)
  if (num(input.costoManejoUsdHa) <= 0) {
    avisos.push({
      id: 'manejo',
      severidad: 'warning',
      mensaje:
        'Sin costo de manejo: el ROI no incluye labores ni insumos del ciclo de cultivo.',
    });
  }

  const amortiza = EDADES_AMORTIZABLES.includes(input.edad);
  if (amortiza && num(input.costoPlantacion) <= 0) {
    avisos.push({
      id: 'implantacion',
      severidad: 'warning',
      mensaje:
        'Sin costo de implantación: no se descuenta amortización de plantación en esta edad.',
    });
  }

  if (num(input.arriendoBolsas) <= 0) {
    avisos.push({
      id: 'arriendo',
      severidad: 'info',
      mensaje: 'ROI sin arriendo (se asume tierra propia sin costo de arrendamiento).',
    });
  }

  if (num(input.administracion) <= 0) {
    avisos.push({
      id: 'admin',
      severidad: 'info',
      mensaje: 'Sin administración y estructura: no se incluyen gastos de gestión.',
    });
  }

  return {
    puedeCalcular: errores.length === 0,
    errores,
    avisos,
  };
}

export function disclaimersDesdeResultado(input: CanaroiInputs): string[] {
  const { avisos } = validarInputsCanaroi(input);
  return avisos.map((a) => a.mensaje);
}
