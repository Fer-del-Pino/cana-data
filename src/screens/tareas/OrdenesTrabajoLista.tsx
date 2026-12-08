import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ClipboardList, FileStack, Plus } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { ordenTrabajoService } from '../../services/ordenTrabajoService';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { OrdenTrabajo } from '../../types';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { ErrorAviso } from '../../components/ErrorAviso';
import { EstructuraPageHeader } from '../../components/EstructuraPageHeader';

const estadoOtClass: Record<OrdenTrabajo['estado'], string> = {
  ABIERTA: 'bg-success/10 text-success',
  CERRADA: 'bg-gray-850 text-gray-400',
  ANULADA: 'bg-danger/10 text-danger',
};

export const OrdenesTrabajoLista: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const [lista, setLista] = useState<OrdenTrabajo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reintento, setReintento] = useState(0);

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId) return;
      try {
        setLoading(true);
        setError(null);
        setLista(await ordenTrabajoService.listar(user.uid, prodId));
      } catch (err) {
        setError(mensajeError(err, mensajes.generico.errorCargar));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, prodId, reintento]);

  if (loadingProductor) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  return (
    <div className="animate-fade-in">
      <EstructuraPageHeader
        titulo="Órdenes de trabajo"
        subtitulo={`${productor?.nombre ?? 'Empresa'} · Tareas de zafra agrupadas`}
        icono={FileStack}
        volverTo={rutas.tareasCentro(prodId)}
        volverLabel="Volver a tareas"
        crearTo={rutas.ordenTrabajoNueva(prodId)}
        crearLabel="Nueva OT"
      />

      <p className="mb-6 text-sm text-gray-400">
        Una OT agrupa varias tareas de zafra (p. ej. la misma plantilla en muchos cañaverales) con
        fecha y responsable. Cada tarea sigue contando costos en su zafra.
      </p>

      {error && (
        <div className="mb-4">
          <ErrorAviso mensaje={error} onRetry={() => setReintento((n) => n + 1)} />
        </div>
      )}

      {loading ? (
        <LoadingSpinner className="py-20" />
      ) : lista.length === 0 ? (
        <div className="py-16 text-center">
          <ClipboardList className="mx-auto mb-4 h-12 w-12 text-gray-600" />
          <p className="mb-4 text-gray-400">Todavía no hay órdenes de trabajo.</p>
          <Link
            to={rutas.ordenTrabajoNueva(prodId)}
            className="btn-primary inline-flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Crear primera OT
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {lista.map((ot) => {
            const enPlan = ot.resumenEstados?.EN_PLAN ?? 0;
            const aprob = ot.resumenEstados?.PLAN_APROBADO ?? 0;
            const ejec = ot.resumenEstados?.LABOR_EJECUTADA ?? 0;
            return (
              <Link
                key={ot.id}
                to={rutas.ordenTrabajo(prodId, ot.id)}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-850 bg-surface p-5 transition-colors hover:border-accent/40"
              >
                <div className="min-w-0">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-accent">{ot.codigo}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${estadoOtClass[ot.estado]}`}
                    >
                      {ot.estado}
                    </span>
                  </div>
                  <p className="font-semibold text-white">{ot.titulo}</p>
                  <p className="mt-1 text-sm text-gray-400">
                    {ot.plantillaNombre ? `${ot.plantillaNombre} · ` : ''}
                    {ot.cantidadTareas} tarea{ot.cantidadTareas === 1 ? '' : 's'}
                    {ot.responsable ? ` · ${ot.responsable}` : ''}
                    {ot.fechaPlanificada
                      ? ` · ${ot.fechaPlanificada.toDate().toLocaleDateString('es-AR')}`
                      : ''}
                  </p>
                </div>
                <div className="text-right text-xs text-gray-500">
                  <p>
                    En plan {enPlan} · Aprob. {aprob} · Ejec. {ejec}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};
