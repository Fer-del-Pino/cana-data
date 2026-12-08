import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Calendar, Sprout, Plus, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useProductor } from '../contexts/ProductorContext';
import { useEconomiaHabilitada } from '../hooks/useEconomia';
import {
  zafraService,
  ZafraConContexto,
  CañaveralPendienteZafra,
  getZafraPeriodo,
} from '../services/zafraService';
import { cañaveralService } from '../services/cañaveralService';
import { getPeriodoZafraActual } from '../lib/periodoZafra';
import { getGestionZafra, labelModoGestionZafra } from '../lib/gestionZafra';
import { rutas } from '../lib/rutas';
import { mensajeError, mensajes } from '../lib/mensajes';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ErrorAviso } from '../components/ErrorAviso';

export const Zafras: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const economiaOn = useEconomiaHabilitada();
  const gestionZafra = getGestionZafra(productor);
  const navigate = useNavigate();
  const periodoActual = getPeriodoZafraActual();

  const [zafras, setZafras] = useState<ZafraConContexto[]>([]);
  const [pendientes, setPendientes] = useState<CañaveralPendienteZafra[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState<'todas' | 'abiertas' | 'cerradas'>('todas');
  const [abriendoId, setAbriendoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [reintento, setReintento] = useState(0);

  const reload = async () => {
    if (!user || !prodId) return;

    const [todas, pendientesData] = await Promise.all([
      zafraService.getTodasLasZafras(user.uid, prodId),
      zafraService.getCañaveralesPendientesPeriodo(user.uid, prodId, periodoActual),
    ]);

    const ordenadas = [...todas].sort((a, b) =>
      getZafraPeriodo(b).localeCompare(getZafraPeriodo(a))
    );
    setZafras(ordenadas);
    setPendientes(pendientesData);
  };

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId) return;

      try {
        setLoading(true);
        setErrorCarga(null);
        await reload();
      } catch (err) {
        setErrorCarga(mensajeError(err, mensajes.pantallas.errorCargarZafras));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [user, prodId, periodoActual, reintento]);

  if (loadingProductor) {
    return <LoadingSpinner className="py-20" />;
  }

  if (!prodId) {
    return <Navigate to={rutas.productores()} replace />;
  }

  const handleAbrirZafra = async (pendiente: CañaveralPendienteZafra) => {
    if (!user || !prodId) return;

    try {
      setAbriendoId(pendiente.cañaveralId);
      setError(null);
      const cañaveral = await cañaveralService.getCañaveral(
        user.uid,
        prodId,
        pendiente.estId,
        pendiente.loteId,
        pendiente.cañaveralId
      );
      if (!cañaveral) throw new Error(mensajes.negocio.cañaveralNoEncontrado);
      const cerradas = await zafraService.contarZafrasCerradas(
        user.uid,
        prodId,
        pendiente.estId,
        pendiente.loteId,
        pendiente.cañaveralId
      );
      const periodo = cañaveralService.periodoZafraAAbrir(cañaveral, cerradas);
      const zafra = await zafraService.createZafra(
        user.uid,
        prodId,
        pendiente.estId,
        pendiente.loteId,
        pendiente.cañaveralId,
        periodo
      );
      navigate(
        rutas.zafra(prodId, pendiente.estId, pendiente.loteId, pendiente.cañaveralId, zafra.id)
      );
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorAbrirZafra));
    } finally {
      setAbriendoId(null);
    }
  };

  const zafrasFiltradas = zafras.filter((z) => {
    if (filtro === 'abiertas') return z.estado === 'ABIERTA';
    if (filtro === 'cerradas') return z.estado === 'CERRADA';
    return true;
  });

  const abiertas = zafras.filter((z) => z.estado === 'ABIERTA').length;
  const cerradas = zafras.filter((z) => z.estado === 'CERRADA').length;

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Zafras</h1>
        <p className="mt-1 text-gray-400">
          Zafras abiertas y cerradas · Período actual:{' '}
          <span className="font-mono text-accent">{periodoActual}</span>
        </p>
        {gestionZafra.modo !== 'MANUAL' && (
          <span className="mt-3 inline-flex rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
            {gestionZafra.modo === 'POR_COSECHA'
              ? mensajes.gestionZafra.badgeCosecha
              : mensajes.gestionZafra.badgeFecha}
            {' · '}
            {labelModoGestionZafra(gestionZafra.modo)}
          </span>
        )}
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="card">
          <p className="text-sm text-gray-400">Total</p>
          <p className="font-mono text-2xl font-bold text-white">{zafras.length}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-400">Abiertas</p>
          <p className="font-mono text-2xl font-bold text-success">{abiertas}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-400">Cerradas</p>
          <p className="font-mono text-2xl font-bold text-gray-300">{cerradas}</p>
        </div>
      </div>

      {errorCarga && (
        <div className="mb-6">
          <ErrorAviso mensaje={errorCarga} onRetry={() => setReintento((n) => n + 1)} />
        </div>
      )}

      {error && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-danger/30 bg-danger/10 p-4">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
          <p className="text-sm text-danger">{error}</p>
        </div>
      )}

      {!loading && pendientes.length > 0 && (
        <div className="mb-8 rounded-xl border border-accent/30 bg-accent/5 p-6">
          <div className="mb-4 flex items-center gap-3">
            <Calendar className="h-5 w-5 text-accent" />
            <h2 className="text-lg font-semibold text-white">
              Cañaverales sin zafra {periodoActual}
            </h2>
          </div>
          <p className="mb-4 text-sm text-gray-400">
            {gestionZafra.modo !== 'MANUAL'
              ? mensajes.gestionZafra.pendientesAuto
              : 'Abrí la zafra del período actual para registrar tareas y costos.'}
          </p>
          <div className="space-y-3">
            {pendientes.map((p) => (
              <div
                key={p.cañaveralId}
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-gray-850 bg-surface p-4"
              >
                <div>
                  <p className="font-medium text-white">{p.cañaveralNombre}</p>
                  <p className="text-sm text-gray-400">Lote: {p.loteNombre}</p>
                  {p.tieneZafraAbierta && (
                    <p className="mt-1 text-xs text-accent">
                      Tiene otra zafra abierta — cerrala antes de abrir una nueva
                    </p>
                  )}
                </div>
                <button
                  onClick={() => handleAbrirZafra(p)}
                  disabled={abriendoId === p.cañaveralId || p.tieneZafraAbierta}
                  className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  {abriendoId === p.cañaveralId
                    ? 'Abriendo...'
                    : `Abrir zafra ${periodoActual}`}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mb-6 flex gap-2">
        {(['todas', 'abiertas', 'cerradas'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFiltro(f)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              filtro === f
                ? 'bg-primary/30 text-accent border border-primary/40'
                : 'text-gray-400 hover:bg-gray-850 hover:text-white'
            }`}
          >
            {f === 'todas' ? 'Todas' : f === 'abiertas' ? 'Abiertas' : 'Cerradas'}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner className="py-20" />
      ) : zafrasFiltradas.length === 0 ? (
        <div className="py-20 text-center">
          <Calendar className="mx-auto mb-4 h-16 w-16 text-gray-600" />
          <h3 className="mb-2 text-xl font-semibold text-white">No hay zafras</h3>
          <p className="mb-6 text-gray-400">
            Creá un cañaveral en un lote para iniciar la zafra {periodoActual}.
          </p>
          <Link to={rutas.cañaveralesLista(prodId)} className="btn-primary inline-flex items-center gap-2">
            <Sprout className="h-4 w-4" />
            Ir a cañaverales
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {zafrasFiltradas.map((zafra) => (
            <Link
              key={zafra.id}
              to={rutas.zafra(
                prodId,
                zafra.estId,
                zafra.loteId,
                zafra.cañaveralId,
                zafra.id
              )}
              className="flex items-center justify-between rounded-xl border border-gray-850 bg-surface p-5 transition-colors hover:border-accent/50"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/20">
                  <Sprout className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <p className="font-semibold text-white">Zafra {getZafraPeriodo(zafra)}</p>
                  <p className="text-sm text-gray-400">
                    {zafra.cañaveralNombre} · {zafra.loteNombre}
                  </p>
                  {zafra.estado === 'CERRADA' && zafra.tch != null && (
                    <p className="mt-1 text-sm text-gray-500">
                      TCH: <span className="font-mono">{zafra.tch.toFixed(1)}</span>
                      {economiaOn && zafra.margenNetoHa != null && (
                        <>
                          {' '}
                          · Margen:{' '}
                          <span className="font-mono text-accent">
                            USD {zafra.margenNetoHa.toFixed(2)}/ha
                          </span>
                        </>
                      )}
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
  );
};