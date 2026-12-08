import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { MapPin, Droplets, Sprout, Plus, Pencil, Trash2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useProductor } from '../contexts/ProductorContext';
import { loteService } from '../services/loteService';
import { establecimientoService } from '../services/establecimientoService';
import { cañaveralService } from '../services/cañaveralService';
import { papeleraService } from '../services/papeleraService';
import { EDAD_CAÑAVERAL_LABELS } from '../lib/edadCañaveral';
import { rutas } from '../lib/rutas';
import { mensajeError, mensajes } from '../lib/mensajes';
import { Lote, Establecimiento, CañaveralMVP } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ErrorAviso } from '../components/ErrorAviso';
import { Breadcrumb, breadcrumbProductor } from '../components/Breadcrumb';
import { VistaSuperposicionLote } from '../components/VistaSuperposicionLote';

export const LoteDetail: React.FC = () => {
  const { estId, loteId } = useParams<{ estId: string; loteId: string }>();
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const navigate = useNavigate();
  const [lote, setLote] = useState<Lote | null>(null);
  const [establecimiento, setEstablecimiento] = useState<Establecimiento | null>(null);
  const [cañaverales, setCañaverales] = useState<CañaveralMVP[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [reintento, setReintento] = useState(0);
  const [eliminando, setEliminando] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId || !estId || !loteId) return;

      try {
        setLoading(true);
        setErrorCarga(null);

        const [loteData, estData, cañaveralesData] = await Promise.all([
          loteService.syncDisponibilidad(user.uid, prodId, estId, loteId),
          establecimientoService.getEstablecimiento(user.uid, prodId, estId),
          cañaveralService.getCañaverales(user.uid, prodId, estId, loteId),
        ]);

        if (!loteData) {
          setErrorCarga('Lote no encontrado');
          return;
        }

        setLote(loteData);
        setEstablecimiento(estData);
        setCañaverales(cañaveralesData);
      } catch (err) {
        setErrorCarga(mensajeError(err, mensajes.pantallas.errorCargarLote));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [user, prodId, estId, loteId, reintento]);

  if (loadingProductor) {
    return <LoadingSpinner className="py-20" />;
  }

  if (!prodId) {
    return <Navigate to={rutas.productores()} replace />;
  }

  if (loading) {
    return <LoadingSpinner className="py-20" />;
  }

  if (errorCarga || !lote) {
    return (
      <div className="space-y-4 py-20">
        <ErrorAviso
          mensaje={errorCarga || 'Lote no encontrado'}
          onRetry={errorCarga ? () => setReintento((n) => n + 1) : undefined}
        />
        <div className="text-center">
          <Link to={rutas.lotesLista(prodId)} className="btn-secondary inline-flex">
            Volver a lotes
          </Link>
        </div>
      </div>
    );
  }

  const riegoLabel =
    lote.riegoInstalado === 'DRIP'
      ? 'Riego por goteo'
      : lote.riegoInstalado === 'SI'
        ? 'Riego tradicional'
        : 'Sin riego';

  return (
    <div className="animate-fade-in">
      <Breadcrumb
        items={[
          ...breadcrumbProductor(prodId, productor?.nombre ?? 'Empresa'),
          { label: lote.nombre },
        ]}
      />

      {error && (
        <div className="mb-4 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{lote.nombre}</h1>
          {establecimiento && (
            <p className="mt-1 text-gray-400">
              {establecimiento.nombre} · {establecimiento.zona}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${
              lote.disponible ? 'bg-success/10 text-success' : 'bg-primary/10 text-primary'
            }`}
          >
            <div
              className={`h-2 w-2 rounded-full ${lote.disponible ? 'bg-success' : 'bg-primary'}`}
            />
            {lote.disponible ? 'Disponible' : 'Ocupado'}
          </div>
          <Link
            to={rutas.loteEditar(prodId, estId!, loteId!)}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-850 px-3 py-2 text-sm text-gray-300 hover:border-accent/50 hover:text-white"
          >
            <Pencil className="h-4 w-4" />
            Editar
          </Link>
          <button
            type="button"
            disabled={eliminando}
            onClick={async () => {
              if (!user || !prodId || !estId || !loteId) return;
              if (
                !confirm(
                  `¿Enviar el lote "${lote.nombre}" a la papelera? También se enviarán sus cañaverales.`
                )
              ) {
                return;
              }
              try {
                setEliminando(true);
                await papeleraService.eliminarLote(user.uid, prodId, estId, loteId, {
                  nombre: user.nombre,
                  email: user.email,
                });
                navigate(rutas.lotesLista(prodId));
              } catch (err) {
                setError(mensajeError(err, 'No se pudo eliminar el lote.'));
                setEliminando(false);
              }
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-danger/30 px-3 py-2 text-sm text-danger hover:bg-danger/10 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
            {eliminando ? '...' : 'Eliminar'}
          </button>
        </div>
      </div>

      {/* 1. Resumen del lote */}
      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="card">
          <p className="text-sm text-gray-400">Superficie legal</p>
          <p className="mt-1 font-mono text-xl font-semibold text-white">
            {lote.superficieTotalHa.toFixed(2)} ha
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-400">Región agroecológica</p>
          <p className="mt-1 text-white">{lote.regionAgroecologica || '—'}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-400">Suelo</p>
          <p className="mt-1 text-white">{lote.clasificacionSuelo}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-400">Riego</p>
          <p className="mt-1 flex items-center gap-2 text-white">
            <Droplets className="h-4 w-4 text-accent" />
            {riegoLabel}
          </p>
        </div>
      </div>

      {/* 2. Mapa debajo del resumen */}
      <div className="mb-8 rounded-xl border border-gray-850 bg-surface p-6">
        <h2 className="mb-3 text-lg font-semibold text-white">Mapa del lote y cañaverales</h2>
        <VistaSuperposicionLote
          loteNombre={lote.nombre}
          superficieTotalHa={lote.superficieTotalHa}
          poligonoLote={lote.poligono}
          cañaverales={cañaverales}
          latitud={lote.latitud}
          longitud={lote.longitud}
          height="400px"
        />
      </div>

      <div className="mb-8 rounded-xl border border-gray-850 bg-surface p-6">
        <h2 className="mb-4 text-lg font-semibold text-white">Datos adicionales</h2>
        <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
          <div className="flex items-center gap-2 text-gray-300">
            <MapPin className="h-4 w-4 text-primary" />
            <span className="font-mono">
              {lote.latitud.toFixed(6)}, {lote.longitud.toFixed(6)}
            </span>
          </div>
          <div>
            <span className="text-gray-400">Napa freática: </span>
            <span className="text-white">{lote.napaFreatica}</span>
          </div>
          <div>
            <span className="text-gray-400">Posibilidad de riego: </span>
            <span className="text-white">{lote.posibilidadRiego}</span>
          </div>
          <div>
            <span className="text-gray-400">Pluviómetro: </span>
            <span className="text-white">{lote.pluviometro}</span>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-850 bg-surface p-6">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sprout className="h-5 w-5 text-accent" />
            <h2 className="text-lg font-semibold text-white">Cañaverales</h2>
          </div>
          <Link
            to={rutas.cañaveralNuevo(prodId, estId!, loteId!)}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-gray-900 transition-colors hover:bg-accent/90"
          >
            <Plus className="h-4 w-4" />
            Nuevo cañaveral
          </Link>
        </div>

        {cañaverales.length === 0 ? (
          <div className="py-12 text-center">
            <Sprout className="mx-auto mb-4 h-12 w-12 text-gray-600" />
            <p className="text-gray-400">No hay cañaverales registrados en este lote.</p>
            <Link
              to={rutas.cañaveralNuevo(prodId, estId!, loteId!)}
              className="btn-primary mt-4 inline-flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Agregar primer cañaveral
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {cañaverales.map((cañaveral) => (
              <Link
                key={cañaveral.id}
                to={rutas.cañaveral(prodId, estId!, loteId!, cañaveral.id)}
                className="rounded-lg border border-gray-850 bg-background p-5 transition-colors hover:border-accent/50"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-white">{cañaveral.nombre}</h3>
                    <p className="mt-1 text-sm text-gray-400">{cañaveral.variedad}</p>
                  </div>
                  <Sprout className="h-5 w-5 text-accent" />
                </div>
                <div className="mt-4 flex gap-4 text-sm">
                  <div>
                    <span className="text-gray-400">Superficie: </span>
                    <span className="font-mono text-white">
                      {cañaveral.superficieHa.toFixed(2)} ha
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400">Edad: </span>
                    <span className="text-white">
                      {EDAD_CAÑAVERAL_LABELS[cañaveral.edad]}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};