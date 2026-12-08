import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Building2, ArrowRight, ArrowLeft } from 'lucide-react';
import { mensajeError, mensajes } from '../lib/mensajes';
import { useAuth } from '../hooks/useAuth';
import { useProductor } from '../contexts/ProductorContext';
import { establecimientoService } from '../services/establecimientoService';
import { rutas } from '../lib/rutas';
import { GeoJSONPolygon } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { CargadorPoligono } from '../components/CargadorPoligono';

export const EstablecimientoForm: React.FC = () => {
  const { estId } = useParams<{ estId?: string }>();
  const esEdicion = Boolean(estId);
  const { user } = useAuth();
  const { prodId, loading } = useProductor();
  const navigate = useNavigate();
  const [nombre, setNombre] = useState('');
  const [zona, setZona] = useState('');
  const [departamento, setDepartamento] = useState('');
  const [provincia, setProvincia] = useState('');
  const [poligono, setPoligono] = useState<GeoJSONPolygon | undefined>();
  const [cargando, setCargando] = useState(esEdicion);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!esEdicion || !user || !prodId || !estId) return;
      try {
        setCargando(true);
        const est = await establecimientoService.getEstablecimiento(user.uid, prodId, estId);
        if (!est) {
          setError('Establecimiento no encontrado.');
          return;
        }
        setNombre(est.nombre);
        setZona(est.zona);
        setDepartamento(est.departamento ?? '');
        setProvincia(est.provincia ?? '');
        setPoligono(est.poligono);
      } catch (err) {
        setError(mensajeError(err, mensajes.pantallas.errorCargarEstablecimientos));
      } finally {
        setCargando(false);
      }
    };
    load();
  }, [esEdicion, user, prodId, estId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !prodId) return;

    try {
      setSaving(true);
      setError(null);

      const meta = { nombre: user.nombre, email: user.email };
      const payload = {
        nombre: nombre.trim(),
        zona: zona.trim(),
        ...(departamento.trim() ? { departamento: departamento.trim() } : {}),
        ...(provincia.trim() ? { provincia: provincia.trim() } : {}),
        poligono,
      };

      if (esEdicion && estId) {
        await establecimientoService.updateEstablecimiento(
          user.uid,
          prodId,
          estId,
          payload,
          meta
        );
        navigate(rutas.establecimientosLista(prodId));
      } else {
        await establecimientoService.createEstablecimiento(user.uid, prodId, payload, meta);
        navigate(rutas.establecimientosLista(prodId));
      }
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCrearEstablecimiento));
    } finally {
      setSaving(false);
    }
  };

  if (loading || cargando) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  return (
    <div className="animate-fade-in">
      <Link
        to={
          esEdicion
            ? rutas.establecimientosLista(prodId)
            : rutas.productorEstructura(prodId)
        }
        className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        {esEdicion ? 'Volver a establecimientos' : 'Volver a la empresa'}
      </Link>

      <div className="mb-8">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary">
          <Building2 className="h-7 w-7 text-accent" />
        </div>
        <h1 className="text-2xl font-bold text-white">
          {esEdicion ? 'Editar establecimiento' : 'Nuevo establecimiento'}
        </h1>
        <p className="mt-2 text-gray-400">
          Datos del campo y, opcional, el polígono general en el mapa.
        </p>
      </div>

      <div className="max-w-xl space-y-6">
        <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-gray-850 bg-surface p-6">
          <div>
            <label htmlFor="nombre" className="label">
              Nombre del establecimiento
            </label>
            <input
              id="nombre"
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="input-field"
              placeholder="Ej. Estancia La Esperanza"
              required
            />
          </div>

          <div>
            <label htmlFor="zona" className="label">
              Zona agroecológica
            </label>
            <input
              id="zona"
              type="text"
              value={zona}
              onChange={(e) => setZona(e.target.value)}
              className="input-field"
              placeholder="Ej. Zona Cañera Tucumán"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="departamento" className="label">
                Departamento
              </label>
              <input
                id="departamento"
                type="text"
                value={departamento}
                onChange={(e) => setDepartamento(e.target.value)}
                className="input-field"
                placeholder="Opcional"
              />
            </div>
            <div>
              <label htmlFor="provincia" className="label">
                Provincia
              </label>
              <input
                id="provincia"
                type="text"
                value={provincia}
                onChange={(e) => setProvincia(e.target.value)}
                className="input-field"
                placeholder="Opcional"
              />
            </div>
          </div>

          <CargadorPoligono
            label="Mapa del establecimiento"
            ayuda="Contorno general del establecimiento (opcional). GeoJSON, KMZ o KML."
            poligono={poligono}
            onChange={setPoligono}
            tipoCapa="ESTABLECIMIENTO"
            nombreCapa={nombre || 'Establecimiento'}
          />

          {error && <p className="text-sm text-danger">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="btn-primary flex w-full items-center justify-center gap-2 disabled:opacity-50"
          >
            {saving ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Crear establecimiento'}
            {!saving && !esEdicion && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>
      </div>
    </div>
  );
};
