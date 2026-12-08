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

const WheatIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M12 2v20" />
    <path d="M8 6c-1 0-2 1-2 2v2c0 1 1 2 2 2 1 0 2-1 2-2V8c0-1-1-2-2-2z" />
    <path d="M16 6c1 0 2 1 2 2v2c0 1-1 2-2 2-1 0-2-1-2-2V8c0-1 1-2 2-2z" />
    <path d="M8 14c-1 0-2 1-2 2v2c0 1 1 2 2 2 1 0 2-1 2-2v-2c0-1-1-2-2-2z" />
    <path d="M16 14c1 0 2 1 2 2v2c0 1-1 2-2 2-1 0-2-1-2-2v-2c0-1 1-2 2-2z" />
  </svg>
);

export const AppShell: React.FC = () => {
  const { user, signOut } = useAuth();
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
        <div className="flex items-center gap-3 border-b border-gray-850 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <WheatIcon className="h-6 w-6 text-accent" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">
              Cana<span className="text-accent">-Data</span>
            </h1>
            <p className="truncate text-xs text-gray-400">{user?.nombre}</p>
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
          <p className="mb-2 px-4 text-xs text-gray-500">Fer del Pino</p>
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
