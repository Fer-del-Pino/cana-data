import React from 'react';
import { Check, LucideIcon } from 'lucide-react';

export interface PasoWizardItem {
  id: number;
  titulo: string;
  icono: LucideIcon;
}

interface PasoWizardProps {
  pasos: PasoWizardItem[];
  pasoActual: number;
  /** Si se define, los pasos son clicables (modo guía / repaso) */
  onSeleccionarPaso?: (pasoId: number) => void;
}

export const PasoWizard: React.FC<PasoWizardProps> = ({
  pasos,
  pasoActual,
  onSeleccionarPaso,
}) => (
  <div className="mb-8 flex flex-wrap items-center gap-2">
    {pasos.map((paso, idx) => {
      const completado = paso.id < pasoActual;
      const activo = paso.id === pasoActual;
      const Icono = paso.icono;
      const clicable = Boolean(onSeleccionarPaso);

      const contenido = (
        <>
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full ${
              activo
                ? 'bg-accent text-gray-900'
                : completado
                  ? 'bg-success text-white'
                  : 'bg-gray-800 text-gray-500'
            }`}
          >
            {completado ? <Check className="h-3.5 w-3.5" /> : <Icono className="h-3.5 w-3.5" />}
          </span>
          <span className="hidden sm:inline">{paso.titulo}</span>
        </>
      );

      return (
        <React.Fragment key={paso.id}>
          {idx > 0 && <div className="hidden h-px w-6 bg-gray-850 sm:block" />}
          {clicable ? (
            <button
              type="button"
              onClick={() => onSeleccionarPaso!(paso.id)}
              className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                activo
                  ? 'bg-accent/20 text-accent ring-1 ring-accent/40'
                  : completado
                    ? 'bg-success/10 text-success hover:bg-success/20'
                    : 'bg-gray-850 text-gray-500 hover:bg-gray-800 hover:text-gray-300'
              }`}
            >
              {contenido}
            </button>
          ) : (
            <div
              className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                activo
                  ? 'bg-accent/20 text-accent ring-1 ring-accent/40'
                  : completado
                    ? 'bg-success/10 text-success'
                    : 'bg-gray-850 text-gray-500'
              }`}
            >
              {contenido}
            </div>
          )}
        </React.Fragment>
      );
    })}
  </div>
);