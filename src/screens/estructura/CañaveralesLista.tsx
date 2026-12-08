import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Sprout, Plus, ChevronRight, Pencil, FileSpreadsheet, Trash2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { estructuraService, CañaveralConContexto } from '../../services/estructuraService';
import { papeleraService } from '../../services/papeleraService';
import { EDAD_CAÑAVERAL_LABELS } from '../../lib/edadCañaveral';
import { labelCañaveral } from '../../lib/nombreCañaveral';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { ErrorAviso } from '../../components/ErrorAviso';
import { EstructuraPageHeader } from '../../components/EstructuraPageHeader';

export const CañaveralesLista: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const [lista, setLista] = useState<CañaveralConContexto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [eliminando, setEliminando] = useState<string | null>(null);

  const load = async () => {
    if (!user || !prodId) return;
    try {
      setLoading(true);
      setError(null);
      setLista(await estructuraService.getCañaveralesConContexto(user.uid, prodId));
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCargarCañaveral));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [user, prodId]);

  /** Siempre ASCII: estructura/canaverales/... (nunca "cañaverales" con ñ) */
  const urlVer = (c: CañaveralConContexto) =>
    prodId && c.estId && c.loteId && c.id
      ? rutas.cañaveral(prodId, c.estId, c.loteId, c.id)
      : '#';

  const urlEditar = (c: CañaveralConContexto) =>
    prodId && c.estId && c.loteId && c.id
      ? rutas.cañaveralEditar(prodId, c.estId, c.loteId, c.id)
      : '#';

  const handleEliminar = async (c: CañaveralConContexto) => {
    if (!user || !prodId) return;
    if (
      !confirm(
        `¿Enviar el cañaveral "${c.nombre}" a la papelera?\n\nPodés restaurarlo desde Papelera en el menú lateral.`
      )
    ) {
      return;
    }
    try {
      setEliminando(c.id);
      setError(null);
      await papeleraService.eliminarCañaveral(user.uid, prodId, c.estId, c.loteId, c.id, {
        nombre: user.nombre,
        email: user.email,
      });
      await load();
    } catch (err) {
      setError(mensajeError(err, 'No se pudo eliminar el cañaveral.'));
    } finally {
      setEliminando(null);
    }
  };

  if (loadingProductor) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  return (
    <div className="animate-fade-in">
      <EstructuraPageHeader
        titulo="Cañaverales"
        icono={Sprout}
        subtitulo={`${productor?.nombre ?? 'Empresa'} · Estructura`}
        volverTo={rutas.inicio(prodId)}
        volverLabel="Volver al resumen"
        crearTo={rutas.cañaveralNuevoDirecto(prodId)}
        crearLabel="Crear cañaveral"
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
          <Sprout className="mx-auto mb-4 h-16 w-16 text-gray-600" />
          <p className="mb-6 text-gray-400">{mensajes.cañaveral.sinCañaverales}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to={rutas.cañaveralNuevoDirecto(prodId)}
              className="btn-primary inline-flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Crear cañaveral
            </Link>
            <Link
              to={rutas.importarCañaverales(prodId)}
              className="btn-secondary inline-flex items-center gap-2"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Importar Excel
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {lista.map((c) => (
            <div
              key={`${c.estId}-${c.loteId}-${c.id}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-850 bg-surface p-5"
            >
              <Link
                to={urlVer(c)}
                className="min-w-0 flex-1 text-left transition-colors hover:opacity-90"
              >
                <p className="font-semibold text-white">
                  {labelCañaveral(c, c.loteNombre)}
                </p>
                <p className="text-sm text-gray-400">
                  {c.estNombre} · {c.superficieHa.toFixed(2)} ha ·{' '}
                  {EDAD_CAÑAVERAL_LABELS[c.edad]}
                </p>
              </Link>
              <div className="flex items-center gap-2">
                <Link
                  to={urlEditar(c)}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-850 px-3 py-2 text-sm text-gray-300 transition-colors hover:border-accent/50 hover:text-white"
                >
                  <Pencil className="h-4 w-4" />
                  Editar
                </Link>
                <button
                  type="button"
                  onClick={() => handleEliminar(c)}
                  disabled={eliminando === c.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-danger/30 px-3 py-2 text-sm text-danger hover:bg-danger/10 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                  {eliminando === c.id ? '...' : 'Eliminar'}
                </button>
                <Link
                  to={urlVer(c)}
                  className="rounded-lg p-2 text-accent hover:bg-accent/10"
                  title="Ver detalle"
                >
                  <ChevronRight className="h-5 w-5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
