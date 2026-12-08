import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { ResumenSuperficieLote } from '../lib/superficieLote';

interface ResumenSuperficiePlantadaProps {
  resumen: ResumenSuperficieLote;
  titulo?: string;
  leyenda?: string;
  compact?: boolean;
  mostrarLeyenda?: boolean;
}

export const ResumenSuperficiePlantada: React.FC<ResumenSuperficiePlantadaProps> = ({
  resumen,
  titulo = 'Superficie del lote',
  leyenda,
  compact = false,
  mostrarLeyenda = true,
}) => {
  const { loteTotalHa, plantadoHa, libreHa, porcentajePlantado, excede } = resumen;
  const pctPlantado = Math.min(100, porcentajePlantado);
  const pctLibre = Math.max(0, 100 - pctPlantado);

  return (
    <div className={`rounded-xl border border-gray-850 bg-surface ${compact ? 'p-4' : 'p-5'}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className={`font-semibold text-white ${compact ? 'text-sm' : 'text-base'}`}>
          {titulo}
        </h3>
        {excede && (
          <span className="inline-flex items-center gap-1 rounded-full bg-danger/10 px-2.5 py-1 text-xs font-medium text-danger">
            <AlertTriangle className="h-3.5 w-3.5" />
            Supera el límite legal
          </span>
        )}
      </div>

      <div className="mb-3 flex h-3 overflow-hidden rounded-full bg-gray-850">
        <div
          className={`transition-all ${excede ? 'bg-danger' : 'bg-success'}`}
          style={{ width: `${pctPlantado}%` }}
          title={`Plantado: ${plantadoHa.toFixed(2)} ha`}
        />
        {!excede && pctLibre > 0 && (
          <div
            className="bg-gray-700"
            style={{ width: `${pctLibre}%` }}
            title={`Sin plantar (caminos, etc.): ${libreHa.toFixed(2)} ha`}
          />
        )}
      </div>

      <div className={`grid gap-3 ${compact ? 'grid-cols-3 text-center' : 'grid-cols-1 sm:grid-cols-3'}`}>
        <div>
          <p className="text-xs text-gray-400">Lote (total legal)</p>
          <p className="font-mono font-semibold text-white">{loteTotalHa.toFixed(2)} ha</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">Cañaverales (plantado)</p>
          <p className={`font-mono font-semibold ${excede ? 'text-danger' : 'text-success'}`}>
            {plantadoHa.toFixed(2)} ha
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-400">Sin plantar</p>
          <p className="font-mono font-semibold text-gray-300">
            {excede ? '—' : `${libreHa.toFixed(2)} ha`}
          </p>
        </div>
      </div>

      {mostrarLeyenda && !compact && (
        <p className="mt-3 text-xs text-gray-500">
          {leyenda ??
            'El lote define la superficie total hasta el límite legal. Los cañaverales reflejan lo plantado y utilizado. La diferencia suele ser caminos, monte o áreas no sembradas.'}
        </p>
      )}
    </div>
  );
};