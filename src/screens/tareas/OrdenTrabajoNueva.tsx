import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { ordenTrabajoService } from '../../services/ordenTrabajoService';
import { plantillaTareaService } from '../../services/plantillaTareaService';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { CATEGORIA_TAREA_LABELS } from '../../lib/seedPlantillas';
import { PlantillaTarea } from '../../types';
import { LoadingSpinner } from '../../components/LoadingSpinner';

type DestinoRow = Awaited<
  ReturnType<typeof ordenTrabajoService.listarZafrasAbiertasParaOT>
>[number] & { selected: boolean; superficieEdit: string };

export const OrdenTrabajoNueva: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [titulo, setTitulo] = useState('');
  const [responsable, setResponsable] = useState('');
  const [fechaPlanificada, setFechaPlanificada] = useState('');
  const [notas, setNotas] = useState('');
  const [plantillaId, setPlantillaId] = useState('');
  const [plantillas, setPlantillas] = useState<PlantillaTarea[]>([]);
  const [destinos, setDestinos] = useState<DestinoRow[]>([]);
  const [filtro, setFiltro] = useState('');

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId) return;
      try {
        setLoading(true);
        const [pls, zafras] = await Promise.all([
          plantillaTareaService.getPlantillas(user.uid, true),
          ordenTrabajoService.listarZafrasAbiertasParaOT(user.uid, prodId),
        ]);
        setPlantillas(pls);
        setDestinos(
          zafras.map((z) => ({
            ...z,
            selected: false,
            superficieEdit: String(z.superficieHa),
          }))
        );
      } catch (err) {
        setError(mensajeError(err, mensajes.generico.errorCargar));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, prodId]);

  const visibles = useMemo(() => {
    const q = filtro.trim().toLowerCase();
    if (!q) return destinos;
    return destinos.filter((d) => d.label.toLowerCase().includes(q));
  }, [destinos, filtro]);

  const seleccionados = destinos.filter((d) => d.selected);

  const toggleAllVisible = (on: boolean) => {
    const ids = new Set(visibles.map((v) => v.zafraId));
    setDestinos((prev) =>
      prev.map((d) => (ids.has(d.zafraId) ? { ...d, selected: on } : d))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !prodId) return;

    if (!titulo.trim()) {
      setError('Falta el título de la orden de trabajo.');
      return;
    }
    if (!plantillaId) {
      setError(mensajes.validacion.plantillaRequerida);
      return;
    }
    if (seleccionados.length === 0) {
      setError('Seleccioná al menos una zafra abierta.');
      return;
    }

    const destinosPayload = seleccionados.map((d) => {
      const ha = parseFloat(d.superficieEdit);
      return {
        estId: d.estId,
        loteId: d.loteId,
        cañaveralId: d.cañaveralId,
        zafraId: d.zafraId,
        superficieHa: ha,
      };
    });

    for (const d of destinosPayload) {
      if (isNaN(d.superficieHa) || d.superficieHa <= 0) {
        setError(mensajes.validacion.superficieInvalida);
        return;
      }
    }

    try {
      setSaving(true);
      setError(null);
      const ot = await ordenTrabajoService.crearDesdePlantilla(user.uid, prodId, {
        titulo: titulo.trim(),
        plantillaId,
        responsable: responsable.trim() || undefined,
        notas: notas.trim() || undefined,
        fechaPlanificada: fechaPlanificada
          ? new Date(`${fechaPlanificada}T12:00:00`)
          : undefined,
        destinos: destinosPayload,
      });
      navigate(rutas.ordenTrabajo(prodId, ot.id));
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCrearTarea));
    } finally {
      setSaving(false);
    }
  };

  if (loadingProductor) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  if (loading) return <LoadingSpinner className="py-20" />;

  return (
    <div className="animate-fade-in">
      <Link
        to={rutas.ordenesTrabajo(prodId)}
        className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a órdenes
      </Link>

      <h1 className="mb-2 text-2xl font-bold text-white">Nueva orden de trabajo</h1>
      <p className="mb-8 text-gray-400">
        {productor?.nombre ?? 'Empresa'} · Una plantilla aplicada a varias zafras abiertas
      </p>

      <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
        <div className="space-y-4 rounded-xl border border-gray-850 bg-surface p-6">
          <div>
            <label className="label">Título</label>
            <input
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              className="input-field"
              placeholder="Ej. Preemergentes norte 2026"
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Fecha planificada</label>
              <input
                type="date"
                value={fechaPlanificada}
                onChange={(e) => setFechaPlanificada(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Responsable</label>
              <input
                value={responsable}
                onChange={(e) => setResponsable(e.target.value)}
                className="input-field"
                placeholder="Nombre o contratista"
              />
            </div>
          </div>
          <div>
            <label className="label">Plantilla (labor)</label>
            <select
              value={plantillaId}
              onChange={(e) => {
                setPlantillaId(e.target.value);
                const p = plantillas.find((x) => x.id === e.target.value);
                if (p && !titulo.trim()) setTitulo(p.nombre);
              }}
              className="input-field"
              required
            >
              <option value="">Seleccionar plantilla...</option>
              {plantillas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre} — {CATEGORIA_TAREA_LABELS[p.categoria]}
                </option>
              ))}
            </select>
            {plantillas.length === 0 && (
              <p className="mt-1 text-xs text-gray-500">
                No hay plantillas.{' '}
                <Link to={rutas.plantillas()} className="text-accent hover:underline">
                  Crear en Configuración
                </Link>
              </p>
            )}
          </div>
          <div>
            <label className="label">Notas (opcional)</label>
            <textarea
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              className="input-field min-h-[60px]"
            />
          </div>
        </div>

        <div className="rounded-xl border border-gray-850 bg-surface p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-white">Zafras abiertas</h2>
              <p className="text-sm text-gray-400">
                {seleccionados.length} seleccionada{seleccionados.length === 1 ? '' : 's'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => toggleAllVisible(true)}
                className="btn-secondary text-sm"
              >
                Todas visibles
              </button>
              <button
                type="button"
                onClick={() => toggleAllVisible(false)}
                className="btn-secondary text-sm"
              >
                Ninguna
              </button>
            </div>
          </div>

          <input
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            className="input-field mb-4"
            placeholder="Filtrar por lote, variedad, período..."
          />

          {destinos.length === 0 ? (
            <p className="text-sm text-gray-400">
              No hay zafras abiertas.{' '}
              <Link to={rutas.zafras(prodId)} className="text-accent hover:underline">
                Abrí zafras primero
              </Link>
            </p>
          ) : (
            <div className="max-h-96 space-y-2 overflow-y-auto">
              {visibles.map((d) => (
                <label
                  key={d.zafraId}
                  className={`flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2 ${
                    d.selected
                      ? 'border-accent/40 bg-accent/5'
                      : 'border-gray-850 bg-background'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={d.selected}
                    onChange={(e) =>
                      setDestinos((prev) =>
                        prev.map((x) =>
                          x.zafraId === d.zafraId
                            ? { ...x, selected: e.target.checked }
                            : x
                        )
                      )
                    }
                    className="h-4 w-4 rounded border-gray-850 text-accent"
                  />
                  <span className="min-w-0 flex-1 text-sm text-gray-200">{d.label}</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={d.superficieEdit}
                      disabled={!d.selected}
                      onChange={(e) =>
                        setDestinos((prev) =>
                          prev.map((x) =>
                            x.zafraId === d.zafraId
                              ? { ...x, superficieEdit: e.target.value }
                              : x
                          )
                        )
                      }
                      className="input-field w-24 font-mono text-sm disabled:opacity-40"
                    />
                    <span className="text-xs text-gray-500">ha</span>
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>

        {error && <p className="text-sm text-danger">{error}</p>}

        <button
          type="submit"
          disabled={saving || plantillas.length === 0}
          className="btn-primary inline-flex items-center gap-2 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {saving
            ? 'Creando...'
            : `Crear OT con ${seleccionados.length || 0} tarea${seleccionados.length === 1 ? '' : 's'}`}
        </button>
      </form>
    </div>
  );
};
