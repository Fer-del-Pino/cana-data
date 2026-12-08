import React, { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Play, RotateCcw } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { useEconomiaHabilitada } from '../../hooks/useEconomia';
import { ordenTrabajoService } from '../../services/ordenTrabajoService';
import { tareaService } from '../../services/tareaService';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import {
  ESTADO_TAREA_LABELS,
  EstadoTarea,
  OrdenTrabajo,
  OrdenTrabajoLinea,
  TareaZafra,
} from '../../types';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { TareaEstadoBadge } from '../../components/TareaEstadoBadge';

type LineaConTarea = OrdenTrabajoLinea & { tarea: TareaZafra | null };

export const OrdenTrabajoDetail: React.FC = () => {
  const { otId } = useParams<{ otId: string }>();
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const economiaOn = useEconomiaHabilitada();

  const [ot, setOt] = useState<OrdenTrabajo | null>(null);
  const [lineas, setLineas] = useState<LineaConTarea[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [accionando, setAccionando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!user || !prodId || !otId) return;
    const [otData, lineasData] = await Promise.all([
      ordenTrabajoService.get(user.uid, prodId, otId),
      ordenTrabajoService.getLineas(user.uid, prodId, otId),
    ]);
    if (!otData) {
      setOt(null);
      setLineas([]);
      return;
    }

    const conTareas: LineaConTarea[] = await Promise.all(
      lineasData.map(async (l) => {
        const tarea = await tareaService.getTarea(
          user.uid,
          {
            prodId,
            estId: l.estId,
            loteId: l.loteId,
            cañaveralId: l.cañaveralId,
          },
          l.zafraId,
          l.tareaId
        );
        return { ...l, tarea };
      })
    );

    setOt(await ordenTrabajoService.recalcularResumen(user.uid, prodId, otId));
    setLineas(conTareas);
  }, [user, prodId, otId]);

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId || !otId) return;
      try {
        setLoading(true);
        setError(null);
        await reload();
      } catch (err) {
        setError(mensajeError(err, mensajes.generico.errorCargar));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, prodId, otId, reload]);

  const toggle = (lineaId: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(lineaId)) next.delete(lineaId);
      else next.add(lineaId);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === lineas.length) setSelected(new Set());
    else setSelected(new Set(lineas.map((l) => l.id)));
  };

  const bulk = async (nuevoEstado: EstadoTarea) => {
    if (!user || !prodId || !otId) return;
    const target = lineas.filter((l) => selected.has(l.id));
    if (target.length === 0) {
      setError('Seleccioná al menos una línea.');
      return;
    }
    try {
      setAccionando(true);
      setError(null);
      await ordenTrabajoService.cambiarEstadoMasivo(
        user.uid,
        prodId,
        otId,
        target,
        nuevoEstado
      );
      setSelected(new Set());
      await reload();
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCambiarEstado));
    } finally {
      setAccionando(false);
    }
  };

  if (loadingProductor) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  if (loading) return <LoadingSpinner className="py-20" />;

  if (!ot || !otId) {
    return (
      <div className="py-20 text-center">
        <p className="mb-4 text-gray-400">Orden de trabajo no encontrada.</p>
        <Link to={rutas.ordenesTrabajo(prodId)} className="btn-primary inline-flex">
          Volver a órdenes
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <Link
        to={rutas.ordenesTrabajo(prodId)}
        className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a órdenes
      </Link>

      <div className="mb-8">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm text-accent">{ot.codigo}</span>
          <span className="rounded-full bg-gray-850 px-2 py-0.5 text-xs text-gray-300">
            {ot.estado}
          </span>
        </div>
        <h1 className="text-2xl font-bold text-white">{ot.titulo}</h1>
        <p className="mt-1 text-gray-400">
          {productor?.nombre ?? 'Empresa'}
          {ot.plantillaNombre ? ` · Labor: ${ot.plantillaNombre}` : ''}
          {ot.responsable ? ` · Resp.: ${ot.responsable}` : ''}
          {ot.fechaPlanificada
            ? ` · ${ot.fechaPlanificada.toDate().toLocaleDateString('es-AR')}`
            : ''}
        </p>
        <p className="mt-2 text-sm text-gray-500">
          En plan {ot.resumenEstados?.EN_PLAN ?? 0} · Aprobadas{' '}
          {ot.resumenEstados?.PLAN_APROBADO ?? 0} · Ejecutadas{' '}
          {ot.resumenEstados?.LABOR_EJECUTADA ?? 0} · Total {ot.cantidadTareas}
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => bulk('PLAN_APROBADO')}
          disabled={accionando || selected.size === 0}
          className="btn-secondary inline-flex items-center gap-2 text-sm disabled:opacity-50"
        >
          <Play className="h-4 w-4" />
          Aprobar plan ({selected.size})
        </button>
        <button
          type="button"
          onClick={() => bulk('LABOR_EJECUTADA')}
          disabled={accionando || selected.size === 0}
          className="btn-secondary inline-flex items-center gap-2 text-sm disabled:opacity-50"
        >
          <CheckCircle className="h-4 w-4" />
          Marcar ejecutadas ({selected.size})
        </button>
        <button
          type="button"
          onClick={() => bulk('EN_PLAN')}
          disabled={accionando || selected.size === 0}
          className="btn-secondary inline-flex items-center gap-2 text-sm disabled:opacity-50"
        >
          <RotateCcw className="h-4 w-4" />
          Volver a plan ({selected.size})
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-850 bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-850 bg-background">
            <tr>
              <th className="px-3 py-3">
                <input
                  type="checkbox"
                  checked={lineas.length > 0 && selected.size === lineas.length}
                  onChange={toggleAll}
                  className="h-4 w-4 rounded border-gray-850 text-accent"
                />
              </th>
              <th className="px-3 py-3 font-medium text-gray-400">Cañaveral / zafra</th>
              <th className="px-3 py-3 font-medium text-gray-400">Labor</th>
              <th className="px-3 py-3 font-medium text-gray-400">Ha</th>
              <th className="px-3 py-3 font-medium text-gray-400">Estado</th>
              {economiaOn && <th className="px-3 py-3 font-medium text-gray-400">Costo</th>}
            </tr>
          </thead>
          <tbody>
            {lineas.map((l) => (
              <tr key={l.id} className="border-b border-gray-850 last:border-0">
                <td className="px-3 py-3">
                  <input
                    type="checkbox"
                    checked={selected.has(l.id)}
                    onChange={() => toggle(l.id)}
                    className="h-4 w-4 rounded border-gray-850 text-accent"
                  />
                </td>
                <td className="px-3 py-3">
                  <Link
                    to={rutas.tarea(
                      prodId,
                      l.estId,
                      l.loteId,
                      l.cañaveralId,
                      l.zafraId,
                      l.tareaId
                    )}
                    className="text-white hover:text-accent"
                  >
                    {l.cañaveralLabel ?? l.cañaveralId}
                  </Link>
                  <p className="text-xs text-gray-500">
                    Zafra {l.zafraPeriodo ?? '—'}
                  </p>
                </td>
                <td className="px-3 py-3 text-gray-300">{l.nombreLabor}</td>
                <td className="px-3 py-3 font-mono text-gray-300">
                  {(l.tarea?.superficieHa ?? l.superficieHa ?? 0).toFixed(2)}
                </td>
                <td className="px-3 py-3">
                  {l.tarea ? (
                    <TareaEstadoBadge estado={l.tarea.estado} />
                  ) : (
                    <span className="text-xs text-danger">Sin tarea</span>
                  )}
                </td>
                {economiaOn && (
                  <td className="px-3 py-3 font-mono text-accent">
                    {l.tarea ? `USD ${l.tarea.costoTotal.toFixed(0)}` : '—'}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-xs text-gray-500">
        Tip: el estado se puede cambiar en masa acá o de a una abriendo cada tarea. Transiciones
        inválidas se omiten ({ESTADO_TAREA_LABELS.EN_PLAN} →{' '}
        {ESTADO_TAREA_LABELS.PLAN_APROBADO} → {ESTADO_TAREA_LABELS.LABOR_EJECUTADA}).
      </p>
    </div>
  );
};
