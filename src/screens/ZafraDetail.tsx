import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Calendar, ClipboardList, Plus, Eye, AlertCircle, DollarSign } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useProductor } from '../contexts/ProductorContext';
import { useEstructuraParams } from '../hooks/useEstructuraParams';
import { cañaveralService } from '../services/cañaveralService';
import { zafraService, getZafraPeriodo } from '../services/zafraService';
import { tareaService } from '../services/tareaService';
import { loteService } from '../services/loteService';
import { getPeriodoZafraActual } from '../lib/periodoZafra';
import { EDAD_CAÑAVERAL_LABELS } from '../lib/edadCañaveral';
import { CATEGORIA_TAREA_LABELS } from '../lib/seedPlantillas';
import { rutas } from '../lib/rutas';
import { mensajeError, mensajes } from '../lib/mensajes';
import { CañaveralMVP, TareaZafra, Zafra } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ErrorAviso } from '../components/ErrorAviso';
import { TareaEstadoBadge } from '../components/TareaEstadoBadge';
import { ResumenCostosZafra } from '../components/ResumenCostosZafra';
import { Breadcrumb, breadcrumbProductor } from '../components/Breadcrumb';
import { ModalCerrarZafra } from '../components/ModalCerrarZafra';
import { getGestionZafra } from '../lib/gestionZafra';
import { getGestionEconomica } from '../lib/gestionEconomica';
import { useEconomiaHabilitada } from '../hooks/useEconomia';
import {
  calcularRentabilidadCanaroi,
  edadAppACanaroi,
} from '../lib/canaroi/calcularRentabilidad';
import { zafraAutomationService } from '../services/zafraAutomationService';

