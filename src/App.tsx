import React from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
} from 'react-router-dom';
import { useAuth, AuthProvider } from './hooks/useAuth';
import { ProductorProvider, getStoredProdId } from './contexts/ProductorContext';
import { AppShell } from './components/AppShell';
import { OnboardingGuard } from './components/OnboardingGuard';
import { LoadingSpinner } from './components/LoadingSpinner';
import { LoginScreen } from './screens/LoginScreen';
import { Dashboard } from './screens/Dashboard';
import { Productores } from './screens/Productores';
import { ProductorForm } from './screens/ProductorForm';
import { EstablecimientoForm } from './screens/EstablecimientoForm';
import { ProductorHub } from './screens/estructura/ProductorHub';
import { EstablecimientosLista } from './screens/estructura/EstablecimientosLista';
import { LotesLista } from './screens/estructura/LotesLista';
import { CañaveralesLista } from './screens/estructura/CañaveralesLista';
import { ImportarEstructura } from './screens/estructura/ImportarEstructura';
import { ImportarCañaverales } from './screens/estructura/ImportarCañaverales';
import { Papelera } from './screens/estructura/Papelera';
import { HistorialCambios } from './screens/estructura/HistorialCambios';
import { ConfigurarEmpresa } from './screens/estructura/ConfigurarEmpresa';
import { GuiaEmpresa } from './screens/estructura/GuiaEmpresa';
import { EstablecimientoEstructura } from './screens/estructura/EstablecimientoEstructura';
import { LoteForm } from './screens/LoteForm';
import { LoteDetail } from './screens/LoteDetail';
import { CañaveralForm } from './screens/CañaveralForm';
import { CañaveralDetail } from './screens/CañaveralDetail';
import { ZafraDetail } from './screens/ZafraDetail';
import { Zafras } from './screens/Zafras';
import { Configuracion } from './screens/Configuracion';
import { GestionZafra } from './screens/GestionZafra';
import { GestionEconomica } from './screens/GestionEconomica';
import { CanaroiScreen } from './screens/CanaroiScreen';
import { PlantillasTareas } from './screens/PlantillasTareas';
import { TareaForm } from './screens/TareaForm';
import { TareaDetail } from './screens/TareaDetail';
import { TareaCañaveralForm } from './screens/tareas/TareaCañaveralForm';
import { TareasCañaveralLista } from './screens/tareas/TareasCañaveralLista';
import { TareasZafraLista } from './screens/tareas/TareasZafraLista';
import { SeleccionarCañaveralTarea } from './screens/tareas/SeleccionarCañaveralTarea';
import { SeleccionarZafraTarea } from './screens/tareas/SeleccionarZafraTarea';
import { TareasCentro } from './screens/tareas/TareasCentro';
import { OrdenesTrabajoLista } from './screens/tareas/OrdenesTrabajoLista';
import { OrdenTrabajoNueva } from './screens/tareas/OrdenTrabajoNueva';
import { OrdenTrabajoDetail } from './screens/tareas/OrdenTrabajoDetail';
import { DatosProductor } from './screens/DatosProductor';
import { TareaCañaveralDetail } from './screens/tareas/TareaCañaveralDetail';
import { rutas } from './lib/rutas';
import './index.css';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <LoadingSpinner />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

const HomeRedirect: React.FC = () => {
  const stored = getStoredProdId();
  if (stored) {
    return <Navigate to={rutas.inicio(stored)} replace />;
  }
  return <Navigate to={rutas.productores()} replace />;
};

