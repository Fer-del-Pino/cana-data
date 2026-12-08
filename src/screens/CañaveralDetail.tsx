import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Calendar, Plus, Sprout, ClipboardList, Pencil, Trash2 } from 'lucide-react';
import { TIPO_TAREA_CAÑAVERAL_LABELS } from '../lib/tipoTareaCañaveral';
import { TareaEstadoBadge } from '../components/TareaEstadoBadge';
import { useAuth } from '../hooks/useAuth';
import { useProductor } from '../contexts/ProductorContext';
import { useEstructuraParams } from '../hooks/useEstructuraParams';
import { useEconomiaHabilitada } from '../hooks/useEconomia';
import { cañaveralService } from '../services/cañaveralService';
import { zafraService, getZafraPeriodo } from '../services/zafraService';
import { tareaCañaveralService } from '../services/tareaCañaveralService';
import { loteService } from '../services/loteService';
import { papeleraService } from '../services/papeleraService';
import { getPeriodoZafraActual } from '../lib/periodoZafra';
import { EDAD_CAÑAVERAL_LABELS } from '../lib/edadCañaveral';
import { BannerEdadDesincronizada } from '../components/BannerEdadDesincronizada';
import { ErrorAviso } from '../components/ErrorAviso';
import { rutas } from '../lib/rutas';
import { mensajeError, mensajes } from '../lib/mensajes';
import { CañaveralMVP, Zafra, TareaCañaveral } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Breadcrumb, breadcrumbProductor } from '../components/Breadcrumb';
import { MapaPoligono } from '../components/MapaPoligono';

