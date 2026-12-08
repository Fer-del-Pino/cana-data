import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Layers, Pencil, Map, Trash2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { establecimientoService } from '../../services/establecimientoService';
import { papeleraService } from '../../services/papeleraService';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { Establecimiento } from '../../types';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { ErrorAviso } from '../../components/ErrorAviso';
import { EstructuraPageHeader } from '../../components/EstructuraPageHeader';

export const EstablecimientosLista: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const [lista, setLista] = useState<Establecimiento[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [eliminando, setEliminando] = useState<string | null>(null);

  const load = async () => {
    if (!user || !prodId) return;
    try {
      setLoading(true);
      setError(null);
      setLista(await establecimientoService.getEstablecimientos(user.uid, prodId));
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCargarEstablecimientos));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [user, prodId]);

  const handleEliminar = async (est: Establecimiento) => {
    if (!user || !prodId) return;
    if (
      !confirm(
        `¿Enviar "${est.nombre}" a la papelera?\n\nTambién se enviarán sus lotes y cañaverales. Podés restaurarlo desde Papelera.`
      )
    ) {
      return;
    }
    try {
      setEliminando(est.id);
      setError(null);
      await papeleraService.eliminarEstablecimiento(user.uid, prodId, est.id, {
        nombre: user.nombre,
        email: user.email,
      });
      await load();
    } catch (err) {
      setError(mensajeError(err, 'No se pudo eliminar el establecimiento.'));
    } finally {
      setEliminando(null);
    }
  };

  if (loadingProductor) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  return (
    <div className="animate-fade-in">
      <EstructuraPageHeader
        titulo="Establecimientos"
        icono={Layers}
        subtitulo={`${productor?.nombre ?? 'Empresa'} · Estructura`}
        volverTo={rutas.productorEstructura(prodId)}
        volverLabel="Volver a la empresa"
        crearTo={rutas.establecimientoNuevo(prodId)}
        crearLabel="Crear establecimiento"
      />

      {error && (
        <div className="mb-4">
          <ErrorAviso mensaje={error} onRetry={load} />
        </div>
      )}

      {loading ? (
        <LoadingSpinner className="py-20" />
      ) : lista.length === 0 ? (
        <div className="py-20 text-center">
          <Layers className="mx-auto mb-4 h-16 w-16 text-gray-600" />
          <p className="mb-4 text-gray-400">No hay establecimientos registrados.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to={rutas.establecimientoNuevo(prodId)} className="btn-primary">
              Crear establecimiento
            </Link>
            <Link to={rutas.importarEstructura(prodId)} className="btn-secondary">
              Importar desde Excel
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {lista.map((est) => (
            <div
              key={est.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-850 bg-surface p-5"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/20">
                  <Layers className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <p className="font-semibold text-white">{est.nombre}</p>
                  <p className="text-sm text-gray-400">
                    {est.zona}
                    {est.departamento || est.provincia
                      ? ` · ${[est.departamento, est.provincia].filter(Boolean).join(', ')}`
                      : ''}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={rutas.establecimientoEstructura(prodId, est.id)}
                  className="inline-flex items-center gap-2 rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-sm text-accent hover:bg-accent/20"
                >
                  <Map className="h-4 w-4" />
                  Ver
                </Link>
                <Link
                  to={rutas.establecimientoEditar(prodId, est.id)}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-850 px-3 py-2 text-sm text-gray-300 hover:border-accent/50 hover:text-white"
                >
                  <Pencil className="h-4 w-4" />
                  Editar
                </Link>
                <button
                  type="button"
                  onClick={() => handleEliminar(est)}
                  disabled={eliminando === est.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-danger/30 px-3 py-2 text-sm text-danger hover:bg-danger/10 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                  {eliminando === est.id ? '...' : 'Eliminar'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
