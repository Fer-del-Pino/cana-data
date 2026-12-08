import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Building2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { productorService } from '../services/productorService';
import { mensajeError, mensajes } from '../lib/mensajes';
import { rutas } from '../lib/rutas';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const ProductorForm: React.FC = () => {
  const { prodId } = useParams<{ prodId?: string }>();
  const esEdicion = Boolean(prodId);
  const { user } = useAuth();
  const navigate = useNavigate();
  const [nombre, setNombre] = useState('');
  const [loading, setLoading] = useState(esEdicion);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!esEdicion || !user || !prodId) return;
      try {
        setLoading(true);
        const productor = await productorService.getProductor(user.uid, prodId);
        if (!productor) {
          setError(mensajes.empresa.noEncontrada);
          return;
        }
        setNombre(productor.nombre);
      } catch (err) {
        setError(mensajeError(err, mensajes.generico.errorCargar));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [esEdicion, user, prodId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setSaving(true);
      setError(null);

      if (esEdicion && prodId) {
        await productorService.updateProductor(user.uid, prodId, {
          nombre: nombre.trim(),
        });
        navigate(rutas.productorEstructura(prodId));
      } else {
        const productor = await productorService.createProductor(user.uid, {
          nombre: nombre.trim(),
        });
        navigate(rutas.configurarEmpresa(productor.id));
      }
    } catch (err) {
      setError(mensajeError(err, mensajes.empresa.errorCrear));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner className="py-20" />;

  return (
    <div className="animate-fade-in">
      <Link
        to={esEdicion && prodId ? rutas.productorEstructura(prodId) : rutas.productores()}
        className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        {esEdicion ? mensajes.empresa.volverEmpresa : mensajes.empresa.volverEmpresas}
      </Link>

      <div className="mb-8">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary">
          <Building2 className="h-7 w-7 text-accent" />
        </div>
        <h1 className="text-2xl font-bold text-white">
          {esEdicion ? mensajes.empresa.editar : mensajes.empresa.nueva}
        </h1>
        <p className="mt-2 text-gray-400">
          {esEdicion
            ? 'Actualizá el nombre de la empresa.'
            : 'Registrá una empresa para gestionar establecimientos, lotes y cañaverales.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="max-w-lg space-y-6">
        <div className="space-y-5 rounded-xl border border-gray-850 bg-surface p-6">
          <div>
            <label htmlFor="nombre" className="label">
              {mensajes.empresa.nombreLabel}
            </label>
            <input
              id="nombre"
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="input-field"
              placeholder={mensajes.empresa.nombrePlaceholder}
              required
            />
          </div>
        </div>

        {error && <p className="text-sm text-danger">{error}</p>}

        <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">
          {saving ? 'Guardando...' : esEdicion ? 'Guardar cambios' : mensajes.empresa.crear}
        </button>
      </form>
    </div>
  );
};