import { useParams } from 'react-router-dom';

/**
 * Params de rutas de estructura/zafra.
 * React Router NO matchea paths si el nombre del param tiene "ñ"
 * (ej. :cañaveralId → 404). Usamos :canaveralId en App.tsx y acá
 * unificamos el nombre para el resto del código.
 */
export function useEstructuraParams() {
  const p = useParams<{
    prodId?: string;
    estId?: string;
    loteId?: string;
    canaveralId?: string;
    cañaveralId?: string;
    zafraId?: string;
    tareaId?: string;
  }>();

  return {
    prodId: p.prodId,
    estId: p.estId,
    loteId: p.loteId,
    cañaveralId: p.canaveralId ?? p.cañaveralId,
    zafraId: p.zafraId,
    tareaId: p.tareaId,
  };
}
