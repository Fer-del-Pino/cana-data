import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Calendar, ChevronRight } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { zafraService, ZafraConContexto, getZafraPeriodo } from '../../services/zafraService';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { EstructuraPageHeader } from '../../components/EstructuraPageHeader';

export const SeleccionarZafraTarea: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const [zafras, setZafras] = useState<ZafraConContexto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId) return;
      try {
        const abiertas = await zafraService.getZafrasAbiertas(user.uid, prodId);
        setZafras(abiertas);
      } catch (err) {
        setError(mensajeError(err, mensajes.pantallas.errorCargarZafras));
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
        titulo="Crear tarea de zafra"
        subtitulo={`${productor?.nombre ?? 'Productor'} · Elegí una zafra abierta`}
        volverTo={rutas.tareasZafraLista(prodId)}
        volverLabel="Ver todas las tareas"
      />

      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      {loading ? (
        <LoadingSpinner className="py-20" />
      ) : zafras.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-gray-400">
            No hay zafras en estado <strong className="text-white">Abierta</strong>.
          </p>
          <p className="mt-2 text-sm text-gray-500">
            Las zafras cerradas no permiten nuevas tareas. Abrí una zafra del período actual
            o revisá el listado de Zafras.
          </p>
          <Link to={rutas.zafras(prodId)} className="mt-4 inline-block text-accent hover:underline">
            Ir a Zafras
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {zafras.map((z) => (
            <Link
              key={z.id}
              to={rutas.tareaNueva(prodId, z.estId, z.loteId, z.cañaveralId, z.id)}
              className="flex items-center justify-between rounded-xl border border-gray-850 bg-surface p-4 transition-colors hover:border-accent/50"
            >
              <div className="flex items-center gap-3">
                <Calendar className="h-5 w-5 text-accent" />
                <div>
                  <p className="font-medium text-white">
                    Zafra {getZafraPeriodo(z)} · {z.cañaveralNombre}
                  </p>
                  <p className="text-sm text-success">Abierta</p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-gray-500" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};