import React, { useState } from 'react';
import { Share2, Check } from 'lucide-react';
import { googleMapsUrl } from '../lib/googleMaps';

interface BotonCompartirUbicacionProps {
  lat: number;
  lng: number;
  label?: string;
  className?: string;
  variant?: 'primary' | 'ghost';
  onClickCapture?: (e: React.MouseEvent) => void;
}

export const BotonCompartirUbicacion: React.FC<BotonCompartirUbicacionProps> = ({
  lat,
  lng,
  label,
  className = '',
  variant = 'primary',
  onClickCapture,
}) => {
  const [copiado, setCopiado] = useState(false);

  const handleShare = async (e: React.MouseEvent) => {
    onClickCapture?.(e);

    const url = googleMapsUrl(lat, lng, label);
    const titulo = label ? `Ubicación: ${label}` : 'Ubicación del lote';

    if (navigator.share) {
      try {
        await navigator.share({ title: titulo, text: titulo, url });
        return;
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2500);
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const baseClass =
    variant === 'ghost'
      ? 'inline-flex items-center gap-2 rounded-lg border border-gray-850 bg-background px-3 py-2 text-sm text-gray-300 transition-colors hover:border-accent/50 hover:text-white'
      : 'inline-flex items-center gap-2 rounded-lg bg-primary/20 px-4 py-2 text-sm font-medium text-accent transition-colors hover:bg-primary/30';

  return (
    <button
      type="button"
      onClick={handleShare}
      className={`${baseClass} ${className}`}
      title="Compartir ubicación en Google Maps"
    >
      {copiado ? (
        <>
          <Check className="h-4 w-4 text-success" />
          Enlace copiado
        </>
      ) : (
        <>
          <Share2 className="h-4 w-4" />
          Compartir en Google Maps
        </>
      )}
    </button>
  );
};