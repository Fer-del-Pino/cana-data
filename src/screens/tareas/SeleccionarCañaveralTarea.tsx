import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Sprout, ChevronRight } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { estructuraService, CañaveralConContexto } from '../../services/estructuraService';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { EstructuraPageHeader } from '../../components/EstructuraPageHeader';

export const SeleccionarCañaveralTarea: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const [lista, setLista] = useState<CañaveralConContexto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId) return;
      try {
        setLista(await estructuraService.getCañaveralesConContexto(user.uid, prodId));
      } catch (err) {
        setError(mensajeError(err, mensajes.pantallas.errorCargarCañaveral));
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
        titulo="Crear tarea de cañaveral"
        subtitulo={`${productor?.nombre ?? 'Productor'} · Elegí el cañaveral`}
        volverTo={rutas.tareasCañaveralLista(prodId)}
        volverLabel="Ver todas las tareas"
      />

      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      {loading ? (
        <LoadingSpinner className="py-20" />
      ) : lista.length === 0 ? (
        <p className="py-12 text-center text-gray-400">No hay cañaverales. Creá uno primero.</p>
      ) : (
        <div className="space-y-2">
          {lista.map((c) => (
            <Link
              key={c.id}
              to={rutas.tareaCañaveralNueva(prodId, c.estId, c.loteId, c.id)}
              className="flex items-center justify-between rounded-xl border border-gray-850 bg-surface p-4 transition-colors hover:border-accent/50"
            >
              <div className="flex items-center gap-3">
                <Sprout className="h-5 w-5 text-accent" />
                <div>
                  <p className="font-medium text-white">{c.nombre}</p>
                  <p className="text-sm text-gray-400">
                    {c.estNombre} · {c.loteNombre}
                  </p>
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