export const CañaveralDetail: React.FC = () => {
  const { estId, loteId, cañaveralId } = useEstructuraParams();
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const economiaOn = useEconomiaHabilitada();
  const navigate = useNavigate();

  const [cañaveral, setCañaveral] = useState<CañaveralMVP | null>(null);
  const [loteNombre, setLoteNombre] = useState('');
  const [lotePoligono, setLotePoligono] = useState<CañaveralMVP['poligono']>();
  const [zafrias, setZafrias] = useState<Zafra[]>([]);
  const [tareasCañaveral, setTareasCañaveral] = useState<TareaCañaveral[]>([]);
  const [loading, setLoading] = useState(true);
  const [abriendo, setAbriendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [reintento, setReintento] = useState(0);
  const [zafrasCerradas, setZafrasCerradas] = useState(0);

  const periodoActual = getPeriodoZafraActual();
  const zafraAbierta = zafrias.find((z) => z.estado === 'ABIERTA');

  const tareaParams =
    prodId && estId && loteId && cañaveralId
      ? { prodId, estId, loteId, cañaveralId }
      : null;

  const reload = async () => {
    if (!user || !prodId || !estId || !loteId || !cañaveralId || !tareaParams) return;

    const [cañaveralData, zafriasData, loteData, tareasData] = await Promise.all([
      cañaveralService.getCañaveral(user.uid, prodId, estId, loteId, cañaveralId),
      zafraService.getZafrias(user.uid, prodId, estId, loteId, cañaveralId),
      loteService.getLote(user.uid, prodId, estId, loteId),
      tareaCañaveralService.getTareas(user.uid, tareaParams),
    ]);

    setCañaveral(cañaveralData);
    setZafrias(zafriasData);
    setZafrasCerradas(zafriasData.filter((z) => z.estado === 'CERRADA').length);
    setLoteNombre(loteData?.nombre ?? '');
    setLotePoligono(loteData?.poligono);
    setTareasCañaveral(tareasData);
  };

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId || !estId || !loteId || !cañaveralId) return;

      try {
        setLoading(true);
        setErrorCarga(null);
        await reload();
      } catch (err) {
        setErrorCarga(mensajeError(err, mensajes.pantallas.errorCargarCañaveral));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [user, prodId, estId, loteId, cañaveralId, reintento]);

  const periodoAAbrir = cañaveral
    ? cañaveralService.periodoZafraAAbrir(cañaveral, zafrasCerradas)
    : periodoActual;

  const handleAbrirZafra = async () => {
    if (!user || !prodId || !estId || !loteId || !cañaveralId || !cañaveral) return;

    try {
      setAbriendo(true);
      setError(null);
      const periodo = cañaveralService.periodoZafraAAbrir(cañaveral, zafrasCerradas);
      const zafra = await zafraService.createZafra(
        user.uid,
        prodId,
        estId,
        loteId,
        cañaveralId,
        periodo
      );
      navigate(rutas.zafra(prodId, estId, loteId, cañaveralId, zafra.id));
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorAbrirZafra));
    } finally {
      setAbriendo(false);
    }
  };

  if (loadingProductor) {
    return <LoadingSpinner className="py-20" />;
  }

  if (!prodId) {
    return <Navigate to={rutas.productores()} replace />;
  }

  if (loading) {
    return <LoadingSpinner className="py-20" />;
  }

  if (!cañaveral) {
    return (
      <div className="space-y-4 py-20">
        {errorCarga ? (
          <ErrorAviso mensaje={errorCarga} onRetry={() => setReintento((n) => n + 1)} />
        ) : (
          <p className="text-center text-gray-400">Cañaveral no encontrado</p>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          <Link to={rutas.cañaveralesLista(prodId)} className="btn-primary inline-flex">
            Volver a cañaverales
          </Link>
          {estId && loteId && (
            <Link to={rutas.lote(prodId, estId, loteId)} className="btn-secondary inline-flex">
              Ver lote
            </Link>
          )}
        </div>
      </div>
    );
  }

  const tareasPlantacionSuelo = tareasCañaveral.filter(
    (t) => t.tipo === 'PLANTACION' || t.tipo === 'PREPARACION_SUELO'
  );

  return (
    <div className="animate-fade-in">
      <Breadcrumb
        items={[
          ...breadcrumbProductor(prodId, productor?.nombre ?? 'Empresa'),
          { label: loteNombre || 'Lote', to: rutas.lote(prodId, estId!, loteId!) },
          { label: cañaveral.nombre },
        ]}
      />

      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{cañaveral.nombre}</h1>
          <p className="mt-1 text-gray-400">
            {cañaveral.variedad} · {EDAD_CAÑAVERAL_LABELS[cañaveral.edad]}
            {cañaveral.activo === false && (
              <span className="ml-2 rounded-full bg-gray-850 px-2 py-0.5 text-xs text-gray-400">
                Inactivo (descepe)
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={rutas.cañaveralEditar(prodId, estId!, loteId!, cañaveralId!)}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-850 px-4 py-2 text-sm text-gray-300 transition-colors hover:border-accent/50 hover:text-white"
          >
            <Pencil className="h-4 w-4" />
            Editar
          </Link>
          <button
            type="button"
            onClick={async () => {
              if (!user || !prodId || !estId || !loteId || !cañaveralId) return;
              if (
                !confirm(
                  `¿Enviar el cañaveral "${cañaveral.nombre}" a la papelera? Podés restaurarlo desde el menú Papelera.`
                )
              ) {
                return;
              }
              try {
                setError(null);
                await papeleraService.eliminarCañaveral(
                  user.uid,
                  prodId,
                  estId,
                  loteId,
                  cañaveralId,
                  { nombre: user.nombre, email: user.email }
                );
                navigate(rutas.cañaveralesLista(prodId));
              } catch (err) {
                setError(mensajeError(err, 'No se pudo eliminar el cañaveral.'));
              }
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-danger/30 px-4 py-2 text-sm text-danger hover:bg-danger/10"
          >
            <Trash2 className="h-4 w-4" />
            Eliminar
          </button>
          {!zafraAbierta && (
            <button
              onClick={handleAbrirZafra}
              disabled={abriendo}
              className="btn-primary flex items-center gap-2 disabled:opacity-50"
            >
              <Calendar className="h-4 w-4" />
              {abriendo ? 'Abriendo...' : `Abrir zafra ${periodoAAbrir}`}
            </button>
          )}
        </div>
      </div>

      {user && (
        <BannerEdadDesincronizada
          uid={user.uid}
          prodId={prodId}
          estId={estId!}
          loteId={loteId!}
          cañaveral={cañaveral}
          zafrasCerradas={zafrasCerradas}
          onSincronizado={reload}
        />
      )}

      {(lotePoligono || cañaveral.poligono) && (
        <div className="mb-8">
          <MapaPoligono
            poligonoLote={lotePoligono}
            poligonosCañaverales={
              cañaveral.poligono
                ? [{ nombre: cañaveral.nombre, variedad: cañaveral.variedad, poligono: cañaveral.poligono }]
                : []
            }
            height="360px"
          />
        </div>
      )}

      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="card">
          <p className="text-sm text-gray-400">Superficie</p>
          <p className="mt-1 font-mono text-xl font-semibold text-white">
            {cañaveral.superficieHa.toFixed(2)} ha
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-400">Variedad</p>
          <p className="mt-1 text-white">{cañaveral.variedad}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-400">Fecha de plantación</p>
          <p className="mt-1 text-white">
            {cañaveral.fechaPlantacion.toDate().toLocaleDateString('es-AR')}
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {!zafraAbierta && (
        <div className="mb-6 rounded-xl border border-accent/30 bg-accent/5 p-4">
          <p className="text-sm text-gray-300">
            <span className="font-medium text-accent">Paso siguiente:</span> abrí la zafra{' '}
            <span className="font-mono">{periodoAAbrir}</span> para registrar tareas, costos y
            rendimiento al cierre.
          </p>
        </div>
      )}

      <div className="mb-8 rounded-xl border border-gray-850 bg-surface p-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ClipboardList className="h-5 w-5 text-accent" />
            <h2 className="text-lg font-semibold text-white">
              Tareas de implantación (amortizables)
            </h2>
          </div>
          <div className="flex gap-2">
            <Link
              to={rutas.tareaCañaveralNueva(prodId, estId!, loteId!, cañaveralId!)}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-gray-900 transition-colors hover:bg-accent/90"
            >
              <Plus className="h-4 w-4" />
              Crear tarea
            </Link>
            <Link
              to={rutas.tareasCentro(prodId)}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-850 px-3 py-2 text-sm text-gray-300 hover:text-white"
            >
              Centro de tareas
            </Link>
          </div>
        </div>

        {tareasPlantacionSuelo.length === 0 ? (
          <p className="text-sm text-gray-400">
            No hay tareas de implantación. Prep. de suelo, plantación, semilla, etc. van acá (no en
            la zafra) y suman al costo amortizable.
          </p>
        ) : (
          <div className="space-y-2">
            {tareasPlantacionSuelo.map((tarea) => (
              <Link
                key={tarea.id}
                to={rutas.tareaCañaveral(prodId, estId!, loteId!, cañaveralId!, tarea.id)}
                className="flex items-center justify-between rounded-lg border border-gray-850 bg-background px-4 py-3 transition-colors hover:border-accent/50"
              >
                <div>
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <p className="font-medium text-white">{tarea.nombre}</p>
                    <TareaEstadoBadge
                      estado={tarea.estado ?? (tarea.fechaEjecucion ? 'LABOR_EJECUTADA' : 'EN_PLAN')}
                    />
                  </div>
                  <p className="text-sm text-gray-400">
                    {TIPO_TAREA_CAÑAVERAL_LABELS[tarea.tipo]} ·{' '}
                    {tarea.superficieHa.toFixed(2)} ha ·{' '}
                    {(tarea.fechaEjecucion ?? tarea.createdAt).toDate().toLocaleDateString('es-AR')}
                  </p>
                </div>
                {economiaOn && (
                  <span className="font-mono text-sm text-accent">
                    USD {tarea.costoTotal.toFixed(2)}
                  </span>
                )}
              </Link>
            ))}
          </div>
        )}
        {economiaOn &&
          cañaveral.costoPlantacionUsd != null &&
          cañaveral.costoPlantacionUsd > 0 && (
          <p className="mt-4 text-sm text-gray-500">
            Inversión total de implantación (a amortizar):{' '}
            <span className="font-mono text-gray-300">
              USD {cañaveral.costoPlantacionUsd.toFixed(2)}
            </span>
            <span className="mt-1 block text-xs text-gray-600">
              Suma de todas las tareas de este cañaveral (prep. suelo + plantación + lo que agregues).
            </span>
          </p>
        )}
      </div>

      <div className="rounded-xl border border-gray-850 bg-surface p-6">
        <div className="mb-6 flex items-center gap-3">
          <Calendar className="h-5 w-5 text-accent" />
          <h2 className="text-lg font-semibold text-white">Zafras</h2>
          {zafraAbierta && (
            <span className="rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-medium text-success">
              Zafra abierta
            </span>
          )}
        </div>

        {zafrias.length === 0 ? (
          <div className="py-12 text-center">
            <Calendar className="mx-auto mb-4 h-12 w-12 text-gray-600" />
            <p className="text-gray-400">No hay zafras registradas.</p>
            <button
              onClick={handleAbrirZafra}
              disabled={abriendo}
              className="btn-primary mt-4 inline-flex items-center gap-2 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Abrir zafra {periodoAAbrir}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {zafrias
              .sort((a, b) => getZafraPeriodo(b).localeCompare(getZafraPeriodo(a)))
              .map((zafra) => (
                <Link
                  key={zafra.id}
                  to={rutas.zafra(prodId, estId!, loteId!, cañaveralId!, zafra.id)}
                  className="flex items-center justify-between rounded-lg border border-gray-850 bg-background p-4 transition-colors hover:border-accent/50"
                >
                  <div className="flex items-center gap-3">
                    <Sprout className="h-4 w-4 text-accent" />
                    <div>
                      <p className="font-medium text-white">Zafra {getZafraPeriodo(zafra)}</p>
                      {zafra.estado === 'CERRADA' && zafra.tch != null && (
                        <p className="text-sm text-gray-400">
                          TCH: <span className="font-mono">{zafra.tch.toFixed(1)}</span>
                        </p>
                      )}
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      zafra.estado === 'ABIERTA'
                        ? 'bg-success/10 text-success'
                        : 'bg-gray-850 text-gray-300'
                    }`}
                  >
                    {zafra.estado === 'ABIERTA' ? 'Abierta' : 'Cerrada'}
                  </span>
                </Link>
              ))}
          </div>
        )}
      </div>
    </div>
  );
};