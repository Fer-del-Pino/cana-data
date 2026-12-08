import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { MapPin, ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { estructuraService, LoteConEstablecimiento } from '../../services/estructuraService';
import { papeleraService } from '../../services/papeleraService';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { ErrorAviso } from '../../components/ErrorAviso';
import { EstructuraPageHeader } from '../../components/EstructuraPageHeader';

export const LotesLista: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const [lotes, setLotes] = useState<LoteConEstablecimiento[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [eliminando, setEliminando] = useState<string | null>(null);

  const load = async () => {
    if (!user || !prodId) return;
    try {
      setLoading(true);
      setError(null);
      setLotes(await estructuraService.getLotesConEstablecimiento(user.uid, prodId));
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCargarLote));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [user, prodId]);

  const handleEliminar = async (lote: LoteConEstablecimiento) => {
    if (!user || !prodId) return;
    if (
      !confirm(
        `¿Enviar el lote "${lote.nombre}" a la papelera?\n\nTambién se enviarán sus cañaverales. Podés restaurarlo desde Papelera.`
      )
    ) {
      return;
    }
    try {
      setEliminando(lote.id);
      setError(null);
      await papeleraService.eliminarLote(user.uid, prodId, lote.establecimientoId, lote.id, {
        nombre: user.nombre,
        email: user.email,
      });
      await load();
    } catch (err) {
      setError(mensajeError(err, 'No se pudo eliminar el lote.'));
    } finally {
      setEliminando(null);
    }
  };

  if (loadingProductor) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  return (
    <div className="animate-fade-in">
      <EstructuraPageHeader
        titulo="Lotes"
        icono={MapPin}
        subtitulo={`${productor?.nombre ?? 'Empresa'} · Estructura`}
        volverTo={rutas.productorEstructura(prodId)}
        volverLabel="Volver a la empresa"
        crearTo={rutas.loteNuevo(prodId)}
        crearLabel="Crear lote"
      />

      {error && (
        <div className="mb-4">
          <ErrorAviso mensaje={error} onRetry={load} />
        </div>
      )}

      {loading ? (
        <LoadingSpinner className="py-20" />
      ) : lotes.length === 0 ? (
        <div className="py-20 text-center">
          <MapPin className="mx-auto mb-4 h-16 w-16 text-gray-600" />
          <p className="mb-4 text-gray-400">No hay lotes registrados.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to={rutas.loteNuevo(prodId)} className="btn-primary">
              Crear lote
            </Link>
            <Link to={rutas.importarEstructura(prodId)} className="btn-secondary">
              Importar desde Excel
            </Link>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-850">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-850 bg-surface text-gray-400">
              <tr>
                <th className="px-5 py-3 font-medium">Lote</th>
                <th className="px-5 py-3 font-medium">Establecimiento</th>
                <th className="px-5 py-3 font-medium">Legal</th>
                <th className="px-5 py-3 font-medium">Plantado</th>
                <th className="px-5 py-3 font-medium">Libre</th>
                <th className="px-5 py-3 font-medium">Estado</th>
                <th className="px-5 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {lotes.map((lote) => (
                <tr key={lote.id} className="border-b border-gray-850/60 bg-background/50">
                  <td className="px-5 py-4 font-medium text-white">{lote.nombre}</td>
                  <td className="px-5 py-4 text-gray-300">{lote.estNombre}</td>
                  <td className="px-5 py-4 font-mono text-gray-300">
                    {lote.superficieTotalHa.toFixed(2)} ha
                  </td>
                  <td className="px-5 py-4 font-mono text-success">
                    {lote.plantadoHa.toFixed(2)} ha
                    <span className="ml-1 text-xs text-gray-500">({lote.cantidadCañaverales})</span>
                  </td>
                  <td className="px-5 py-4 font-mono text-gray-400">
                    {lote.libreHa.toFixed(2)} ha
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        lote.disponible ? 'bg-success/10 text-success' : 'bg-primary/10 text-primary'
                      }`}
                    >
                      {lote.disponible ? 'Disponible' : 'Ocupado'}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <Link
                        to={rutas.loteEditar(prodId, lote.establecimientoId, lote.id)}
                        className="inline-flex items-center gap-1 text-sm text-gray-300 hover:text-white"
                        title="Editar"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleEliminar(lote)}
                        disabled={eliminando === lote.id}
                        className="text-danger hover:opacity-80 disabled:opacity-50"
                        title="Eliminar"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <Link
                        to={rutas.lote(prodId, lote.establecimientoId, lote.id)}
                        className="inline-flex items-center gap-1 text-accent hover:underline"
                      >
                        Ver
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
