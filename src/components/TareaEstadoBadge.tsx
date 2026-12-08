import React from 'react';
import { EstadoTarea, ESTADO_TAREA_LABELS } from '../types';

const badgeClass: Record<EstadoTarea, string> = {
  EN_PLAN: 'bg-gray-850 text-gray-300',
  PLAN_APROBADO: 'bg-primary/20 text-accent',
  LABOR_EJECUTADA: 'bg-success/20 text-success',
};

interface TareaEstadoBadgeProps {
  estado: EstadoTarea;
}

export const TareaEstadoBadge: React.FC<TareaEstadoBadgeProps> = ({ estado }) => (
  <span
    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${badgeClass[estado]}`}
  >
    {ESTADO_TAREA_LABELS[estado]}
  </span>
);