import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { useEstructuraParams } from '../../hooks/useEstructuraParams';
import { useEconomiaHabilitada } from '../../hooks/useEconomia';
import { cañaveralService } from '../../services/cañaveralService';
import { tareaCañaveralService } from '../../services/tareaCañaveralService';
import { calcularCostoTarea } from '../../lib/calcularCostoTarea';
import { TIPOS_TAREA_CAÑAVERAL, TIPO_TAREA_CAÑAVERAL_LABELS } from '../../lib/tipoTareaCañaveral';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { InsumoTarea, TipoTareaCañaveral } from '../../types';
import { LoadingSpinner } from '../../components/LoadingSpinner';

const emptyInsumo = (): InsumoTarea => ({ nombre: '', dosisHa: 0, costoUnitario: 0 });

export const TareaCañaveralForm: React.FC = () => {
  const { estId, loteId, cañaveralId } = useEstructuraParams();
  const { user } = useAuth();
  const { prodId, loading: loadingProductor } = useProductor();
  const economiaOn = useEconomiaHabilitada();
  const navigate = useNavigate();

  const [cañaveralNombre, setCañaveralNombre] = useState('');
  const [superficieDefault, setSuperficieDefault] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tipo, setTipo] = useState<TipoTareaCañaveral>('PREPARACION_SUELO');
  const [nombre, setNombre] = useState('');
  const [superficieHa, setSuperficieHa] = useState('');
  const [insumos, setInsumos] = useState<InsumoTarea[]>([emptyInsumo()]);
  const [costoManoObraHa, setCostoManoObraHa] = useState('0');
  const [costoMaquinariaHa, setCostoMaquinariaHa] = useState('0');
  const [costoContratistaHa, setCostoContratistaHa] = useState('0');
  const [notas, setNotas] = useState('');

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId || !estId || !loteId || !cañaveralId) return;
      try {
        const c = await cañaveralService.getCañaveral(user.uid, prodId, estId, loteId, cañaveralId);
        if (c) {
          setCañaveralNombre(c.nombre);
          setSuperficieDefault(c.superficieHa);
          setSuperficieHa(String(c.superficieHa));
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, prodId, estId, loteId, cañaveralId]);

  const costoPreview = calcularCostoTarea(
    insumos.filter((i) => i.nombre.trim()),
    parseFloat(costoManoObraHa) || 0,
    parseFloat(costoMaquinariaHa) || 0,
    parseFloat(costoContratistaHa) || 0,
    parseFloat(superficieHa) || 0
  ).costoTotal;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !prodId) return;
    if (!estId || !loteId || !cañaveralId) {
      setError(mensajes.validacion.cañaveralRequerido);
      return;
    }

    const superficie = parseFloat(superficieHa);
    if (isNaN(superficie) || superficie <= 0) {
      setError(mensajes.validacion.superficieInvalida);
      return;
    }
    if (!nombre.trim()) {
      setError(mensajes.validacion.nombreRequerido);
      return;
    }

    try {
      setSaving(true);
      setError(null);
      const tarea = await tareaCañaveralService.createTarea(
        user.uid,
        { prodId, estId, loteId, cañaveralId },
        {
          tipo,
          nombre: nombre.trim(),
          superficieHa: superficie,
          insumos: insumos.filter((i) => i.nombre.trim()),
          costoManoObraHa: parseFloat(costoManoObraHa) || 0,
          costoMaquinariaHa: parseFloat(costoMaquinariaHa) || 0,
          costoContratistaHa: parseFloat(costoContratistaHa) || 0,
          notas: notas || undefined,
        },
        { nombre: user.nombre, email: user.email }
      );
      navigate(rutas.tareaCañaveral(prodId, estId, loteId, cañaveralId, tarea.id));
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCrearTarea));
    } finally {
      setSaving(false);
    }
  };

  if (loadingProductor || loading) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  const volverUrl = rutas.cañaveral(prodId, estId!, loteId!, cañaveralId!);

  return (
    <div className="animate-fade-in">
      <Link
        to={volverUrl}
        className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver al cañaveral
      </Link>

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Nueva tarea de cañaveral</h1>
        <p className="mt-1 text-gray-400">
          {cañaveralNombre} · Plantación o preparación de suelo (no pertenece a la zafra)
        </p>
      </div>

      <form onSubmit={handleSubmit} className="max-w-xl space-y-6">
        <div className="space-y-5 rounded-xl border border-gray-850 bg-surface p-6">
          <div>
            <label className="label">Tipo</label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as TipoTareaCañaveral)}
              className="input-field"
            >
              {TIPOS_TAREA_CAÑAVERAL.map((t) => (
                <option key={t} value={t}>
                  {TIPO_TAREA_CAÑAVERAL_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Nombre</label>
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="input-field"
              placeholder="Ej. Rastra y nivelación"
              required
            />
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
            {superficieDefault > 0 && (
              <p className="mt-1 text-xs text-gray-500">
                Superficie del cañaveral: {superficieDefault.toFixed(2)} ha
              </p>
            )}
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
                      next[idx] = { ...insumo, costoUnitario: parseFloat(e.target.value) || 0 };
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

          {economiaOn && (
            <p className="text-sm text-gray-400">
              Costo total:{' '}
              <span className="font-mono font-semibold text-accent">
                USD {costoPreview.toFixed(2)}
              </span>
            </p>
          )}
        </div>

        {error && <p className="text-sm text-danger">{error}</p>}

        <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2 disabled:opacity-50">
          <Plus className="h-4 w-4" />
          {saving ? 'Guardando...' : 'Crear tarea de cañaveral'}
        </button>
      </form>
    </div>
  );
};