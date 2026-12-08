import React from 'react';
import { Filter } from 'lucide-react';
import { Establecimiento, Lote } from '../types';
import { FiltrosTareas } from '../services/tareasListadoService';

interface FiltrosTareasPanelProps {
  filtros: FiltrosTareas;
  onChange: (filtros: FiltrosTareas) => void;
  establecimientos: Establecimiento[];
  lotes: Lote[];
  opcionesTipo: { value: string; label: string }[];
  labelTipo?: string;
  opcionesEstado?: { value: string; label: string }[];
}

export const FiltrosTareasPanel: React.FC<FiltrosTareasPanelProps> = ({
  filtros,
  onChange,
  establecimientos,
  lotes,
  opcionesTipo,
  labelTipo = 'Tipo',
  opcionesEstado,
}) => {
  const lotesFiltrados = filtros.estId
    ? lotes.filter((l) => l.establecimientoId === filtros.estId)
    : lotes;

  return (
    <div className="mb-6 rounded-xl border border-gray-850 bg-surface p-5">
      <div className="mb-4 flex items-center gap-2">
        <Filter className="h-4 w-4 text-accent" />
        <h2 className="text-sm font-semibold text-white">Filtros</h2>
      </div>
      <div
        className={`grid grid-cols-1 gap-4 md:grid-cols-2 ${
          opcionesEstado ? 'lg:grid-cols-6' : 'lg:grid-cols-5'
        }`}
      >
        <div>
          <label className="mb-1 block text-xs text-gray-400">Desde</label>
          <input
            type="date"
            value={filtros.fechaDesde ?? ''}
            onChange={(e) => onChange({ ...filtros, fechaDesde: e.target.value || undefined })}
            className="input-field text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-400">Hasta</label>
          <input
            type="date"
            value={filtros.fechaHasta ?? ''}
            onChange={(e) => onChange({ ...filtros, fechaHasta: e.target.value || undefined })}
            className="input-field text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-400">Establecimiento</label>
          <select
            value={filtros.estId ?? ''}
            onChange={(e) =>
              onChange({
                ...filtros,
                estId: e.target.value || undefined,
                loteId: undefined,
              })
            }
            className="input-field text-sm"
          >
            <option value="">Todos</option>
            {establecimientos.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nombre}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-400">Lote</label>
          <select
            value={filtros.loteId ?? ''}
            onChange={(e) => onChange({ ...filtros, loteId: e.target.value || undefined })}
            className="input-field text-sm"
          >
            <option value="">Todos</option>
            {lotesFiltrados.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nombre}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-400">{labelTipo}</label>
          <select
            value={filtros.tipo ?? ''}
            onChange={(e) => onChange({ ...filtros, tipo: e.target.value || undefined })}
            className="input-field text-sm"
          >
            <option value="">Todos</option>
            {opcionesTipo.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        {opcionesEstado && (
          <div>
            <label className="mb-1 block text-xs text-gray-400">Estado</label>
            <select
              value={filtros.estado ?? ''}
              onChange={(e) => onChange({ ...filtros, estado: e.target.value || undefined })}
              className="input-field text-sm"
            >
              <option value="">Todos</option>
              {opcionesEstado.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
};