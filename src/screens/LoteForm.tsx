import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useProductor } from '../contexts/ProductorContext';
import { useEstablecimiento } from '../hooks/useEstablecimiento';
import { loteService } from '../services/loteService';
import { centroDePoligono } from '../lib/geojson';
import { mensajeError, mensajes } from '../lib/mensajes';
import { rutas } from '../lib/rutas';
import { GeoJSONPolygon, RiegoTipo } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { CargadorPoligono } from '../components/CargadorPoligono';

export const LoteForm: React.FC = () => {
  const { estId: estIdParam, loteId } = useParams<{ estId?: string; loteId?: string }>();
  const location = useLocation();
  const esEdicion = Boolean(estIdParam && loteId && location.pathname.endsWith('/editar'));
  const { user } = useAuth();
  const { prodId, loading: loadingProductor } = useProductor();
  const navigate = useNavigate();
  const { establecimientos, loading: loadingEst } = useEstablecimiento(user?.uid, prodId ?? undefined);

  const [establecimientoId, setEstablecimientoId] = useState('');
  const [nombre, setNombre] = useState('');
  const [superficieTotalHa, setSuperficieTotalHa] = useState('');
  const [regionAgroecologica, setRegionAgroecologica] = useState('');
  const [clasificacionSuelo, setClasificacionSuelo] = useState('No especificado');
  const [riegoInstalado, setRiegoInstalado] = useState<RiegoTipo>('NO');
  const [latitud, setLatitud] = useState('0');
  const [longitud, setLongitud] = useState('0');
  const [napaFreatica, setNapaFreatica] = useState<'SI' | 'NO'>('NO');
  const [posibilidadRiego, setPosibilidadRiego] = useState<'SI' | 'NO'>('NO');
  const [pluviometro, setPluviometro] = useState('No instalado');
  const [distanciaIngenioKm, setDistanciaIngenioKm] = useState('');
  const [disponible, setDisponible] = useState(true);
  const [poligono, setPoligono] = useState<GeoJSONPolygon | undefined>();
  const [saving, setSaving] = useState(false);
  const [cargandoEdicion, setCargandoEdicion] = useState(esEdicion);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!esEdicion && establecimientos.length === 1) {
      setEstablecimientoId(establecimientos[0].id);
    }
  }, [establecimientos, esEdicion]);

  useEffect(() => {
    const load = async () => {
      if (!esEdicion || !user || !prodId || !estIdParam || !loteId) return;
      try {
        setCargandoEdicion(true);
        const lote = await loteService.getLote(user.uid, prodId, estIdParam, loteId);
        if (!lote) {
          setError('Lote no encontrado.');
          return;
        }
        setEstablecimientoId(estIdParam);
        setNombre(lote.nombre);
        setSuperficieTotalHa(String(lote.superficieTotalHa));
        setRegionAgroecologica(lote.regionAgroecologica);
        setClasificacionSuelo(lote.clasificacionSuelo);
        setRiegoInstalado(lote.riegoInstalado);
        setLatitud(String(lote.latitud));
        setLongitud(String(lote.longitud));
        setNapaFreatica(lote.napaFreatica);
        setPosibilidadRiego(lote.posibilidadRiego);
        setPluviometro(lote.pluviometro);
        setDistanciaIngenioKm(
          lote.distanciaIngenioKm != null ? String(lote.distanciaIngenioKm) : ''
        );
        setDisponible(lote.disponible);
        setPoligono(lote.poligono);
      } catch (err) {
        setError(mensajeError(err, mensajes.pantallas.errorCargarLote));
      } finally {
        setCargandoEdicion(false);
      }
    };
    load();
  }, [esEdicion, user, prodId, estIdParam, loteId]);

  const handlePoligonoChange = (poly: GeoJSONPolygon | undefined) => {
    setPoligono(poly);
    if (poly) {
      const c = centroDePoligono(poly);
      setLatitud(String(c.lat));
      setLongitud(String(c.lng));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !prodId || !establecimientoId) return;

    const superficie = parseFloat(superficieTotalHa);
    if (isNaN(superficie) || superficie <= 0) {
      setError('La superficie debe ser un número mayor a 0');
      return;
    }

    try {
      setSaving(true);
      setError(null);

      const meta = { nombre: user.nombre, email: user.email };
      const distParsed = parseFloat(distanciaIngenioKm.replace(',', '.'));
      const payload = {
        establecimientoId,
        nombre,
        superficieTotalHa: superficie,
        regionAgroecologica,
        clasificacionSuelo,
        riegoInstalado,
        latitud: parseFloat(latitud) || 0,
        longitud: parseFloat(longitud) || 0,
        napaFreatica,
        posibilidadRiego,
        pluviometro,
        ...(distanciaIngenioKm.trim() !== '' && !isNaN(distParsed) && distParsed >= 0
          ? { distanciaIngenioKm: distParsed }
          : {}),
        disponible,
        poligono,
      };

      if (esEdicion && estIdParam && loteId) {
        await loteService.updateLote(user.uid, prodId, estIdParam, loteId, payload, meta);
        navigate(rutas.lote(prodId, estIdParam, loteId));
      } else {
        const lote = await loteService.createLote(
          user.uid,
          prodId,
          establecimientoId,
          payload,
          meta
        );
        navigate(rutas.lote(prodId, establecimientoId, lote.id));
      }
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCrearLote));
    } finally {
      setSaving(false);
    }
  };

  if (loadingProductor || loadingEst || cargandoEdicion) {
    return <LoadingSpinner className="py-20" />;
  }

  if (!prodId) {
    return <Navigate to={rutas.productores()} replace />;
  }

  if (establecimientos.length === 0) {
    return (
      <div className="py-20 text-center">
        <p className="mb-4 text-gray-400">Primero debés crear un establecimiento.</p>
        <Link to={rutas.establecimientoNuevo(prodId)} className="btn-primary inline-flex">
          Crear establecimiento
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <Link
        to={rutas.lotesLista(prodId)}
        className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a lotes
      </Link>

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">
          {esEdicion ? 'Editar lote' : 'Nuevo lote'}
        </h1>
        <p className="mt-2 text-gray-400">
          {esEdicion
            ? 'Actualizá la superficie legal y los datos del lote.'
            : 'Completá los datos básicos del lote (superficie legal/catastral).'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
        <div className="space-y-5 rounded-xl border border-gray-850 bg-surface p-6">
          {establecimientos.length > 1 && !esEdicion && (
            <div>
              <label htmlFor="establecimiento" className="label">
                Establecimiento
              </label>
              <select
                id="establecimiento"
                value={establecimientoId}
                onChange={(e) => setEstablecimientoId(e.target.value)}
                className="input-field"
                required
              >
                <option value="">Seleccionar...</option>
                {establecimientos.map((est) => (
                  <option key={est.id} value={est.id}>
                    {est.nombre}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="nombre" className="label">
              Nombre del lote
            </label>
            <input
              id="nombre"
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="input-field"
              placeholder="Ej. Lote Norte"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="superficie" className="label">
                Superficie total (ha)
              </label>
              <input
                id="superficie"
                type="number"
                step="0.01"
                min="0.01"
                value={superficieTotalHa}
                onChange={(e) => setSuperficieTotalHa(e.target.value)}
                className="input-field font-mono"
                required
              />
            </div>

            <div>
              <label htmlFor="riego" className="label">
                Riego instalado
              </label>
              <select
                id="riego"
                value={riegoInstalado}
                onChange={(e) => setRiegoInstalado(e.target.value as RiegoTipo)}
                className="input-field"
              >
                <option value="NO">No</option>
                <option value="SI">Sí</option>
                <option value="DRIP">Goteo</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="distancia-ingenio" className="label">
              Distancia al ingenio (km)
            </label>
            <input
              id="distancia-ingenio"
              type="number"
              step="0.1"
              min="0"
              value={distanciaIngenioKm}
              onChange={(e) => setDistanciaIngenioKm(e.target.value)}
              className="input-field font-mono max-w-xs"
              placeholder="Ej. 28"
            />
            <p className="mt-1 text-xs text-gray-500">
              Se usa en CanaROI para el flete (podés dejarlo vacío y cargarlo después).
            </p>
          </div>

          <CargadorPoligono
            label="Mapa del lote (superficie legal)"
            ayuda="Contorno catastral o medido del lote. GeoJSON, KMZ o KML."
            poligono={poligono}
            onChange={handlePoligonoChange}
            tipoCapa="LOTE"
            nombreCapa={nombre || 'Lote'}
            heightMapa="280px"
          />

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="region" className="label">
                Región agroecológica
              </label>
              <input
                id="region"
                type="text"
                value={regionAgroecologica}
                onChange={(e) => setRegionAgroecologica(e.target.value)}
                className="input-field"
                placeholder="Ej. Subhúmeda"
              />
            </div>

            <div>
              <label htmlFor="suelo" className="label">
                Clasificación de suelo
              </label>
              <input
                id="suelo"
                type="text"
                value={clasificacionSuelo}
                onChange={(e) => setClasificacionSuelo(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="latitud" className="label">
                Latitud
              </label>
              <input
                id="latitud"
                type="number"
                step="any"
                value={latitud}
                onChange={(e) => setLatitud(e.target.value)}
                className="input-field font-mono"
              />
            </div>

            <div>
              <label htmlFor="longitud" className="label">
                Longitud
              </label>
              <input
                id="longitud"
                type="number"
                step="any"
                value={longitud}
                onChange={(e) => setLongitud(e.target.value)}
                className="input-field font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="napa" className="label">
                Napa freática
              </label>
              <select
                id="napa"
                value={napaFreatica}
                onChange={(e) => setNapaFreatica(e.target.value as 'SI' | 'NO')}
                className="input-field"
              >
                <option value="NO">No</option>
                <option value="SI">Sí</option>
              </select>
            </div>

            <div>
              <label htmlFor="posRiego" className="label">
                Posibilidad de riego
              </label>
              <select
                id="posRiego"
                value={posibilidadRiego}
                onChange={(e) => setPosibilidadRiego(e.target.value as 'SI' | 'NO')}
                className="input-field"
              >
                <option value="NO">No</option>
                <option value="SI">Sí</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="pluviometro" className="label">
                Pluviómetro
              </label>
              <input
                id="pluviometro"
                type="text"
                value={pluviometro}
                onChange={(e) => setPluviometro(e.target.value)}
                className="input-field"
              />
            </div>

            <div className="flex items-end">
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={disponible}
                  onChange={(e) => setDisponible(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-850 bg-background text-accent focus:ring-accent"
                />
                <span className="text-sm text-gray-300">Lote disponible</span>
              </label>
            </div>
          </div>
        </div>

        {error && <p className="text-sm text-danger">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="btn-primary flex items-center gap-2 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {saving ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Crear lote'}
        </button>
      </form>
    </div>
  );
};