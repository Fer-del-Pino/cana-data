import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useProductor } from '../contexts/ProductorContext';
import { useEstructuraParams } from '../hooks/useEstructuraParams';
import { useEconomiaHabilitada } from '../hooks/useEconomia';
import { plantillaTareaService } from '../services/plantillaTareaService';
import { tareaService } from '../services/tareaService';
import { cañaveralService } from '../services/cañaveralService';
import {
  CATEGORIAS_TAREA,
  CATEGORIA_TAREA_LABELS,
} from '../lib/seedPlantillas';
import { calcularCostoTarea } from '../lib/calcularCostoTarea';
import { rutas } from '../lib/rutas';
import { mensajeError, mensajes } from '../lib/mensajes';
import { CategoriaTarea, InsumoTarea, PlantillaTarea } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';

const emptyInsumo = (): InsumoTarea => ({ nombre: '', dosisHa: 0, costoUnitario: 0 });

export const TareaForm: React.FC = () => {
  const { estId, loteId, cañaveralId, zafraId } = useEstructuraParams();
  const [searchParams] = useSearchParams();
  const modoParam = searchParams.get('modo');
  const [modo, setModo] = useState<'plantilla' | 'manual'>(
    modoParam === 'manual' ? 'manual' : 'plantilla'
  );
  const plantillaIdParam = searchParams.get('plantilla');

  const { user } = useAuth();
  const { prodId, loading: loadingProductor } = useProductor();
  const economiaOn = useEconomiaHabilitada();
  const navigate = useNavigate();

  const [plantillas, setPlantillas] = useState<PlantillaTarea[]>([]);
  const [superficieDefault, setSuperficieDefault] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [plantillaId, setPlantillaId] = useState(plantillaIdParam ?? '');
  const [superficieHa, setSuperficieHa] = useState('');

  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState<CategoriaTarea>('AGROQUIMICOS');
  const [insumos, setInsumos] = useState<InsumoTarea[]>([emptyInsumo()]);
  const [costoManoObraHa, setCostoManoObraHa] = useState('0');
  const [costoMaquinariaHa, setCostoMaquinariaHa] = useState('0');
  const [costoContratistaHa, setCostoContratistaHa] = useState('0');
  const [notas, setNotas] = useState('');

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId || !estId || !loteId || !cañaveralId) return;

      try {
        const [pls, cañaveral] = await Promise.all([
          plantillaTareaService.getPlantillas(user.uid, true),
          cañaveralService.getCañaveral(user.uid, prodId, estId, loteId, cañaveralId),
        ]);
        setPlantillas(pls);
        if (cañaveral) {
          setSuperficieDefault(cañaveral.superficieHa);
          setSuperficieHa(String(cañaveral.superficieHa));
        }
        if (plantillaIdParam && pls.find((p) => p.id === plantillaIdParam)) {
          setPlantillaId(plantillaIdParam);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, prodId, estId, loteId, cañaveralId, plantillaIdParam]);

  const costoPreview =
    modo === 'manual'
      ? calcularCostoTarea(
          insumos.filter((i) => i.nombre.trim()),
          parseFloat(costoManoObraHa) || 0,
          parseFloat(costoMaquinariaHa) || 0,
          parseFloat(costoContratistaHa) || 0,
          parseFloat(superficieHa) || 0
        ).costoTotal
      : plantillaId
        ? (() => {
            const p = plantillas.find((pl) => pl.id === plantillaId);
            if (!p) return 0;
            return calcularCostoTarea(
              p.insumos,
              p.costoManoObraHa,
              p.costoMaquinariaHa,
              p.costoContratistaHa,
              parseFloat(superficieHa) || 0
            ).costoTotal;
          })()
        : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !prodId) return;
    if (!estId || !loteId || !cañaveralId || !zafraId) {
      setError(mensajes.validacion.zafraRequerida);
      return;
    }

    const superficie = parseFloat(superficieHa);
    if (isNaN(superficie) || superficie <= 0) {
      setError(mensajes.validacion.superficieInvalida);
      return;
    }

    const params = { prodId, estId, loteId, cañaveralId };

    try {
      setSaving(true);
      setError(null);

      let tarea;
      if (modo === 'plantilla') {
        if (!plantillaId) {
          setError(mensajes.validacion.plantillaRequerida);
          setSaving(false);
          return;
        }
        tarea = await tareaService.createTareaDesdePlantilla(
          user.uid,
          params,
          zafraId,
          plantillaId,
          superficie
        );
      } else {
        if (!nombre.trim()) {
          setError(mensajes.validacion.nombreRequerido);
          setSaving(false);
          return;
        }
        tarea = await tareaService.createTareaAdHoc(user.uid, params, zafraId, {
          nombre,
          categoria,
          superficieHa: superficie,
          insumos: insumos.filter((i) => i.nombre.trim()),
          costoManoObraHa: parseFloat(costoManoObraHa) || 0,
          costoMaquinariaHa: parseFloat(costoMaquinariaHa) || 0,
          costoContratistaHa: parseFloat(costoContratistaHa) || 0,
          notas: notas || undefined,
        });
      }

      navigate(rutas.tarea(prodId, estId, loteId, cañaveralId, zafraId, tarea.id));
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCrearTarea));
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

  const backUrl = rutas.zafra(prodId, estId!, loteId!, cañaveralId!, zafraId!);

  return (
    <div className="animate-fade-in">
      <Link
        to={backUrl}
        className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a la zafra
      </Link>

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">
          {modo === 'plantilla' ? 'Nueva tarea desde plantilla' : 'Nueva tarea manual'}
        </h1>
        <p className="mt-1 text-gray-400">
          La tarea se creará en estado En Plan con costos calculados automáticamente.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="max-w-xl space-y-6">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setModo('plantilla')}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              modo === 'plantilla' ? 'bg-accent/20 text-accent' : 'bg-gray-850 text-gray-400'
            }`}
          >
            Desde plantilla
          </button>
          <button
            type="button"
            onClick={() => setModo('manual')}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              modo === 'manual' ? 'bg-accent/20 text-accent' : 'bg-gray-850 text-gray-400'
            }`}
          >
            Manual
          </button>
        </div>

        <div className="space-y-5 rounded-xl border border-gray-850 bg-surface p-6">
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
            {superficieDefault > 0 && (
              <p className="mt-1 text-xs text-gray-500">
                Superficie del cañaveral: {superficieDefault.toFixed(2)} ha
              </p>
            )}
          </div>

          {modo === 'plantilla' ? (
            <div>
              <label className="label">Plantilla</label>
              {plantillas.length === 0 ? (
                <p className="text-sm text-gray-400">
                  No hay plantillas activas.{' '}
                  <Link to={rutas.plantillas()} className="text-accent hover:underline">
                    Crear plantillas
                  </Link>
                </p>
              ) : (
                <select
                  value={plantillaId}
                  onChange={(e) => setPlantillaId(e.target.value)}
                  className="input-field"
                  required
                >
                  <option value="">Seleccionar...</option>
                  {plantillas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} — {CATEGORIA_TAREA_LABELS[p.categoria]}
                    </option>
                  ))}
                </select>
              )}
            </div>
          ) : (
            <>
              <div>
                <label className="label">Nombre</label>
                <input
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="label">Categoría</label>
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value as CategoriaTarea)}
                  className="input-field"
                >
                  {CATEGORIAS_TAREA.map((c) => (
                    <option key={c} value={c}>
                      {CATEGORIA_TAREA_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <label className="label mb-0">Insumos</label>
                  <button
                    type="button"
                    onClick={() => setInsumos([...insumos, emptyInsumo()])}
                    className="text-sm text-accent hover:underline"
                  >
                    + Agregar
                  </button>
                </div>
                {insumos.map((insumo, idx) => (
                  <div key={idx} className="mb-2 grid grid-cols-12 gap-2">
                    <input
                      placeholder="Nombre"
                      value={insumo.nombre}
                      onChange={(e) => {
                        const next = [...insumos];
                        next[idx] = { ...insumo, nombre: e.target.value };
                        setInsumos(next);
                      }}
                      className="input-field col-span-5"
                    />
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Dosis/ha"
                      value={insumo.dosisHa || ''}
                      onChange={(e) => {
                        const next = [...insumos];
                        next[idx] = { ...insumo, dosisHa: parseFloat(e.target.value) || 0 };
                        setInsumos(next);
                      }}
                      className="input-field col-span-3 font-mono"
                    />
                    {economiaOn && (
                      <input
                        type="number"
                        step="0.01"
                        placeholder="USD"
                        value={insumo.costoUnitario || ''}
                        onChange={(e) => {
                          const next = [...insumos];
                          next[idx] = {
                            ...insumo,
                            costoUnitario: parseFloat(e.target.value) || 0,
                          };
                          setInsumos(next);
                        }}
                        className="input-field col-span-3 font-mono"
                      />
                    )}
                  </div>
                ))}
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
              <div>
                <label className="label">Notas</label>
                <textarea
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                  className="input-field min-h-[60px]"
                />
              </div>
            </>
          )}

          {economiaOn && (
            <p className="text-sm text-gray-400">
              Costo total estimado:{' '}
              <span className="font-mono font-semibold text-accent">
                USD {costoPreview.toFixed(2)}
              </span>
            </p>
          )}
        </div>

        {error && <p className="text-sm text-danger">{error}</p>}

        <button
          type="submit"
          disabled={saving || (modo === 'plantilla' && plantillas.length === 0)}
          className="btn-primary flex items-center gap-2 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {saving ? 'Creando...' : 'Crear tarea'}
        </button>
      </form>
    </div>
  );
};