import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ClipboardList, FileStack } from 'lucide-react';
import { rutas } from '../lib/rutas';
import { mensajes } from '../lib/mensajes';

interface SidebarTareasProps {
  activeProdId: string | null;
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
    isActive
      ? 'bg-primary/30 text-accent border border-primary/40'
      : 'text-gray-400 hover:text-white hover:bg-gray-850'
  }`;

export const SidebarTareas: React.FC<SidebarTareasProps> = ({ activeProdId }) => {
  const { pathname } = useLocation();

  if (!activeProdId) return null;

  const tareasUrl = rutas.tareasCentro(activeProdId);
  const ordenesUrl = rutas.ordenesTrabajo(activeProdId);
  const enTareas =
    pathname === tareasUrl ||
    (pathname.endsWith('/tareas') && !pathname.includes('/ordenes'));
  const enOrdenes = pathname.includes('/tareas/ordenes');

  return (
    <>
      <NavLink to={tareasUrl} className={navLinkClass({ isActive: enTareas })}>
        <ClipboardList className="h-4 w-4" />
        {mensajes.tareas.gestionarSidebar}
      </NavLink>
      <NavLink to={ordenesUrl} className={navLinkClass({ isActive: enOrdenes })}>
        <FileStack className="h-4 w-4" />
        Órdenes de trabajo
      </NavLink>
    </>
  );
};
