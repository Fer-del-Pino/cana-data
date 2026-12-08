import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, RotateCcw, Play, Pencil, Save } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';
import { useAuth } from '../hooks/useAuth';
import { useProductor } from '../contexts/ProductorContext';
import { useEstructuraParams } from '../hooks/useEstructuraParams';
import { useEconomiaHabilitada } from '../hooks/useEconomia';
import { tareaService } from '../services/tareaService';
import { CATEGORIA_TAREA_LABELS } from '../lib/seedPlantillas';
import { rutas } from '../lib/rutas';
import { mensajeError, mensajes } from '../lib/mensajes';
import { EstadoTarea, TareaZafra } from '../types';
import { TareaEstadoBadge } from '../components/TareaEstadoBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ModalCerrarZafra } from '../components/ModalCerrarZafra';
import { getGestionZafra } from '../lib/gestionZafra';
import { zafraAutomationService } from '../services/zafraAutomationService';

export const TareaDetail: React.FC = () => {
  const { estId, loteId, cañaveralId, zafraId, tareaId } = useEstructuraParams();
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const economiaOn = useEconomiaHabilitada();
  const navigate = useNavigate();

  const [tarea, setTarea] = useState<TareaZafra | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notas, setNotas] = useState('');
  const [fechaEjecucion, setFechaEjecucion] = useState('');
  const [showCerrarSugerencia, setShowCerrarSugerencia] = useState(false);
  const [showModalCierre, setShowModalCierre] = useState(false);
  const [cerrandoZafra, setCerrandoZafra] = useState(false);
  const [mensajeCierre, setMensajeCierre] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);
  const [superficieHa, setSuperficieHa] = useState('');
  const [costoManoObraHa, setCostoManoObraHa] = useState('');
  const [costoMaquinariaHa, setCostoMaquinariaHa] = useState('');
  const [costoContratistaHa, setCostoContratistaHa] = useState('');

  const params =
    prodId && estId && loteId && cañaveralId
      ? { prodId, estId, loteId, cañaveralId }
      : null;

  const zafraUrl =
    prodId && estId && loteId && cañaveralId && zafraId
      ? rutas.zafra(prodId, estId, loteId, cañaveralId, zafraId)
      : '/';

  const reload = async () => {
    if (!user || !params || !zafraId || !tareaId) return;
    const data = await tareaService.getTarea(user.uid, params, zafraId, tareaId);
    setTarea(data);
    if (data) {
      setNotas(data.notas ?? '');
      setFechaEjecucion(
        data.fechaEjecucion
          ? data.fechaEjecucion.toDate().toISOString().split('T')[0]
          : ''
      );
      setSuperficieHa(String(data.superficieHa));
      setCostoManoObraHa(String(data.costoManoObraHa));
      setCostoMaquinariaHa(String(data.costoMaquinariaHa));
      setCostoContratistaHa(String(data.costoContratistaHa));
    }
  };

  useEffect(() => {
    reload().finally(() => setLoading(false));
  }, [user, prodId, estId, loteId, cañaveralId, zafraId, tareaId]);

  const handleCambiarEstado = async (nuevoEstado: EstadoTarea) => {
    if (!user || !params || !zafraId || !tareaId || !tarea) return;

    if (nuevoEstado === 'EN_PLAN' && !confirm(mensajes.validacion.confirmarVolverPlan)) return;

    try {
      setSaving(true);
      setError(null);
      await tareaService.cambiarEstado(user.uid, params, zafraId, tareaId, nuevoEstado);
      await reload();

      if (nuevoEstado === 'LABOR_EJECUTADA' && tarea.categoria === 'COSECHA') {
        const gestion = getGestionZafra(productor);
        if (gestion.modo === 'POR_COSECHA') {
          setShowModalCierre(true);
        } else {
          setShowCerrarSugerencia(true);
        }
      }
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCambiarEstado));
    } finally {
      setSaving(false);
    }
  };

  const handleCerrarZafraCosecha = async (rendimiento: {
    tch: number;
    toneladas: number;
    bolsas: number;
    precioBolsa: number;
  }) => {
    if (!user || !params || !zafraId || !estId || !loteId || !cañaveralId || !prodId) return;

    try {
      setCerrandoZafra(true);
      setError(null);
      const gestion = getGestionZafra(productor);
      const resultado = await zafraAutomationService.cerrarConRendimiento(
        user.uid,
        prodId,
        estId,
        loteId,
        cañaveralId,
        zafraId,
        rendimiento,
        gestion
      );
      setShowModalCierre(false);
      setMensajeCierre(
        resultado.abrioSiguiente
          ? mensajes.gestionZafra.zafraCerradaAbierta
          : mensajes.gestionZafra.zafraCerradaSola
      );
      if (resultado.nuevaZafraId) {
        navigate(
          rutas.zafra(prodId, estId, loteId, cañaveralId, resultado.nuevaZafraId)
        );
      } else {
        navigate(zafraUrl);
      }
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCerrarZafra));
    } finally {
      setCerrandoZafra(false);
    }
  };

  const handleGuardarNotas = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !params || !zafraId || !tareaId || !tarea) return;

    try {
      setSaving(true);
      setError(null);
      const updates: Partial<TareaZafra> = { notas: notas || undefined };
      if (tarea.estado === 'LABOR_EJECUTADA' && fechaEjecucion) {
        updates.fechaEjecucion = Timestamp.fromDate(new Date(fechaEjecucion));
      }
      await tareaService.updateTarea(user.uid, params, zafraId, tareaId, updates);
      await reload();
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorGuardar));
    } finally {
      setSaving(false);
    }
  };

  if (loadingProductor || loading) {
    return <LoadingSpinner className="py-20" />;
  }

  if (!prodId) {
    return <Navigate to={rutas.productores()} replace />;
  }

  if (!tarea) {
    return (
      <div className="py-20 text-center">
        <p className="mb-4 text-gray-400">Tarea no encontrada</p>
        <Link to={zafraUrl} className="btn-primary inline-flex">
          Volver a la zafra
        </Link>
      </div>
    );
  }

  const soloNotas = tarea.estado === 'LABOR_EJECUTADA';
  const puedeEditar = tarea.estado === 'EN_PLAN' || tarea.estado === 'PLAN_APROBADO';

  const handleGuardarEdicion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !params || !zafraId || !tareaId || !tarea) return;

    const superficie = parseFloat(superficieHa);
    if (isNaN(superficie) || superficie <= 0) {
      setError(mensajes.validacion.superficieInvalida);
      return;
    }

    try {
      setSaving(true);
      setError(null);
      await tareaService.updateTarea(user.uid, params, zafraId, tareaId, {
        superficieHa: superficie,
        costoManoObraHa: parseFloat(costoManoObraHa) || 0,
        costoMaquinariaHa: parseFloat(costoMaquinariaHa) || 0,
        costoContratistaHa: parseFloat(costoContratistaHa) || 0,
      });
      setEditando(false);
      await reload();
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorGuardar));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <Link
        to={zafraUrl}
        className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a la zafra
      </Link>

      <div className="mb-8 flex items-start justify-between">
        <div>
          <div className="mb-2 flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white">{tarea.nombre}</h1>
            <TareaEstadoBadge estado={tarea.estado} />
          </div>
          <p className="text-gray-400">{CATEGORIA_TAREA_LABELS[tarea.categoria]}</p>
        </div>
        {economiaOn && (
          <p className="font-mono text-xl font-semibold text-accent">
            USD {tarea.costoTotal.toFixed(2)}
          </p>
        )}
      </div>

      <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="card">
          <p className="text-sm text-gray-400">Superficie</p>
          <p className="font-mono text-lg text-white">{tarea.superficieHa.toFixed(2)} ha</p>
        </div>
        {economiaOn && (
          <>
            <div className="card">
              <p className="text-sm text-gray-400">M.O. / ha</p>
              <p className="font-mono text-lg text-white">USD {tarea.costoManoObraHa.toFixed(2)}</p>
            </div>
            <div className="card">
              <p className="text-sm text-gray-400">Maquinaria / ha</p>
              <p className="font-mono text-lg text-white">USD {tarea.costoMaquinariaHa.toFixed(2)}</p>
            </div>
            <div className="card">
              <p className="text-sm text-gray-400">Contratista / ha</p>
              <p className="font-mono text-lg text-white">USD {tarea.costoContratistaHa.toFixed(2)}</p>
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
              {tarea.insumos.map((i, idx) => (
                <tr key={idx} className="border-b border-gray-850 last:border-0">
                  <td className="py-2 text-white">{i.nombre}</td>
                  <td className="py-2 text-right font-mono text-gray-300">{i.dosisHa}</td>
                  {economiaOn && (
                    <>
                      <td className="py-2 text-right font-mono text-gray-300">{i.costoUnitario}</td>
                      <td className="py-2 text-right font-mono text-accent">
                        USD {i.subtotal.toFixed(2)}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {puedeEditar && !editando && (
        <button
          type="button"
          onClick={() => setEditando(true)}
          className="btn-secondary mb-6 flex items-center gap-2"
        >
          <Pencil className="h-4 w-4" />
          {economiaOn ? 'Editar costos y superficie' : 'Editar superficie'}
        </button>
      )}

      {editando && puedeEditar && (
        <form
          onSubmit={handleGuardarEdicion}
          className="mb-8 space-y-4 rounded-xl border border-gray-850 bg-surface p-6"
        >
          <h2 className="text-lg font-semibold text-white">Editar tarea</h2>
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
          {economiaOn && (
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">M.O. / ha</label>
              <input
                type="number"
                step="0.01"
                value={costoManoObraHa}
                onChange={(e) => setCostoManoObraHa(e.target.value)}
                className="input-field font-mono"
              />
            </div>
            <div>
              <label className="label">Maq. / ha</label>
              <input
                type="number"
                step="0.01"
                value={costoMaquinariaHa}
                onChange={(e) => setCostoMaquinariaHa(e.target.value)}
                className="input-field font-mono"
              />
            </div>
            <div>
              <label className="label">Contr. / ha</label>
              <input
                type="number"
                step="0.01"
                value={costoContratistaHa}
                onChange={(e) => setCostoContratistaHa(e.target.value)}
                className="input-field font-mono"
              />
            </div>
          </div>
          )}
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

      <div className="mb-8 flex flex-wrap gap-3">
        {tarea.estado === 'EN_PLAN' && (
          <button
            onClick={() => handleCambiarEstado('PLAN_APROBADO')}
            disabled={saving}
            className="btn-primary flex items-center gap-2 disabled:opacity-50"
          >
            <CheckCircle className="h-4 w-4" />
            Aprobar plan
          </button>
        )}
        {tarea.estado === 'PLAN_APROBADO' && (
          <>
            <button
              onClick={() => handleCambiarEstado('LABOR_EJECUTADA')}
              disabled={saving}
              className="btn-primary flex items-center gap-2 disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              Registrar ejecución
            </button>
            <button
              onClick={() => handleCambiarEstado('EN_PLAN')}
              disabled={saving}
              className="btn-secondary flex items-center gap-2 disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              Volver a planificación
            </button>
          </>
        )}
      </div>

      <form onSubmit={handleGuardarNotas} className="rounded-xl border border-gray-850 bg-surface p-6">
        <h2 className="mb-4 text-lg font-semibold text-white">
          {soloNotas ? 'Notas y fecha de ejecución' : 'Notas'}
        </h2>
        {soloNotas && (
          <div className="mb-4">
            <label className="label">Fecha de ejecución</label>
            <input
              type="date"
              value={fechaEjecucion}
              onChange={(e) => setFechaEjecucion(e.target.value)}
              className="input-field max-w-xs"
            />
          </div>
        )}
        <textarea
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          className="input-field mb-4 min-h-[100px]"
          placeholder="Observaciones..."
        />
        {error && <p className="mb-4 text-sm text-danger">{error}</p>}
        <button type="submit" disabled={saving} className="btn-secondary disabled:opacity-50">
          {saving ? 'Guardando...' : 'Guardar'}
        </button>
      </form>

      {mensajeCierre && (
        <div className="mt-6 rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
          {mensajeCierre}
        </div>
      )}

      <ModalCerrarZafra
        open={showModalCierre}
        titulo="Cerrar zafra tras cosecha"
        descripcion="Cargá el rendimiento para cerrar la zafra actual y continuar con la siguiente campaña."
        cerrando={cerrandoZafra}
        onConfirm={handleCerrarZafraCosecha}
        onCancel={() => setShowModalCierre(false)}
      />

      {showCerrarSugerencia && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-gray-850 bg-surface p-6 shadow-2xl">
            <h3 className="mb-4 text-lg font-semibold text-white">¿Cerrar la zafra?</h3>
            <p className="mb-6 text-sm text-gray-400">
              Registraste la ejecución de una tarea de cosecha. Podés cerrar la zafra desde el
              detalle para cargar rendimiento y costos finales.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowCerrarSugerencia(false)}
                className="btn-secondary flex-1"
              >
                Más tarde
              </button>
              <button onClick={() => navigate(zafraUrl)} className="btn-primary flex-1">
                Ir a cerrar zafra
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};