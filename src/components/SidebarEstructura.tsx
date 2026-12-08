import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  Building2,
  MapPin,
  Sprout,
  Layers,
  FolderTree,
  Trash2,
  History,
} from 'lucide-react';
import { rutas } from '../lib/rutas';

interface SidebarEstructuraProps {
  activeProdId: string | null;
}

const subLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
    isActive
      ? 'bg-primary/20 text-accent'
      : 'text-gray-500 hover:bg-gray-850 hover:text-gray-300'
  }`;

const disabledClass =
  'flex cursor-not-allowed items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-gray-600 opacity-60';

interface LinkEstructuraProps {
  titulo: string;
  icon: React.ReactNode;
  to?: string;
  disabled?: boolean;
  end?: boolean;
}

const LinkEstructura: React.FC<LinkEstructuraProps> = ({ titulo, icon, to, disabled, end }) => {
  if (disabled || !to) {
    return (
      <span className={disabledClass}>
        {icon}
        {titulo}
      </span>
    );
  }
  return (
    <NavLink to={to} end={end} className={subLinkClass}>
      {icon}
      {titulo}
    </NavLink>
  );
};

export const SidebarEstructura: React.FC<SidebarEstructuraProps> = ({ activeProdId }) => {
  const location = useLocation();
  const path = location.pathname;
  const [grupoAbierto, setGrupoAbierto] = useState(true);

  const enEstructura =
    path.startsWith('/productores') ||
    (activeProdId != null &&
      (path.includes('/estructura') ||
        path.includes('/establecimiento') ||
        path.includes('/lote/') ||
        path.includes('/lotes/')));

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => setGrupoAbierto((v) => !v)}
        className={`flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
          enEstructura
            ? 'bg-gray-850/80 text-white'
            : 'text-gray-400 hover:bg-gray-850 hover:text-white'
        }`}
      >
        {grupoAbierto ? (
          <ChevronDown className="h-4 w-4 shrink-0" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0" />
        )}
        <FolderTree className="h-4 w-4 shrink-0" />
        Estructura
      </button>

      {grupoAbierto && (
        <div className="ml-2 space-y-0.5 border-l border-gray-850 pb-1 pl-2">
          <LinkEstructura
            titulo="Cambiar empresa"
            icon={<Building2 className="h-3 w-3" />}
            to={rutas.productores()}
          />
          <LinkEstructura
            titulo="Establecimientos"
            icon={<Layers className="h-3 w-3" />}
            to={activeProdId ? rutas.establecimientosLista(activeProdId) : undefined}
            disabled={!activeProdId}
          />
          <LinkEstructura
            titulo="Lotes"
            icon={<MapPin className="h-3 w-3" />}
            to={activeProdId ? rutas.lotesLista(activeProdId) : undefined}
            disabled={!activeProdId}
          />
          <LinkEstructura
            titulo="Cañaverales"
            icon={<Sprout className="h-3 w-3" />}
            to={activeProdId ? rutas.cañaveralesLista(activeProdId) : undefined}
            disabled={!activeProdId}
          />
          <LinkEstructura
            titulo="Papelera"
            icon={<Trash2 className="h-3 w-3" />}
            to={activeProdId ? rutas.papelera(activeProdId) : undefined}
            disabled={!activeProdId}
          />
          <LinkEstructura
            titulo="Historial"
            icon={<History className="h-3 w-3" />}
            to={activeProdId ? rutas.historialCambios(activeProdId) : undefined}
            disabled={!activeProdId}
          />
        </div>
      )}
    </div>
  );
};