/** /estructura/cañaverales → /estructura/canaverales (sin ñ) */
const RedirectCanaveralesSinEnie: React.FC = () => {
  const { pathname, search, hash } = useLocation();
  const fixed = pathname
    .replace(/\/estructura\/cañaverales/g, '/estructura/canaverales')
    .replace(/\/estructura\/ca%C3%B1averales/gi, '/estructura/canaverales');
  return <Navigate to={`${fixed}${search}${hash}`} replace />;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="dark">
          <Routes>
            <Route path="/login" element={<LoginScreen />} />

            <Route
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<HomeRedirect />} />
              <Route path="/productores" element={<Productores />} />
              <Route path="/productores/nuevo" element={<ProductorForm />} />
              <Route path="/productores/:prodId/editar" element={<ProductorForm />} />
              <Route path="/configuracion" element={<Configuracion />} />
              <Route path="/configuracion/tareas" element={<PlantillasTareas />} />

              <Route
                path="/productor/:prodId"
                element={
                  <ProductorProvider>
                    <Outlet />
                  </ProductorProvider>
                }
              >
                <Route path="estructura" element={<ProductorHub />} />
                <Route path="estructura/establecimientos" element={<EstablecimientosLista />} />
                <Route
                  path="estructura/establecimientos/:estId"
                  element={<EstablecimientoEstructura />}
                />
                <Route path="estructura/lotes" element={<LotesLista />} />

                {/*
                  CRÍTICO: React Router NO matchea rutas si el nombre del param tiene "ñ".
                  Usar SOLO :canaveralId (ASCII). Paths planos (no anidados con multi-segment).
                */}
                <Route path="estructura/canaverales" element={<CañaveralesLista />} />
                <Route path="estructura/canaverales/nuevo" element={<CañaveralForm />} />
                <Route
                  path="estructura/canaverales/:estId/:loteId/:canaveralId/editar"
                  element={<CañaveralForm />}
                />
                <Route
                  path="estructura/canaverales/:estId/:loteId/:canaveralId/tarea/nueva"
                  element={<TareaCañaveralForm />}
                />
                <Route
                  path="estructura/canaverales/:estId/:loteId/:canaveralId/tarea/:tareaId"
                  element={<TareaCañaveralDetail />}
                />
                <Route
                  path="estructura/canaverales/:estId/:loteId/:canaveralId"
                  element={<CañaveralDetail />}
                />
                {/* Redirect path viejo con ñ */}
                <Route path="estructura/cañaverales/*" element={<RedirectCanaveralesSinEnie />} />
                <Route path="estructura/cañaverales" element={<RedirectCanaveralesSinEnie />} />

                <Route path="estructura/importar" element={<ImportarEstructura />} />
                <Route path="estructura/importar-cañaverales" element={<ImportarCañaverales />} />
                <Route path="estructura/papelera" element={<Papelera />} />
                <Route path="estructura/historial" element={<HistorialCambios />} />
                <Route path="mapas" element={<Navigate to=".." relative="path" replace />} />
                <Route path="configurar" element={<ConfigurarEmpresa />} />
                <Route path="guia" element={<GuiaEmpresa />} />
                <Route path="gestion-zafra" element={<GestionZafra />} />
                <Route path="gestion-economica" element={<GestionEconomica />} />
                <Route path="canaroi" element={<CanaroiScreen />} />
                <Route path="establecimiento/nuevo" element={<EstablecimientoForm />} />
                <Route path="establecimientos/:estId/editar" element={<EstablecimientoForm />} />

                <Route
                  index
                  element={
                    <OnboardingGuard>
                      <Dashboard />
                    </OnboardingGuard>
                  }
                />

                <Route path="lotes/nuevo" element={<LoteForm />} />
                <Route path="lote/:estId/:loteId/editar" element={<LoteForm />} />
                <Route path="lote/:estId/:loteId" element={<LoteDetail />} />

                <Route path="tareas" element={<TareasCentro />} />
                <Route path="tareas/ordenes" element={<OrdenesTrabajoLista />} />
                <Route path="tareas/ordenes/nueva" element={<OrdenTrabajoNueva />} />
                <Route path="tareas/ordenes/:otId" element={<OrdenTrabajoDetail />} />
                <Route path="tareas/canaveral/nueva" element={<SeleccionarCañaveralTarea />} />
                <Route path="tareas/canaveral" element={<TareasCañaveralLista />} />
                <Route path="tareas/zafra/nueva" element={<SeleccionarZafraTarea />} />
                <Route path="tareas/zafra" element={<TareasZafraLista />} />
                <Route path="datos" element={<DatosProductor />} />

                <Route path="zafras" element={<Zafras />} />
                <Route
                  path="zafra/:estId/:loteId/:canaveralId/:zafraId/tarea/nueva"
                  element={<TareaForm />}
                />
                <Route
                  path="zafra/:estId/:loteId/:canaveralId/:zafraId/tarea/:tareaId"
                  element={<TareaDetail />}
                />
                <Route
                  path="zafra/:estId/:loteId/:canaveralId/:zafraId/simulador"
                  element={<CanaroiScreen />}
                />
                <Route
                  path="zafra/:estId/:loteId/:canaveralId/:zafraId"
                  element={<ZafraDetail />}
                />

                {/* 404 local: NO redirigir al resumen (eso rompía ver/editar cañaverales) */}
                <Route
                  path="*"
                  element={
                    <div className="py-20 text-center">
                      <p className="mb-2 text-lg text-white">Página no encontrada</p>
                      <p className="mb-6 text-sm text-gray-400">
                        La ruta no existe. Usá el menú lateral para navegar.
                      </p>
                      <a href="/" className="btn-primary inline-flex">
                        Ir al inicio
                      </a>
                    </div>
                  }
                />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;