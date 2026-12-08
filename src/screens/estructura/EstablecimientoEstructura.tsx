import React, { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { establecimientoService } from '../../services/establecimientoService';
import { loteService } from '../../services/loteService';
import { cañaveralService } from '../../services/cañaveralService';
import { calcularResumenSuperficie } from '../../lib/superficieLote';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { Establecimiento, Lote, CañaveralMVP } from '../../types';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { EstructuraPageHeader } from '../../components/EstructuraPageHeader';
import { VistaSuperposicionLote } from '../../components/VistaSuperposicionLote';
import { ResumenSuperficiePlantada } from '../../components/ResumenSuperficiePlantada';
import { MapaPoligono, CapaMapa } from '../../components/MapaPoligono';

interface LoteConCañaverales {
  lote: Lote;
  cañaverales: CañaveralMVP[];
}

export const EstablecimientoEstructura: React.FC = () => {
  const { estId } = useParams<{ estId: string }>();
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const [establecimiento, setEstablecimiento] = useState<Establecimiento | null>(null);
  const [lotesData, setLotesData] = useState<LoteConCañaverales[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId || !estId) return;
      try {
        setLoading(true);
        const [est, lotes] = await Promise.all([
          establecimientoService.getEstablecimiento(user.uid, prodId, estId),
          loteService.getLotesByEstablecimiento(user.uid, prodId, estId),
        ]);

        const conCañaverales = await Promise.all(
          lotes.map(async (lote) => ({
            lote,
            cañaverales: await cañaveralService.getCañaverales(user.uid, prodId, estId, lote.id),
          }))
        );

        setEstablecimiento(est);
        setLotesData(conCañaverales);
      } catch (err) {
        setError(mensajeError(err, mensajes.pantallas.errorCargarEstablecimientos));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, prodId, estId]);

  if (loadingProductor) return <LoadingSpinner className="py-20" />;
  if (!prodId || !estId) return <Navigate to={rutas.productores()} replace />;

  const resumenEst = lotesData.reduce(
    (acc, { lote, cañaverales }) => {
      const r = calcularResumenSuperficie(lote.superficieTotalHa, cañaverales);
      return {
        loteTotalHa: acc.loteTotalHa + r.loteTotalHa,
        plantadoHa: acc.plantadoHa + r.plantadoHa,
        libreHa: acc.libreHa + r.libreHa,
        porcentajePlantado: 0,
        excede: acc.excede || r.excede,
      };
    },
    { loteTotalHa: 0, plantadoHa: 0, libreHa: 0, porcentajePlantado: 0, excede: false }
  );
  resumenEst.porcentajePlantado =
    resumenEst.loteTotalHa > 0 ? (resumenEst.plantadoHa / resumenEst.loteTotalHa) * 100 : 0;

  return (
    <div className="animate-fade-in">
      <EstructuraPageHeader
        titulo={establecimiento?.nombre ?? 'Establecimiento'}
        icono={Layers}
        subtitulo={`${productor?.nombre ?? mensajes.empresa.fallbackNombre} · ${establecimiento?.zona ?? ''} · Superposición lote / cañaverales`}
        volverTo={rutas.establecimientosLista(prodId)}
        volverLabel="Volver a establecimientos"
        crearTo={rutas.loteNuevo(prodId)}
        crearLabel="Crear lote"
      />

      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      {loading ? (
        <LoadingSpinner className="py-20" />
      ) : (
        <div className="space-y-6">
          {/* 1. Tarjeta resumen */}
          <ResumenSuperficiePlantada
            resumen={resumenEst}
            titulo="Resumen del establecimiento"
            leyenda="Suma de todos los lotes. Los cañaverales suman lo plantado; la diferencia suele ser caminos o áreas sin sembrar."
          />

          {/* 2. Mapa debajo del resumen */}
          {(() => {
            const capas: CapaMapa[] = [];
            if (establecimiento?.poligono) {
              capas.push({
                id: `est-${estId}`,
                tipo: 'ESTABLECIMIENTO',
                nombre: establecimiento.nombre,
                poligono: establecimiento.poligono,
                to: rutas.establecimientoEditar(prodId, estId),
              });
            }
            lotesData.forEach(({ lote, cañaverales }) => {
              if (lote.poligono) {
                capas.push({
                  id: `lote-${lote.id}`,
                  tipo: 'LOTE',
                  nombre: lote.nombre,
                  subtitulo: `${lote.superficieTotalHa} ha`,
                  poligono: lote.poligono,
                  to: rutas.lote(prodId, estId, lote.id),
                });
              }
              cañaverales.forEach((c) => {
                if (c.poligono) {
                  capas.push({
                    id: `cana-${c.id}`,
                    tipo: 'CAÑAVERAL',
                    nombre: c.nombre,
                    subtitulo: c.variedad,
                    poligono: c.poligono,
                    to: rutas.cañaveral(prodId, estId, lote.id, c.id),
                  });
                }
              });
            });
            return (
              <section className="rounded-xl border border-gray-850 bg-surface p-6">
                <h2 className="mb-3 text-lg font-semibold text-white">
                  Mapa · lotes y cañaverales
                </h2>
                {capas.length > 0 ? (
                  <MapaPoligono capas={capas} height="420px" scrollWheelZoom mostrarLeyenda />
                ) : (
                  <p className="text-sm text-gray-400">
                    No hay polígonos cargados todavía. Editá el establecimiento, un lote o un
                    cañaveral y subí un GeoJSON/KMZ.
                  </p>
                )}
              </section>
            );
          })()}

          {/* 3. Lista de lotes */}
          {lotesData.length === 0 ? (
            <div className="py-12 text-center">
              <Layers className="mx-auto mb-4 h-12 w-12 text-gray-600" />
              <p className="text-gray-400">Este establecimiento no tiene lotes.</p>
              <Link to={rutas.loteNuevo(prodId)} className="btn-primary mt-4 inline-flex">
                Crear lote
              </Link>
            </div>
          ) : (
            lotesData.map(({ lote, cañaverales }) => (
              <section
                key={lote.id}
                className="rounded-xl border border-gray-850 bg-surface p-6"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-white">{lote.nombre}</h2>
                    <p className="text-sm text-gray-400">
                      {cañaverales.length} cañaveral(es) ·{' '}
                      <Link
                        to={rutas.lote(prodId, estId, lote.id)}
                        className="text-accent hover:underline"
                      >
                        Ver detalle del lote
                      </Link>
                    </p>
                  </div>
                </div>
                <VistaSuperposicionLote
                  loteNombre={lote.nombre}
                  superficieTotalHa={lote.superficieTotalHa}
                  poligonoLote={lote.poligono}
                  cañaverales={cañaverales}
                  latitud={lote.latitud}
                  longitud={lote.longitud}
                  height="280px"
                  compact
                />
              </section>
            ))
          )}
        </div>
      )}
    </div>
  );
};