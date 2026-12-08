import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Trash2, RotateCcw, Layers, MapPin, Sprout } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { ItemPapelera, papeleraService } from '../../services/papeleraService';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { EstructuraPageHeader } from '../../components/EstructuraPageHeader';

const TIPO_LABEL: Record<ItemPapelera['tipo'], string> = {
  ESTABLECIMIENTO: 'Establecimiento',
  LOTE: 'Lote',
  CAÑAVERAL: 'Cañaveral',
};

const TipoIcon: React.FC<{ tipo: ItemPapelera['tipo'] }> = ({ tipo }) => {
  if (tipo === 'ESTABLECIMIENTO') return <Layers className="h-5 w-5 text-accent" />;
  if (tipo === 'LOTE') return <MapPin className="h-5 w-5 text-accent" />;
  return <Sprout className="h-5 w-5 text-accent" />;
};

export const Papelera: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const [items, setItems] = useState<ItemPapelera[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [restaurando, setRestaurando] = useState<string | null>(null);

  const load = async () => {
    if (!user || !prodId) return;
    try {
      setLoading(true);
      setError(null);
      setItems(await papeleraService.listar(user.uid, prodId));
    } catch (err) {
      setError(mensajeError(err, mensajes.generico.errorCargar));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [user, prodId]);

  const handleRestaurar = async (item: ItemPapelera) => {
    if (!user || !prodId) return;
    if (
      !confirm(
        `¿Restaurar ${TIPO_LABEL[item.tipo].toLowerCase()} "${item.nombre}"? Volverá a estar disponible en la estructura.`
      )
    ) {
      return;
    }
    try {
      setRestaurando(item.id);
      setError(null);
      await papeleraService.restaurar(user.uid, prodId, item, {
        nombre: user.nombre,
        email: user.email,
      });
      await load();
    } catch (err) {
      setError(mensajeError(err, 'No se pudo restaurar el elemento.'));
    } finally {
      setRestaurando(null);
    }
  };

  if (loadingProductor) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  return (
    <div className="animate-fade-in">
      <EstructuraPageHeader
        titulo="Papelera"
        icono={Trash2}
        subtitulo={`${productor?.nombre ?? 'Empresa'} · Elementos eliminados (recuperables)`}
        volverTo={rutas.productorEstructura(prodId)}
        volverLabel="Volver a la empresa"
      />

      <p className="mb-6 max-w-2xl text-sm text-gray-400">
        Lo que eliminás de la estructura no se borra de verdad: queda acá para recuperarlo. Al
        restaurar un establecimiento o lote también se recuperan sus hijos que estaban en papelera.
      </p>

      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      {loading ? (
        <LoadingSpinner className="py-20" />
      ) : items.length === 0 ? (
        <div className="py-20 text-center">
          <Trash2 className="mx-auto mb-4 h-16 w-16 text-gray-600" />
          <p className="text-gray-400">La papelera está vacía.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={`${item.tipo}-${item.estId}-${item.loteId ?? ''}-${item.id}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-850 bg-surface p-5"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/20">
                  <TipoIcon tipo={item.tipo} />
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                    {TIPO_LABEL[item.tipo]}
                  </p>
                  <p className="font-semibold text-white">{item.nombre}</p>
                  <p className="text-sm text-gray-400">
                    {item.tipo !== 'ESTABLECIMIENTO' && (
                      <span>
                        {item.estNombre}
                        {item.loteNombre ? ` · ${item.loteNombre}` : ''}
                        {' · '}
                      </span>
                    )}
                    {item.detalle}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {item.eliminadoAt
                      ? item.eliminadoAt.toDate().toLocaleString('es-AR')
                      : '—'}
                    {item.eliminadoPorNombre ? ` · ${item.eliminadoPorNombre}` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleRestaurar(item)}
                disabled={restaurando === item.id}
                className="btn-secondary inline-flex items-center gap-2 text-sm disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" />
                {restaurando === item.id ? 'Restaurando...' : 'Restaurar'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
