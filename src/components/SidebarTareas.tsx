import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import { rutas } from '../lib/rutas';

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
  const enTareas = pathname.includes('/tareas');

  return (
    <NavLink to={tareasUrl} className={navLinkClass({ isActive: enTareas })}>
      <ClipboardList className="h-4 w-4" />
      Tareas
    </NavLink>
  );
};
