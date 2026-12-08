import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  MapPin,
  Sprout,
  Layers,
  Calendar,
  ArrowRight,
  Building2,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useProductor } from '../contexts/ProductorContext';
import { zafraService, ZafraConContexto, getZafraPeriodo } from '../services/zafraService';
import { estructuraService } from '../services/estructuraService';
import { capasDesdeArbol, DatosMapaEmpresa } from '../services/mapaService';
import { getPeriodoZafraActual } from '../lib/periodoZafra';
import { mensajeError, mensajes } from '../lib/mensajes';
import { rutas } from '../lib/rutas';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { MapaPoligono } from '../components/MapaPoligono';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const periodoActual = getPeriodoZafraActual();
  const [resumen, setResumen] = useState({
    establecimientos: 0,
    lotes: 0,
    cañaverales: 0,
    superficieTotal: 0,
  });
  const [zafrasAbiertas, setZafrasAbiertas] = useState<ZafraConContexto[]>([]);
  const [mapa, setMapa] = useState<DatosMapaEmpresa | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reintento, setReintento] = useState(0);
  const [mostrarEst, setMostrarEst] = useState(true);
  const [mostrarLotes, setMostrarLotes] = useState(true);
  const [mostrarCanas, setMostrarCanas] = useState(true);

  const cargar = useCallback(async () => {
    if (!user || !prodId) return;
    try {
      setLoading(true);
      setError(null);
      const arbol = await estructuraService.cargarArbol(user.uid, prodId);
      const zafrasData = await zafraService.zafrasDeCañaverales(
        user.uid,
        prodId,
        arbol.cañaverales,
        (z) => z.estado === 'ABIERTA'
      );
      setResumen({
        establecimientos: arbol.establecimientos.length,
        lotes: arbol.lotes.length,
        cañaverales: arbol.cañaverales.length,
        superficieTotal: arbol.lotes.reduce((s, l) => s + l.superficieTotalHa, 0),
      });
      setZafrasAbiertas(zafrasData);
      setMapa(capasDesdeArbol(prodId, arbol));
    } catch (err) {
      setError(mensajeError(err, mensajes.generico.errorCargar));
    } finally {
      setLoading(false);
    }
  }, [user, prodId]);

  useEffect(() => {
    cargar();
  }, [cargar, reintento]);

  const capasVisibles = useMemo(() => {
    if (!mapa) return [];
    return mapa.capas.filter((c) => {
      if (c.tipo === 'ESTABLECIMIENTO') return mostrarEst;
      if (c.tipo === 'LOTE') return mostrarLotes;
      return mostrarCanas;
    });
  }, [mapa, mostrarEst, mostrarLotes, mostrarCanas]);

  if (loadingProductor) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  return (
    <div className="animate-fade-in space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Resumen</h1>
        <p className="mt-1 text-gray-400">
          {productor?.nombre ?? 'Empresa'} · Mapa y situación general
        </p>
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3">
          <p className="text-sm text-white">{error}</p>
          <button
            type="button"
            onClick={() => setReintento((n) => n + 1)}
            className="btn-primary"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* KPIs — un solo clic a la lista del menú */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          {
            label: 'Establecimientos',
            value: resumen.establecimientos,
            icon: Layers,
            to: rutas.establecimientosLista(prodId),
          },
          {
            label: 'Lotes',
            value: resumen.lotes,
            icon: MapPin,
            to: rutas.lotesLista(prodId),
          },
          {
            label: 'Cañaverales',
            value: resumen.cañaverales,
            icon: Sprout,
            to: rutas.cañaveralesLista(prodId),
          },
          {
            label: 'Ha legales',
            value: resumen.superficieTotal.toFixed(0),
            icon: Building2,
            to: rutas.lotesLista(prodId),
          },
        ].map((item) => (
          <Link
            key={item.label}
            to={item.to}
            className="card text-center transition-colors hover:border-accent/40"
          >
            <item.icon className="mx-auto mb-2 h-5 w-5 text-accent" />
            <p className="font-mono text-2xl font-bold text-white">
              {loading ? '—' : item.value}
            </p>
            <p className="text-xs text-gray-400">{item.label}</p>
          </Link>
        ))}
      </div>

      {/* Mapa integrado */}
      <section id="mapa" className="rounded-xl border border-gray-850 bg-surface p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-white">Mapa de la empresa</h2>
          <div className="flex flex-wrap gap-2 text-xs">
            <label className="inline-flex items-center gap-1.5 text-gray-400">
              <input
                type="checkbox"
                checked={mostrarEst}
                onChange={(e) => setMostrarEst(e.target.checked)}
                className="rounded"
              />
              Est.
            </label>
            <label className="inline-flex items-center gap-1.5 text-gray-400">
              <input
                type="checkbox"
                checked={mostrarLotes}
                onChange={(e) => setMostrarLotes(e.target.checked)}
                className="rounded"
              />
              Lotes
            </label>
            <label className="inline-flex items-center gap-1.5 text-gray-400">
              <input
                type="checkbox"
                checked={mostrarCanas}
                onChange={(e) => setMostrarCanas(e.target.checked)}
                className="rounded"
              />
              Cañaverales
            </label>
          </div>
        </div>
        <p className="mb-3 text-xs text-gray-500">
          Zoom con la rueda · Clic en un polígono para abrir la ficha · Cargá mapas al editar cada
          entidad desde el menú Estructura
        </p>
        {loading ? (
          <LoadingSpinner className="py-16" />
        ) : mapa && mapa.totalCapas > 0 && capasVisibles.length > 0 ? (
          <MapaPoligono
            capas={capasVisibles}
            height="480px"
            scrollWheelZoom
            mostrarLeyenda
          />
        ) : mapa && mapa.totalCapas > 0 ? (
          <div className="rounded-lg border border-dashed border-gray-850 px-4 py-12 text-center">
            <p className="text-sm text-gray-400">Ninguna capa visible. Activá al menos un tipo de polígono.</p>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-gray-850 px-4 py-12 text-center">
            <p className="text-sm text-gray-400">
              Todavía no hay polígonos. Desde el menú lateral, entrá a Lotes o Cañaverales, editá uno
              y subí un GeoJSON/KMZ.
            </p>
          </div>
        )}
      </section>

      {/* Zafras activas */}
      <section className="rounded-xl border border-gray-850 bg-surface p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-accent" />
            <h2 className="text-lg font-semibold text-white">Zafras activas</h2>
          </div>
          <Link to={rutas.zafras(prodId)} className="text-sm text-accent hover:underline">
            Ver zafras
          </Link>
        </div>
        {loading ? (
          <LoadingSpinner className="py-8" />
        ) : zafrasAbiertas.length === 0 ? (
          <p className="text-sm text-gray-400">
            No hay zafras abiertas en el período {periodoActual}. Abrí una desde un cañaveral (menú
            Estructura → Cañaverales).
          </p>
        ) : (
          <div className="space-y-2">
            {zafrasAbiertas.slice(0, 6).map((zafra) => (
              <Link
                key={zafra.id}
                to={rutas.zafra(
                  prodId,
                  zafra.estId,
                  zafra.loteId,
                  zafra.cañaveralId,
                  zafra.id
                )}
                className="flex items-center justify-between rounded-lg border border-gray-850 bg-background px-4 py-3 transition-colors hover:border-accent/50"
              >
                <div>
                  <p className="font-medium text-white">{zafra.cañaveralNombre}</p>
                  <p className="text-xs text-gray-500">
                    Zafra {getZafraPeriodo(zafra)}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-gray-500" />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
