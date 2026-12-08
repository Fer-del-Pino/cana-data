import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Layers,
  MapPin,
  Sprout,
  Pencil,
  Upload,
  FileSpreadsheet,
  BookOpen,
  LayoutDashboard,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { estructuraService } from '../../services/estructuraService';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { EstructuraPageHeader } from '../../components/EstructuraPageHeader';

/**
 * Pantalla de administración de la empresa (import / guía).
 * El día a día (mapa, listas) está en Resumen y en el menú Estructura.
 */
export const ProductorHub: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const [resumen, setResumen] = useState({
    establecimientos: 0,
    lotes: 0,
    cañaverales: 0,
    superficieTotal: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId) return;
      try {
        setLoading(true);
        setResumen(await estructuraService.getResumen(user.uid, prodId));
      } catch (err) {
        setError(mensajeError(err, mensajes.generico.errorCargar));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, prodId]);

  if (loadingProductor) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  return (
    <div className="animate-fade-in">
      <EstructuraPageHeader
        titulo={productor?.nombre ?? mensajes.empresa.fallbackNombre}
        subtitulo="Administración de la empresa"
        icono={LayoutDashboard}
        volverTo={rutas.inicio(prodId)}
        volverLabel="Volver al resumen"
        accionExtra={
          <Link
            to={rutas.productorEditar(prodId)}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-850 px-4 py-2 text-sm text-gray-300 hover:border-accent/50 hover:text-white"
          >
            <Pencil className="h-4 w-4" />
            Editar datos
          </Link>
        }
      />

      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      {loading ? (
        <LoadingSpinner className="py-12" />
      ) : (
        <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Link to={rutas.establecimientosLista(prodId)} className="card text-center hover:border-accent/40">
            <Layers className="mx-auto mb-1 h-5 w-5 text-accent" />
            <p className="font-mono text-xl text-white">{resumen.establecimientos}</p>
            <p className="text-xs text-gray-400">Establecimientos</p>
          </Link>
          <Link to={rutas.lotesLista(prodId)} className="card text-center hover:border-accent/40">
            <MapPin className="mx-auto mb-1 h-5 w-5 text-accent" />
            <p className="font-mono text-xl text-white">{resumen.lotes}</p>
            <p className="text-xs text-gray-400">Lotes</p>
          </Link>
          <Link to={rutas.cañaveralesLista(prodId)} className="card text-center hover:border-accent/40">
            <Sprout className="mx-auto mb-1 h-5 w-5 text-accent" />
            <p className="font-mono text-xl text-white">{resumen.cañaverales}</p>
            <p className="text-xs text-gray-400">Cañaverales</p>
          </Link>
          <div className="card text-center">
            <p className="font-mono text-xl text-white">{resumen.superficieTotal.toFixed(0)}</p>
            <p className="text-xs text-gray-400">Ha legales</p>
          </div>
        </div>
      )}

      <div className="max-w-xl space-y-3">
        <p className="text-sm text-gray-400">
          Para el día a día usá el menú lateral: Establecimientos, Lotes y Cañaverales. Acá solo la
          carga masiva y la guía.
        </p>
        <Link
          to={rutas.importarEstructura(prodId)}
          className="flex items-center gap-3 rounded-xl border border-gray-850 bg-surface px-4 py-3 text-sm text-gray-300 hover:border-accent/40"
        >
          <Upload className="h-4 w-4 text-accent" />
          Importar establecimientos y lotes (Excel)
        </Link>
        <Link
          to={rutas.importarCañaverales(prodId)}
          className="flex items-center gap-3 rounded-xl border border-gray-850 bg-surface px-4 py-3 text-sm text-gray-300 hover:border-accent/40"
        >
          <FileSpreadsheet className="h-4 w-4 text-accent" />
          Importar cañaverales (Excel)
        </Link>
        <Link
          to={rutas.guiaEmpresa(prodId)}
          className="flex items-center gap-3 rounded-xl border border-gray-850 bg-surface px-4 py-3 text-sm text-gray-300 hover:border-accent/40"
        >
          <BookOpen className="h-4 w-4 text-accent" />
          Guía de la app
        </Link>
        <Link to={rutas.inicio(prodId)} className="btn-primary mt-4 inline-flex">
          Ir al resumen
        </Link>
      </div>
    </div>
  );
};
