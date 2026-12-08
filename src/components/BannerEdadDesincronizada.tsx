import React, { useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { EDAD_CAÑAVERAL_LABELS } from '../lib/edadCañaveral';
import { cañaveralService } from '../services/cañaveralService';
import { mensajeError, mensajes } from '../lib/mensajes';
import { CañaveralMVP } from '../types';

interface BannerEdadDesincronizadaProps {
  uid: string;
  prodId: string;
  estId: string;
  loteId: string;
  cañaveral: Pick<CañaveralMVP, 'id' | 'edad' | 'ciclosPrevios'>;
  zafrasCerradas: number;
  onSincronizado: () => void;
}

export const BannerEdadDesincronizada: React.FC<BannerEdadDesincronizadaProps> = ({
  uid,
  prodId,
  estId,
  loteId,
  cañaveral,
  zafrasCerradas,
  onSincronizado,
}) => {
  const [sincronizando, setSincronizando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!cañaveralService.necesitaSincronizarEdad(cañaveral, zafrasCerradas)) {
    return mensaje ? (
      <div className="mb-4 rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
        {mensaje}
      </div>
    ) : null;
  }

  const ciclosPrevios = cañaveralService.resolverCiclosPrevios(cañaveral, zafrasCerradas);
  const edadEsperada = cañaveralService.edadOperativa(ciclosPrevios, zafrasCerradas);

  const handleSincronizar = async () => {
    try {
      setSincronizando(true);
      setError(null);
      const nueva = await cañaveralService.repararEdadDesdeZafras(
        uid,
        prodId,
        estId,
        loteId,
        cañaveral.id,
        zafrasCerradas
      );
      setMensaje(mensajes.negocio.edadSincronizada(EDAD_CAÑAVERAL_LABELS[nueva]));
      onSincronizado();
    } catch (err) {
      setError(mensajeError(err, mensajes.negocio.edadNoReparable));
    } finally {
      setSincronizando(false);
    }
  };

  return (
    <div className="mb-4 rounded-xl border border-accent/40 bg-accent/10 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
          <div>
            <p className="text-sm font-medium text-white">Edad desincronizada</p>
            <p className="mt-1 text-sm text-gray-400">
              Figura <strong className="text-white">{EDAD_CAÑAVERAL_LABELS[cañaveral.edad]}</strong>
              , pero según plantación y zafras en Cana-Data debería ser{' '}
              <strong className="text-white">{EDAD_CAÑAVERAL_LABELS[edadEsperada]}</strong>
              {' '}({ciclosPrevios} ciclo{ciclosPrevios === 1 ? '' : 's'} previo
              {ciclosPrevios === 1 ? '' : 's'} + {zafrasCerradas} cerrada
              {zafrasCerradas === 1 ? '' : 's'} en la app).
            </p>
            {error && <p className="mt-2 text-sm text-danger">{error}</p>}
          </div>
        </div>
        <button
          type="button"
          onClick={handleSincronizar}
          disabled={sincronizando}
          className="btn-secondary flex items-center gap-2 text-sm disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${sincronizando ? 'animate-spin' : ''}`} />
          {sincronizando ? 'Sincronizando...' : 'Sincronizar edad'}
        </button>
      </div>
    </div>
  );
};
