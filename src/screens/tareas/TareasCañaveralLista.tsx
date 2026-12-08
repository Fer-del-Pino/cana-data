import React, { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ClipboardList, Sprout } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { useEconomiaHabilitada } from '../../hooks/useEconomia';
import {
  tareasListadoService,
  TareaCañaveralConContexto,
  FiltrosTareas,
} from '../../services/tareasListadoService';
import { establecimientoService } from '../../services/establecimientoService';
import { loteService } from '../../services/loteService';
import { TIPO_TAREA_CAÑAVERAL_LABELS } from '../../lib/tipoTareaCañaveral';
import { TareaEstadoBadge } from '../../components/TareaEstadoBadge';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { Establecimiento, Lote } from '../../types';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { EstructuraPageHeader } from '../../components/EstructuraPageHeader';
import { FiltrosTareasPanel } from '../../components/FiltrosTareasPanel';

export const TareasCañaveralLista: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const economiaOn = useEconomiaHabilitada();
  const navigate = useNavigate();
  const [tareas, setTareas] = useState<TareaCañaveralConContexto[]>([]);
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
          tareasListadoService.getTodasTareasCañaveral(user.uid, prodId),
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
    () => tareasListadoService.filtrarTareasCañaveral(tareas, filtros),
    [tareas, filtros]
  );

  if (loadingProductor) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  return (
    <div className="animate-fade-in">
      <EstructuraPageHeader
        titulo="Tareas de cañaveral"
        icono={Sprout}
        subtitulo={`${productor?.nombre ?? 'Empresa'} · Plantación y preparación de suelo`}
        volverTo={rutas.tareasCentro(prodId)}
        volverLabel="Volver a tareas"
        crearTo={rutas.tareaCañaveralSeleccionar(prodId)}
        crearLabel="Crear tarea"
      />

      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      <FiltrosTareasPanel
        filtros={filtros}
        onChange={setFiltros}
        establecimientos={establecimientos}
        lotes={lotes}
        opcionesTipo={Object.entries(TIPO_TAREA_CAÑAVERAL_LABELS).map(([value, label]) => ({
          value,
          label,
        }))}
        labelTipo="Tipo de tarea"
      />

      {loading ? (
        <LoadingSpinner className="py-20" />
      ) : filtradas.length === 0 ? (
        <div className="py-20 text-center">
          <ClipboardList className="mx-auto mb-4 h-16 w-16 text-gray-600" />
          <p className="text-gray-400">No hay tareas de cañaveral para mostrar.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-850">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-850 bg-surface text-gray-400">
              <tr>
                <th className="px-5 py-3 font-medium">Tarea</th>
                <th className="px-5 py-3 font-medium">Tipo</th>
                <th className="px-5 py-3 font-medium">Ubicación</th>
                <th className="px-5 py-3 font-medium">Estado</th>
                <th className="px-5 py-3 font-medium">Fecha</th>
                {economiaOn && <th className="px-5 py-3 font-medium">Costo</th>}
              </tr>
            </thead>
            <tbody>
              {filtradas.map((t) => (
                <tr
                  key={t.id}
                  className="cursor-pointer border-b border-gray-850/50 bg-background/50 transition-colors hover:bg-surface/80"
                  onClick={() =>
                    navigate(rutas.tareaCañaveral(prodId, t.estId, t.loteId, t.cañaveralId, t.id))
                  }
                >
                  <td className="px-5 py-4 font-medium text-white">{t.nombre}</td>
                  <td className="px-5 py-4 text-gray-300">
                    {TIPO_TAREA_CAÑAVERAL_LABELS[t.tipo]}
                  </td>
                  <td className="px-5 py-4 text-gray-400">
                    <span className="block">{t.cañaveralNombre}</span>
                    <span className="text-xs">
                      {t.estNombre} · {t.loteNombre}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <TareaEstadoBadge estado={t.estado ?? (t.fechaEjecucion ? 'LABOR_EJECUTADA' : 'EN_PLAN')} />
                  </td>
                  <td className="px-5 py-4 text-gray-400">
                    {(t.fechaEjecucion ?? t.createdAt).toDate().toLocaleDateString('es-AR')}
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