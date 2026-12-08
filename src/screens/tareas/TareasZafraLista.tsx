import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { useEconomiaHabilitada } from '../../hooks/useEconomia';
import {
  tareasListadoService,
  TareaZafraConContexto,
  FiltrosTareas,
} from '../../services/tareasListadoService';
import { establecimientoService } from '../../services/establecimientoService';
import { loteService } from '../../services/loteService';
import { CATEGORIAS_TAREA, CATEGORIA_TAREA_LABELS } from '../../lib/seedPlantillas';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { Establecimiento, Lote } from '../../types';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { EstructuraPageHeader } from '../../components/EstructuraPageHeader';
import { FiltrosTareasPanel } from '../../components/FiltrosTareasPanel';
import { TareaEstadoBadge } from '../../components/TareaEstadoBadge';

export const TareasZafraLista: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const economiaOn = useEconomiaHabilitada();
  const [tareas, setTareas] = useState<TareaZafraConContexto[]>([]);
  const [establecimientos, setEstablecimientos] = useState<Establecimiento[]>([]);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [filtros, setFiltros] = useState<FiltrosTareas>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId) return;
      try {
        setLoading(true);
        const [tareasData, ests] = await Promise.all([
          tareasListadoService.getTodasTareasZafra(user.uid, prodId),
          establecimientoService.getEstablecimientos(user.uid, prodId),
        ]);
        const lotesAll: Lote[] = [];
        for (const est of ests) {
          const lotesEst = await loteService.getLotesByEstablecimiento(user.uid, prodId, est.id);
          lotesAll.push(...lotesEst);
        }
        setTareas(tareasData);
        setEstablecimientos(ests);
        setLotes(lotesAll);
      } catch (err) {
        setError(mensajeError(err, mensajes.generico.errorCargar));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, prodId]);

  const filtradas = useMemo(
    () => tareasListadoService.filtrarTareasZafra(tareas, filtros),
    [tareas, filtros]
  );

  if (loadingProductor) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  return (
    <div className="animate-fade-in">
      <EstructuraPageHeader
        titulo="Tareas de zafra"
        icono={ClipboardList}
        subtitulo={`${productor?.nombre ?? 'Empresa'} · Labores de campaña`}
        volverTo={rutas.tareasCentro(prodId)}
        volverLabel="Volver a tareas"
        crearTo={rutas.tareaZafraSeleccionar(prodId)}
        crearLabel="Crear tarea"
      />

      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      <FiltrosTareasPanel
        filtros={filtros}
        onChange={setFiltros}
        establecimientos={establecimientos}
        lotes={lotes}
        opcionesTipo={CATEGORIAS_TAREA.map((c) => ({
          value: c,
          label: CATEGORIA_TAREA_LABELS[c],
        }))}
        labelTipo="Categoría"
      />

      {loading ? (
        <LoadingSpinner className="py-20" />
      ) : filtradas.length === 0 ? (
        <div className="py-20 text-center">
          <ClipboardList className="mx-auto mb-4 h-16 w-16 text-gray-600" />
          <p className="text-gray-400">No hay tareas de zafra para mostrar.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-850">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-850 bg-surface text-gray-400">
              <tr>
                <th className="px-5 py-3 font-medium">Tarea</th>
                <th className="px-5 py-3 font-medium">Categoría</th>
                <th className="px-5 py-3 font-medium">Zafra / Cañaveral</th>
                <th className="px-5 py-3 font-medium">Estado</th>
                <th className="px-5 py-3 font-medium">Fecha</th>
                {economiaOn && <th className="px-5 py-3 font-medium">Costo</th>}
              </tr>
            </thead>
            <tbody>
              {filtradas.map((t) => (
                <tr key={t.id} className="border-b border-gray-850/50 bg-background/50">
                  <td className="px-5 py-4">
                    <Link
                      to={rutas.tarea(
                        prodId,
                        t.estId,
                        t.loteId,
                        t.cañaveralId,
                        t.zafraId,
                        t.id
                      )}
                      className="font-medium text-white hover:text-accent"
                    >
                      {t.nombre}
                    </Link>
                  </td>
                  <td className="px-5 py-4 text-gray-300">
                    {CATEGORIA_TAREA_LABELS[t.categoria]}
                  </td>
                  <td className="px-5 py-4 text-gray-400">
                    <span className="block">
                      Zafra {t.zafraPeriodo} · {t.cañaveralNombre}
                    </span>
                    <span className="text-xs">
                      {t.estNombre} · {t.loteNombre}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <TareaEstadoBadge estado={t.estado} />
                  </td>
                  <td className="px-5 py-4 text-gray-400">
                    {t.createdAt.toDate().toLocaleDateString('es-AR')}
                  </td>
                  {economiaOn && (
                    <td className="px-5 py-4 font-mono text-accent">
                      USD {t.costoTotal.toFixed(2)}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};