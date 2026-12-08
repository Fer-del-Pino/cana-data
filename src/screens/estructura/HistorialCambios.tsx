import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { History, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { auditoriaService } from '../../services/auditoriaService';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { AccionAuditoria, EntradaAuditoria, TipoEntidadEstructura } from '../../types';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { EstructuraPageHeader } from '../../components/EstructuraPageHeader';

const ACCION_LABEL: Record<AccionAuditoria, string> = {
  CREACION: 'Creación',
  EDICION: 'Edición',
  ELIMINACION: 'Eliminación',
  RESTAURACION: 'Restauración',
};

const TIPO_LABEL: Record<TipoEntidadEstructura, string> = {
  ESTABLECIMIENTO: 'Establecimiento',
  LOTE: 'Lote',
  CAÑAVERAL: 'Cañaveral',
};

export const HistorialCambios: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const [logs, setLogs] = useState<EntradaAuditoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId) return;
      try {
        setLoading(true);
        setLogs(await auditoriaService.listar(user.uid, prodId));
      } catch (err) {
        setError(mensajeError(err, mensajes.generico.errorCargar));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, prodId]);

  if (loadingProductor) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  return (
    <div className="animate-fade-in">
      <EstructuraPageHeader
        titulo="Historial de cambios"
        icono={History}
        subtitulo={`${productor?.nombre ?? 'Empresa'} · Quién creó, editó o eliminó estructura`}
        volverTo={rutas.productorEstructura(prodId)}
        volverLabel="Volver a la empresa"
      />

      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      {loading ? (
        <LoadingSpinner className="py-20" />
      ) : logs.length === 0 ? (
        <div className="py-20 text-center">
          <History className="mx-auto mb-4 h-16 w-16 text-gray-600" />
          <p className="text-gray-400">
            Todavía no hay registros. Las altas, ediciones y bajas de estructura quedarán acá.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {logs.map((log) => (
            <div
              key={log.id}
              className="rounded-xl border border-gray-850 bg-surface p-4 border-l-2 border-l-accent/50"
            >
              <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                <span>{log.fecha.toDate().toLocaleString('es-AR')}</span>
                <span className="rounded bg-gray-850 px-2 py-0.5 text-gray-400">
                  {ACCION_LABEL[log.accion]}
                </span>
                <span className="rounded bg-gray-850 px-2 py-0.5 text-gray-400">
                  {TIPO_LABEL[log.tipo]}
                </span>
                <span className="inline-flex items-center gap-1 text-gray-400">
                  <User className="h-3 w-3" />
                  {log.usuarioNombre}
                </span>
              </div>
              <p className="font-medium text-white">{log.entidadNombre}</p>
              <p className="mt-1 text-sm text-gray-400">{log.detalle}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