export const ZafraDetail: React.FC = () => {
  const { estId, loteId, cañaveralId, zafraId } = useEstructuraParams();
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const navigate = useNavigate();
  const economiaOn = useEconomiaHabilitada();
  const gestionEconomica = getGestionEconomica(productor);

  const [zafra, setZafra] = useState<Zafra | null>(null);
  const [cañaveral, setCañaveral] = useState<CañaveralMVP | null>(null);
  const [loteNombre, setLoteNombre] = useState('');
  const [tareas, setTareas] = useState<TareaZafra[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [reintento, setReintento] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [showCosechaSugerencia, setShowCosechaSugerencia] = useState(false);
  const [cerrando, setCerrando] = useState(false);
  const [abriendo, setAbriendo] = useState(false);

  const periodoActual = getPeriodoZafraActual();
  const gestionZafra = getGestionZafra(productor);

  const tareaParams =
    prodId && estId && loteId && cañaveralId
      ? { prodId, estId, loteId, cañaveralId }
      : null;

  const reload = async () => {
    if (!user || !tareaParams || !zafraId) return;

    const [zafraData, cañaveralData, tareasData, loteData] = await Promise.all([
      zafraService.getZafra(user.uid, prodId!, estId!, loteId!, cañaveralId!, zafraId),
      cañaveralService.getCañaveral(user.uid, prodId!, estId!, loteId!, cañaveralId!),
      tareaService.getTareas(user.uid, tareaParams, zafraId),
      loteService.getLote(user.uid, prodId!, estId!, loteId!),
    ]);

    setZafra(zafraData);
    setCañaveral(cañaveralData);
    setTareas(tareasData);
    setLoteNombre(loteData?.nombre ?? '');

    const cosechaEjecutada = tareasData.some(
      (t) => t.categoria === 'COSECHA' && t.estado === 'LABOR_EJECUTADA'
    );
    setShowCosechaSugerencia(
      zafraData?.estado === 'ABIERTA' && cosechaEjecutada
    );
  };

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId || !estId || !loteId || !cañaveralId || !zafraId) return;

      try {
        setLoading(true);
        setErrorCarga(null);
        await reload();
      } catch (err) {
        setErrorCarga(mensajeError(err, mensajes.pantallas.errorCargarZafra));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [user, prodId, estId, loteId, cañaveralId, zafraId, reintento]);

  const buildCierreEconomico = async (rendimiento: {
    tch: number;
    toneladas: number;
    bolsas: number;
    precioBolsa: number;
  }) => {
    if (!economiaOn || !user || !tareaParams || !zafraId || !cañaveral) {
      return { economiaHabilitada: false as const };
    }

    const p = gestionEconomica.parametrosCanaroi ?? {};
    const tc = p.tipoCambio && p.tipoCambio > 0 ? p.tipoCambio : 1000;
    const resumen = tareaService.calcularResumenCostos(tareas);
    const costoTareasUsd = resumen.comprometido + resumen.ejecutado;
    const cerradasPrevias = await zafraService.contarZafrasCerradas(
      user.uid,
      prodId!,
      estId!,
      loteId!,
      cañaveralId!
    );

    const result = calcularRentabilidadCanaroi({
      tipoCambio: tc,
      precioBolsa: rendimiento.precioBolsa,
      tch: rendimiento.tch,
      rtoFabril: (p.rtoFabrilPorcent ?? 10) / 100,
      trash: (p.trashPorcent ?? 8) / 100,
      participacionCañero: (p.participacionCañeroPorcent ?? 58) / 100,
      descEEAOC: (p.descEEAOCPorcent ?? 0.6) / 100,
      descIPAAT: (p.descIPAATPorcent ?? 0.35) / 100,
      edad: edadAppACanaroi(cañaveral.edad),
      modoAmortizacion: gestionEconomica.modoAmortizacion ?? 'POR_AÑOS',
      añosAmortizacion: gestionEconomica.añosAmortizacionPlantacion ?? 5,
      zafrasCerradas: cerradasPrevias + 1,
      costoPlantacion: cañaveral.costoPlantacionUsd ?? 0,
      costoPlantacionMoneda: 'usd',
      arriendoBolsas: p.arriendoBolsas ?? 10,
      costoManejoUsdHa:
        cañaveral.superficieHa > 0 ? costoTareasUsd / cañaveral.superficieHa : 0,
      costoCosecha: p.costoCosecha ?? 0,
      costoCosechaMoneda: p.costoCosechaMoneda ?? 'usd',
      costoArranque: p.costoArranque ?? 0,
      costoArranqueMoneda: p.costoArranqueMoneda ?? 'usd',
      costoFleteKm: p.costoFleteKm ?? 0,
      costoFleteKmMoneda: p.costoFleteKmMoneda ?? 'usd',
      distanciaKm: p.distanciaKmDefault ?? 30,
      administracion: p.administracion ?? 0,
      administracionMoneda: p.administracionMoneda ?? 'usd',
    });

    const amortUsd = tc > 0 ? result.amortizacionPesos / tc : 0;
    const egresoUsdHa = tc > 0 ? result.egresoTotalPesos / tc : 0;
    const margenUsdHa = result.margenUsd;

    return {
      economiaHabilitada: true as const,
      margenNetoHa: margenUsdHa,
      costoAmortizacionUsd: amortUsd * cañaveral.superficieHa,
      costoTareasUsd,
      costoTotalUsd: egresoUsdHa * cañaveral.superficieHa,
    };
  };

  const handleCerrarZafra = async (rendimiento: {
    tch: number;
    toneladas: number;
    bolsas: number;
    precioBolsa: number;
  }) => {
    if (!user || !prodId || !estId || !loteId || !cañaveralId || !zafraId || !cañaveral) return;

    try {
      setCerrando(true);
      setError(null);

      const economico = await buildCierreEconomico(rendimiento);

      if (gestionZafra.modo === 'POR_COSECHA') {
        const resultado = await zafraAutomationService.cerrarConRendimiento(
          user.uid,
          prodId,
          estId,
          loteId,
          cañaveralId,
          zafraId,
          rendimiento,
          gestionZafra,
          economico
        );
        setShowModal(false);
        setShowCosechaSugerencia(false);
        if (resultado.nuevaZafraId) {
          navigate(
            rutas.zafra(prodId, estId, loteId, cañaveralId, resultado.nuevaZafraId)
          );
          return;
        }
      } else {
        await zafraService.cerrarZafra(
          user.uid,
          prodId,
          estId,
          loteId,
          cañaveralId,
          zafraId,
          rendimiento,
          cañaveral.superficieHa,
          economico
        );
        setShowModal(false);
        setShowCosechaSugerencia(false);
      }

      await reload();
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCerrarZafra));
    } finally {
      setCerrando(false);
    }
  };

  const handleAbrirZafraActual = async () => {
    if (!user || !prodId || !estId || !loteId || !cañaveralId || !cañaveral) return;

    try {
      setAbriendo(true);
      setError(null);
      const cerradas = await zafraService.contarZafrasCerradas(
        user.uid,
        prodId,
        estId,
        loteId,
        cañaveralId
      );
      const periodo = cañaveralService.periodoZafraAAbrir(cañaveral, cerradas);
      await zafraService.createZafra(
        user.uid,
        prodId,
        estId,
        loteId,
        cañaveralId,
        periodo
      );
      await reload();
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

  if (!zafra || !cañaveral) {
    return (
      <div className="py-20">
        {errorCarga ? (
          <ErrorAviso mensaje={errorCarga} onRetry={() => setReintento((n) => n + 1)} />
        ) : (
          <div className="text-center">
            <p className="mb-4 text-gray-400">Zafra no encontrada</p>
            <Link
              to={rutas.cañaveral(prodId, estId!, loteId!, cañaveralId!)}
              className="btn-primary inline-flex"
            >
              Volver al cañaveral
            </Link>
          </div>
        )}
      </div>
    );
  }

  const periodoZafra = getZafraPeriodo(zafra);
  // El handler calcula el período exacto; el label usa el período calendario actual
  // (coincide con plantación + efectivos en el flujo normal post-cierre).
  const puedeAbrirSiguiente =
    zafra.estado === 'CERRADA' && periodoZafra !== periodoActual;

  const amortizacion = zafra.costoAmortizacionUsd ?? 0;
  const resumen = tareaService.calcularResumenCostos(tareas, amortizacion);

  return (
    <div className="animate-fade-in">
      <Breadcrumb
        items={[
          ...breadcrumbProductor(prodId, productor?.nombre ?? 'Empresa'),
          { label: loteNombre || 'Lote', to: rutas.lote(prodId, estId!, loteId!) },
          {
            label: cañaveral.nombre,
            to: rutas.cañaveral(prodId, estId!, loteId!, cañaveralId!),
          },
          { label: `Zafra ${periodoZafra}` },
        ]}
      />

      <div className="mb-8 flex items-start justify-between">
        <div>
          <div className="mb-2 flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white">Zafra {periodoZafra}</h1>
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                zafra.estado === 'ABIERTA'
                  ? 'bg-success/10 text-success'
                  : 'bg-gray-850 text-gray-300'
              }`}
            >
              {zafra.estado === 'ABIERTA' ? 'Abierta' : 'Cerrada'}
            </span>
          </div>
          <p className="text-gray-400">
            {cañaveral.nombre} · {cañaveral.variedad} ·{' '}
            {EDAD_CAÑAVERAL_LABELS[cañaveral.edad]}
          </p>
        </div>

        <div className="flex gap-3">
          {puedeAbrirSiguiente && (
            <button
              onClick={handleAbrirZafraActual}
              disabled={abriendo}
              className="btn-secondary flex items-center gap-2 disabled:opacity-50"
            >
              <Calendar className="h-4 w-4" />
              {abriendo ? 'Abriendo...' : `Abrir zafra ${periodoActual}`}
            </button>
          )}
          {zafra.estado === 'ABIERTA' && (
            <button onClick={() => setShowModal(true)} className="btn-primary">
              Cerrar zafra
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {showCosechaSugerencia && (
        <div className="mb-6 flex items-start justify-between gap-4 rounded-xl border border-accent/30 bg-accent/5 p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div>
              <p className="font-medium text-white">Cosecha ejecutada</p>
              <p className="mt-1 text-sm text-gray-400">
                Registraste una tarea de cosecha. ¿Querés cerrar la zafra con el rendimiento
                obtenido?
              </p>
            </div>
          </div>
          <button onClick={() => setShowModal(true)} className="btn-primary shrink-0 text-sm">
            Cerrar zafra
          </button>
        </div>
      )}

      {zafra.estado === 'CERRADA' && (
        <div className="mb-8 rounded-xl border border-gray-850 bg-surface p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">Rendimiento</h2>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            <div>
              <p className="text-sm text-gray-400">TCH</p>
              <p className="font-mono text-xl font-semibold text-white">
                {zafra.tch?.toFixed(1) ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-400">Toneladas</p>
              <p className="font-mono text-xl font-semibold text-white">
                {zafra.toneladas?.toLocaleString('es-AR') ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-400">Bolsas</p>
              <p className="font-mono text-xl font-semibold text-white">
                {zafra.bolsas?.toLocaleString('es-AR') ?? '—'}
              </p>
            </div>
            {economiaOn && (
              <div>
                <p className="text-sm text-gray-400">Margen neto / ha</p>
                <p className="font-mono text-xl font-semibold text-accent">
                  {zafra.margenNetoHa != null
                    ? `USD ${zafra.margenNetoHa.toFixed(2)}`
                    : '—'}
                </p>
              </div>
            )}
          </div>
          {zafra.closedAt && (
            <p className="mt-4 text-sm text-gray-500">
              Cerrada el {zafra.closedAt.toDate().toLocaleDateString('es-AR')}
            </p>
          )}
        </div>
      )}

      {economiaOn && (
        <div className="mb-8 rounded-xl border border-gray-850 bg-surface p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-white">Resumen de costos</h2>
            <Link
              to={rutas.canaroiZafra(prodId, estId!, loteId!, cañaveralId!, zafraId!)}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-850 px-3 py-2 text-sm text-gray-300 transition-colors hover:border-accent/50 hover:text-accent"
            >
              <DollarSign className="h-4 w-4" />
              CanaROI
            </Link>
          </div>
          <ResumenCostosZafra resumen={resumen} />
          {zafra.costoTotalUsd != null && zafra.costoTotalUsd > 0 && (
            <p className="mt-3 text-sm text-gray-500">
              Costo registrado en zafra:{' '}
              <span className="font-mono text-gray-300">
                USD {zafra.costoTotalUsd.toFixed(2)}
              </span>
            </p>
          )}
        </div>
      )}

      <div className="rounded-xl border border-gray-850 bg-surface p-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ClipboardList className="h-5 w-5 text-accent" />
            <h2 className="text-lg font-semibold text-white">Tareas</h2>
          </div>
          {zafra.estado === 'ABIERTA' && (
            <div className="flex gap-2">
              <Link
                to={rutas.tareaNueva(prodId, estId!, loteId!, cañaveralId!, zafraId!, 'plantilla')}
                className="btn-primary flex items-center gap-2 text-sm"
              >
                <Plus className="h-4 w-4" />
                Desde plantilla
              </Link>
              <Link
                to={rutas.tareaNueva(prodId, estId!, loteId!, cañaveralId!, zafraId!, 'manual')}
                className="btn-secondary flex items-center gap-2 text-sm"
              >
                <Plus className="h-4 w-4" />
                Manual
              </Link>
            </div>
          )}
        </div>

        {tareas.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-gray-400">No hay tareas en esta zafra.</p>
            {zafra.estado === 'ABIERTA' && (
              <Link
                to={rutas.tareaNueva(prodId, estId!, loteId!, cañaveralId!, zafraId!, 'plantilla')}
                className="btn-primary mt-4 inline-flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Crear primera tarea
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-gray-850">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-850 bg-background">
                <tr>
                  <th className="px-4 py-3 font-medium text-gray-400">Nombre</th>
                  <th className="px-4 py-3 font-medium text-gray-400">Categoría</th>
                  <th className="px-4 py-3 font-medium text-gray-400">Estado</th>
                  {economiaOn && (
                    <th className="px-4 py-3 font-medium text-gray-400">Costo total</th>
                  )}
                  <th className="px-4 py-3 font-medium text-gray-400">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {tareas.map((tarea) => (
                  <tr key={tarea.id} className="border-b border-gray-850 last:border-0">
                    <td className="px-4 py-3 text-white">{tarea.nombre}</td>
                    <td className="px-4 py-3 text-gray-300">
                      {CATEGORIA_TAREA_LABELS[tarea.categoria]}
                    </td>
                    <td className="px-4 py-3">
                      <TareaEstadoBadge estado={tarea.estado} />
                    </td>
                    {economiaOn && (
                      <td className="px-4 py-3 font-mono text-accent">
                        USD {tarea.costoTotal.toFixed(2)}
                      </td>
                    )}
                    <td className="px-4 py-3">
                      <Link
                        to={rutas.tarea(
                          prodId,
                          estId!,
                          loteId!,
                          cañaveralId!,
                          zafraId!,
                          tarea.id
                        )}
                        className="inline-flex items-center gap-1 text-sm text-gray-400 hover:text-accent"
                      >
                        <Eye className="h-4 w-4" />
                        Ver
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ModalCerrarZafra
        open={showModal}
        periodo={periodoZafra}
        cañaveralNombre={cañaveral.nombre}
        cerrando={cerrando}
        economiaHabilitada={economiaOn}
        onConfirm={handleCerrarZafra}
        onCancel={() => setShowModal(false)}
      />
    </div>
  );
};