import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Play, RotateCcw, Save } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { useEstructuraParams } from '../../hooks/useEstructuraParams';
import { useEconomiaHabilitada } from '../../hooks/useEconomia';
import { tareaCañaveralService } from '../../services/tareaCañaveralService';
import { TIPO_TAREA_CAÑAVERAL_LABELS } from '../../lib/tipoTareaCañaveral';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { EstadoTarea, InsumoTarea, TareaCañaveral } from '../../types';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { TareaEstadoBadge } from '../../components/TareaEstadoBadge';
import { HistorialTareaPanel } from '../../components/HistorialTareaPanel';

export const TareaCañaveralDetail: React.FC = () => {
  const { estId, loteId, cañaveralId, tareaId } = useEstructuraParams();
  const { user } = useAuth();
  const { prodId, loading: loadingProductor } = useProductor();
  const economiaOn = useEconomiaHabilitada();

  const [tarea, setTarea] = useState<TareaCañaveral | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);
  const [nombre, setNombre] = useState('');
  const [notas, setNotas] = useState('');
  const [superficieHa, setSuperficieHa] = useState('');

  const params =
    prodId && estId && loteId && cañaveralId
      ? { prodId, estId, loteId, cañaveralId }
      : null;

  const cañaveralUrl =
    prodId && estId && loteId && cañaveralId
      ? rutas.cañaveral(prodId, estId, loteId, cañaveralId)
      : '/';
  const tareasListaUrl = prodId ? rutas.tareasCañaveralLista(prodId) : '/';

  const metaUsuario = user ? { nombre: user.nombre, email: user.email } : undefined;

  const reload = async () => {
    if (!user || !params || !tareaId) return;
    const data = await tareaCañaveralService.getTarea(user.uid, params, tareaId);
    setTarea(data);
    if (data) {
      setNombre(data.nombre);
      setNotas(data.notas ?? '');
      setSuperficieHa(String(data.superficieHa));
    }
  };

  useEffect(() => {
    reload().finally(() => setLoading(false));
  }, [user, prodId, estId, loteId, cañaveralId, tareaId]);

  const handleCambiarEstado = async (nuevoEstado: EstadoTarea) => {
    if (!user || !params || !tareaId || !metaUsuario) return;

    if (nuevoEstado === 'EN_PLAN' && !confirm(mensajes.validacion.confirmarVolverPlan)) return;

    try {
      setSaving(true);
      setError(null);
      await tareaCañaveralService.cambiarEstado(
        user.uid,
        params,
        tareaId,
        nuevoEstado,
        metaUsuario
      );
      await reload();
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCambiarEstado));
    } finally {
      setSaving(false);
    }
  };

  const handleGuardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !params || !tareaId || !tarea || !metaUsuario) return;

    const superficie = parseFloat(superficieHa);
    if (isNaN(superficie) || superficie <= 0) {
      setError(mensajes.validacion.superficieInvalida);
      return;
    }

    try {
      setSaving(true);
      setError(null);
      await tareaCañaveralService.updateTarea(
        user.uid,
        params,
        tareaId,
        {
          nombre: nombre.trim(),
          superficieHa: superficie,
          notas: notas || undefined,
        },
        metaUsuario
      );
      setEditando(false);
      await reload();
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorGuardar));
    } finally {
      setSaving(false);
    }
  };

  if (loadingProductor || loading) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  if (!tarea) {
    return (
      <div className="py-20 text-center">
        <p className="mb-4 text-gray-400">Tarea no encontrada</p>
        <Link to={cañaveralUrl} className="btn-primary inline-flex">
          Volver al cañaveral
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex flex-wrap gap-4 text-sm">
        <Link
          to={tareasListaUrl}
          className="inline-flex items-center gap-2 text-gray-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a tareas de cañaveral
        </Link>
        <Link to={cañaveralUrl} className="text-gray-500 hover:text-accent">
          Ver cañaveral
        </Link>
      </div>

      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white">{tarea.nombre}</h1>
            <TareaEstadoBadge estado={tarea.estado} />
          </div>
          <p className="text-gray-400">{TIPO_TAREA_CAÑAVERAL_LABELS[tarea.tipo]}</p>
        </div>
        {economiaOn && (
          <p className="font-mono text-xl font-semibold text-accent">
            USD {tarea.costoTotal.toFixed(2)}
          </p>
        )}
      </div>

      {!editando && (
        <div className="mb-6 flex flex-wrap gap-2">
          {tarea.estado === 'EN_PLAN' && (
            <button
              type="button"
              onClick={() => handleCambiarEstado('PLAN_APROBADO')}
              disabled={saving}
              className="btn-secondary inline-flex items-center gap-2 text-sm"
            >
              <CheckCircle className="h-4 w-4" />
              Aprobar plan
            </button>
          )}
          {tarea.estado === 'PLAN_APROBADO' && (
            <>
              <button
                type="button"
                onClick={() => handleCambiarEstado('LABOR_EJECUTADA')}
                disabled={saving}
                className="btn-primary inline-flex items-center gap-2 text-sm"
              >
                <Play className="h-4 w-4" />
                Marcar ejecutada
              </button>
              <button
                type="button"
                onClick={() => handleCambiarEstado('EN_PLAN')}
                disabled={saving}
                className="btn-secondary inline-flex items-center gap-2 text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                Volver a plan
              </button>
            </>
          )}
        </div>
      )}

      {!editando ? (
        <>
          <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            {tarea.fechaEjecucion && (
              <div className="card">
                <p className="text-sm text-gray-400">Fecha de ejecución</p>
                <p className="font-mono text-lg text-white">
                  {tarea.fechaEjecucion.toDate().toLocaleDateString('es-AR')}
                </p>
              </div>
            )}
            <div className="card">
              <p className="text-sm text-gray-400">Superficie</p>
              <p className="font-mono text-lg text-white">{tarea.superficieHa.toFixed(2)} ha</p>
            </div>
            {economiaOn && (
              <>
                <div className="card">
                  <p className="text-sm text-gray-400">M.O. / ha</p>
                  <p className="font-mono text-lg text-white">
                    USD {tarea.costoManoObraHa.toFixed(2)}
                  </p>
                </div>
                <div className="card">
                  <p className="text-sm text-gray-400">Maquinaria / ha</p>
                  <p className="font-mono text-lg text-white">
                    USD {tarea.costoMaquinariaHa.toFixed(2)}
                  </p>
                </div>
                <div className="card">
                  <p className="text-sm text-gray-400">Contratista / ha</p>
                  <p className="font-mono text-lg text-white">
                    USD {tarea.costoContratistaHa.toFixed(2)}
                  </p>
                </div>
              </>
            )}
          </div>

          {tarea.insumos.length > 0 && (
            <div className="mb-8 rounded-xl border border-gray-850 bg-surface p-6">
              <h2 className="mb-4 text-lg font-semibold text-white">Insumos</h2>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-850 text-gray-400">
                    <th className="pb-2 text-left">Nombre</th>
                    <th className="pb-2 text-right">Dosis/ha</th>
                    {economiaOn && (
                      <>
                        <th className="pb-2 text-right">USD/unidad</th>
                        <th className="pb-2 text-right">Subtotal</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {tarea.insumos.map((i: InsumoTarea & { subtotal?: number }, idx) => (
                    <tr key={idx} className="border-b border-gray-850 last:border-0">
                      <td className="py-2 text-white">{i.nombre}</td>
                      <td className="py-2 text-right font-mono text-gray-300">{i.dosisHa}</td>
                      {economiaOn && (
                        <>
                          <td className="py-2 text-right font-mono text-gray-300">
                            {i.costoUnitario}
                          </td>
                          <td className="py-2 text-right font-mono text-accent">
                            USD {(i.subtotal ?? 0).toFixed(2)}
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tarea.notas && (
            <div className="mb-6 rounded-xl border border-gray-850 bg-surface p-6">
              <h2 className="mb-2 text-sm font-medium text-gray-400">Notas</h2>
              <p className="text-white">{tarea.notas}</p>
            </div>
          )}

          <button type="button" onClick={() => setEditando(true)} className="btn-secondary mb-8">
            Editar tarea
          </button>

          <HistorialTareaPanel historial={tarea.historial ?? []} />
        </>
      ) : (
        <form onSubmit={handleGuardar} className="max-w-xl space-y-5 rounded-xl border border-gray-850 bg-surface p-6">
          <div>
            <label className="label">Nombre</label>
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} className="input-field" required />
          </div>
          <div>
            <label className="label">Superficie (ha)</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={superficieHa}
              onChange={(e) => setSuperficieHa(e.target.value)}
              className="input-field font-mono"
              required
            />
          </div>
          <div>
            <label className="label">Notas</label>
            <textarea value={notas} onChange={(e) => setNotas(e.target.value)} className="input-field min-h-[80px]" />
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
              <Save className="h-4 w-4" />
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
            <button type="button" onClick={() => setEditando(false)} className="btn-secondary">
              Cancelar
            </button>
          </div>
        </form>
      )}

      {error && !editando && <p className="mt-4 text-sm text-danger">{error}</p>}
    </div>
  );
};