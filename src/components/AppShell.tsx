import React from 'react';
import { NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  Settings,
  LogOut,
  BarChart3,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getStoredProdId } from '../contexts/ProductorContext';
import { useEconomiaHabilitada } from '../hooks/useEconomia';
import { rutas } from '../lib/rutas';
import { SidebarEstructura } from './SidebarEstructura';
import { SidebarTareas } from './SidebarTareas';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
    isActive
      ? 'bg-primary/30 text-accent border border-primary/40'
      : 'text-gray-400 hover:text-white hover:bg-gray-850'
  }`;

export const AppShell: React.FC = () => {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const { prodId: prodIdParam } = useParams<{ prodId?: string }>();
  const activeProdId = prodIdParam ?? getStoredProdId();
  // AppShell está FUERA de ProductorProvider: el hook carga el flag por prodId
  const economiaOn = useEconomiaHabilitada();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed left-0 top-0 z-40 flex h-screen w-60 flex-col border-r border-gray-850 bg-surface">
        <div className="flex items-center gap-3 border-b border-gray-850 px-4 py-4">
          <img src="/brand/iso.png" alt="" className="h-11 w-11 shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-medium tracking-wide text-white">Cana Data</p>
            <p className="truncate text-xs text-gray-400">Fer del Pino</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {activeProdId && (
            <NavLink to={rutas.inicio(activeProdId)} end className={navLinkClass}>
              <LayoutDashboard className="h-4 w-4" />
              Resumen
            </NavLink>
          )}

          <SidebarEstructura activeProdId={activeProdId} />

          <SidebarTareas activeProdId={activeProdId} />

          {activeProdId && (
            <NavLink to={rutas.zafras(activeProdId)} className={navLinkClass}>
              <Calendar className="h-4 w-4" />
              Zafras
            </NavLink>
          )}

          {activeProdId && economiaOn && (
            <NavLink to={rutas.canaroi(activeProdId)} className={navLinkClass}>
              <TrendingUp className="h-4 w-4" />
              CanaROI
            </NavLink>
          )}

          {activeProdId && (
            <NavLink to={rutas.datosProductor(activeProdId)} className={navLinkClass}>
              <BarChart3 className="h-4 w-4" />
              Datos
            </NavLink>
          )}

          <NavLink to={rutas.configuracion()} className={navLinkClass}>
            <Settings className="h-4 w-4" />
            Configuración
          </NavLink>
        </nav>

        <div className="border-t border-gray-850 p-3">
          <button
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium text-gray-400 transition-colors hover:bg-gray-850 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="ml-60 min-h-screen p-6">
        <div className="mx-auto max-w-7xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
};
