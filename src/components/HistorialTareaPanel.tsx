import React from 'react';
import { Clock, User } from 'lucide-react';
import { AccionHistorialTarea, EntradaHistorialTarea } from '../types';

const ACCION_LABELS: Record<AccionHistorialTarea, string> = {
  CREACION: 'Creación',
  EDICION: 'Edición',
  CAMBIO_ESTADO: 'Cambio de estado',
};

interface HistorialTareaPanelProps {
  historial: EntradaHistorialTarea[];
}

export const HistorialTareaPanel: React.FC<HistorialTareaPanelProps> = ({ historial }) => {
  if (historial.length === 0) {
    return (
      <div className="rounded-xl border border-gray-850 bg-surface p-6">
        <h2 className="mb-2 text-lg font-semibold text-white">Historial de actividad</h2>
        <p className="text-sm text-gray-500">Sin registros todavía.</p>
      </div>
    );
  }

  const ordenado = [...historial].sort((a, b) => b.fecha.toMillis() - a.fecha.toMillis());

  return (
    <div className="rounded-xl border border-gray-850 bg-surface p-6">
      <h2 className="mb-4 text-lg font-semibold text-white">Historial de actividad</h2>
      <div className="space-y-4">
        {ordenado.map((entrada) => (
          <div
            key={entrada.id}
            className="border-l-2 border-accent/40 pl-4"
          >
            <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {entrada.fecha.toDate().toLocaleString('es-AR')}
              </span>
              <span className="rounded bg-gray-850 px-2 py-0.5 text-gray-400">
                {ACCION_LABELS[entrada.accion]}
              </span>
              <span className="inline-flex items-center gap-1 text-gray-400">
                <User className="h-3 w-3" />
                {entrada.usuarioNombre}
              </span>
            </div>
            <p className="text-sm text-gray-300">{entrada.detalle}</p>
          </div>
        ))}
      </div>
    </div>
  );
};