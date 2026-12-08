import React from 'react';
import { ResumenCostos } from '../services/tareaService';

interface ResumenCostosZafraProps {
  resumen: ResumenCostos;
}

export const ResumenCostosZafra: React.FC<ResumenCostosZafraProps> = ({ resumen }) => (
  <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
    <div className="rounded-lg border border-gray-850 bg-background p-4">
      <p className="text-xs text-gray-400">Estimado (en plan)</p>
      <p className="font-mono text-lg font-semibold text-gray-300">
        USD {resumen.estimado.toFixed(2)}
      </p>
    </div>
    <div className="rounded-lg border border-gray-850 bg-background p-4">
      <p className="text-xs text-gray-400">Comprometido (aprobado)</p>
      <p className="font-mono text-lg font-semibold text-accent">
        USD {resumen.comprometido.toFixed(2)}
      </p>
    </div>
    <div className="rounded-lg border border-gray-850 bg-background p-4">
      <p className="text-xs text-gray-400">Ejecutado</p>
      <p className="font-mono text-lg font-semibold text-success">
        USD {resumen.ejecutado.toFixed(2)}
      </p>
    </div>
    <div className="rounded-lg border border-gray-850 bg-background p-4">
      <p className="text-xs text-gray-400">Amortización plantación</p>
      <p className="font-mono text-lg font-semibold text-gray-300">
        USD {resumen.amortizacion.toFixed(2)}
      </p>
    </div>
    <div className="rounded-lg border border-primary/30 bg-primary/10 p-4">
      <p className="text-xs text-gray-400">Total al cierre</p>
      <p className="font-mono text-lg font-semibold text-white">
        USD {resumen.totalCierre.toFixed(2)}
      </p>
    </div>
  </div>
);