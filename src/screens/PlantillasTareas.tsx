import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { rutas } from '../lib/rutas';
import { ArrowLeft, Plus, Pencil, Trash2, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useEconomiaHabilitada } from '../hooks/useEconomia';
import { plantillaTareaService } from '../services/plantillaTareaService';
import {
  CATEGORIAS_TAREA,
  CATEGORIA_TAREA_LABELS,
  costoReferenciaHa,
} from '../lib/seedPlantillas';
import { mensajeError, mensajes } from '../lib/mensajes';
import { CategoriaTarea, InsumoTarea, PlantillaTarea } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';

const emptyInsumo = (): InsumoTarea => ({ nombre: '', dosisHa: 0, costoUnitario: 0 });

export const PlantillasTareas: React.FC = () => {
  const { user } = useAuth();
  const economiaOn = useEconomiaHabilitada();
  const [plantillas, setPlantillas] = useState<PlantillaTarea[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PlantillaTarea | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState<CategoriaTarea>('AGROQUIMICOS');
  const [descripcion, setDescripcion] = useState('');
  const [insumos, setInsumos] = useState<InsumoTarea[]>([emptyInsumo()]);
  const [costoManoObraHa, setCostoManoObraHa] = useState('0');
  const [costoMaquinariaHa, setCostoMaquinariaHa] = useState('0');
  const [costoContratistaHa, setCostoContratistaHa] = useState('0');
  const [activa, setActiva] = useState(true);

  const reload = async () => {
    if (!user) return;
    const data = await plantillaTareaService.getPlantillas(user.uid);
    setPlantillas(data);
  };

  useEffect(() => {
    reload().finally(() => setLoading(false));
  }, [user]);

  const resetForm = () => {
    setNombre('');
    setCategoria('AGROQUIMICOS');
    setDescripcion('');
    setInsumos([emptyInsumo()]);
    setCostoManoObraHa('0');
    setCostoMaquinariaHa('0');
    setCostoContratistaHa('0');
    setActiva(true);
    setEditing(null);
    setError(null);
  };

  const openCreate = () => {
    resetForm();
    setShowForm(true);
  };

  const openEdit = (p: PlantillaTarea) => {
    setEditing(p);
    setNombre(p.nombre);
    setCategoria(p.categoria);
    setDescripcion(p.descripcion ?? '');
    setInsumos(p.insumos.length > 0 ? p.insumos : [emptyInsumo()]);
    setCostoManoObraHa(String(p.costoManoObraHa));
    setCostoMaquinariaHa(String(p.costoMaquinariaHa));
    setCostoContratistaHa(String(p.costoContratistaHa));
    setActiva(p.activa);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!nombre.trim()) {
      setError(mensajes.validacion.nombrePlantillaRequerido);
      return;
    }

    const data = {
      nombre: nombre.trim(),
      categoria,
      descripcion: descripcion.trim() || undefined,
      insumos: insumos.filter((i) => i.nombre.trim()),
      costoManoObraHa: parseFloat(costoManoObraHa) || 0,
      costoMaquinariaHa: parseFloat(costoMaquinariaHa) || 0,
      costoContratistaHa: parseFloat(costoContratistaHa) || 0,
      activa,
    };

    try {
      setSaving(true);
      setError(null);
      if (editing) {
        await plantillaTareaService.updatePlantilla(user.uid, editing.id, data);
      } else {
        await plantillaTareaService.createPlantilla(user.uid, data);
      }
      await reload();
      setShowForm(false);
      resetForm();
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorGuardar));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!user || !confirm(mensajes.validacion.confirmarDesactivarPlantilla)) return;
    await plantillaTareaService.deletePlantilla(user.uid, id);
    await reload();
  };

  if (loading) {
    return <LoadingSpinner className="py-20" />;
  }

  return (
    <div className="animate-fade-in">
      <Link
        to={rutas.configuracion()}
        className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a configuración
      </Link>

      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Plantillas de tareas</h1>
          <p className="mt-1 text-gray-400">{mensajes.tareas.plantillasIntro}</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Nueva plantilla
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-850 bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-850 bg-background">
            <tr>
              <th className="px-4 py-3 font-medium text-gray-400">Nombre</th>
              <th className="px-4 py-3 font-medium text-gray-400">Categoría</th>
              {economiaOn && (
                <th className="px-4 py-3 font-medium text-gray-400">Costo ref/ha</th>
              )}
              <th className="px-4 py-3 font-medium text-gray-400">Activa</th>
              <th className="px-4 py-3 font-medium text-gray-400">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {plantillas.length === 0 ? (
              <tr>
                <td colSpan={economiaOn ? 5 : 4} className="px-4 py-12 text-center text-gray-400">
                  No hay plantillas. Creá una o cargá las de ejemplo desde Configuración.
                </td>
              </tr>
            ) : (
              plantillas.map((p) => (
                <tr key={p.id} className="border-b border-gray-850 last:border-0">
                  <td className="px-4 py-3 text-white">{p.nombre}</td>
                  <td className="px-4 py-3 text-gray-300">
                    {CATEGORIA_TAREA_LABELS[p.categoria]}
                  </td>
                  {economiaOn && (
                    <td className="px-4 py-3 font-mono text-accent">
                      USD {costoReferenciaHa(p).toFixed(2)}
                    </td>
                  )}
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        p.activa ? 'bg-success/10 text-success' : 'bg-gray-850 text-gray-500'
                      }`}
                    >
                      {p.activa ? 'Sí' : 'No'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        onClick={() => openEdit(p)}
                        className="rounded p-1.5 text-gray-400 hover:bg-gray-850 hover:text-white"
                        title="Editar"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      {p.activa && (
                        <button
                          onClick={() => handleDelete(p.id)}
                          className="rounded p-1.5 text-gray-400 hover:bg-gray-850 hover:text-danger"
                          title="Desactivar"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 pt-12">
          <div className="mb-12 w-full max-w-2xl rounded-xl border border-gray-850 bg-surface p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                {editing ? 'Editar plantilla' : 'Nueva plantilla'}
              </h2>
              <button
                onClick={() => { setShowForm(false); resetForm(); }}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-850 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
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
              </div>

              <div>
                <label className="label">Descripción</label>
                <textarea
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  className="input-field min-h-[80px]"
                  placeholder="Detalle de la labor, recomendaciones, etc."
                />
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <label className="label mb-0">Insumos</label>
                  <button
                    type="button"
                    onClick={() => setInsumos([...insumos, emptyInsumo()])}
                    className="text-sm text-accent hover:underline"
                  >
                    + Agregar insumo
                  </button>
                </div>
                <div className="space-y-3">
                  {insumos.map((insumo, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2">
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
                          placeholder="USD/unidad"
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
                      {insumos.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setInsumos(insumos.filter((_, i) => i !== idx))}
                          className="col-span-1 text-gray-500 hover:text-danger"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {economiaOn && (
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="label">Mano obra / ha (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={costoManoObraHa}
                    onChange={(e) => setCostoManoObraHa(e.target.value)}
                    className="input-field font-mono"
                  />
                </div>
                <div>
                  <label className="label">Maquinaria / ha (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={costoMaquinariaHa}
                    onChange={(e) => setCostoMaquinariaHa(e.target.value)}
                    className="input-field font-mono"
                  />
                </div>
                <div>
                  <label className="label">Contratista / ha (USD)</label>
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

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={activa}
                  onChange={(e) => setActiva(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-850 text-accent"
                />
                <span className="text-sm text-gray-300">Plantilla activa</span>
              </label>

              {economiaOn && (
              <p className="text-sm text-gray-500">
                Costo referencia:{' '}
                <span className="font-mono text-accent">
                  USD{' '}
                  {costoReferenciaHa({
                    insumos: insumos.filter((i) => i.nombre.trim()),
                    costoManoObraHa: parseFloat(costoManoObraHa) || 0,
                    costoMaquinariaHa: parseFloat(costoMaquinariaHa) || 0,
                    costoContratistaHa: parseFloat(costoContratistaHa) || 0,
                  }).toFixed(2)}
                  /ha
                </span>
              </p>
              )}

              {error && <p className="text-sm text-danger">{error}</p>}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setShowForm(false); resetForm(); }}
                  className="btn-secondary flex-1"
                >
                  Cancelar
                </button>
                <button type="submit" disabled={saving} className="btn-primary flex-1 disabled:opacity-50">
                  {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};