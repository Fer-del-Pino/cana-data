import React from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import { LotePlantillaCañaveral } from '../lib/importarCañaverales';

interface PanelEstadoLotesImportacionProps {
  lotes: LotePlantillaCañaveral[];
}

export const PanelEstadoLotesImportacion: React.FC<PanelEstadoLotesImportacionProps> = ({
  lotes,
}) => {
  if (lotes.length === 0) return null;

  const conOcupacion = lotes.filter((l) => l.cantidadCañaverales > 0);
  const sinEspacio = lotes.filter((l) => l.superficieLibreHa <= 0.001);

  return (
    <div className="rounded-xl border border-gray-850 bg-surface p-6">
      <div className="mb-4 flex items-start gap-3">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
        <div>
          <h2 className="text-lg font-semibold text-white">Estado actual de tus lotes</h2>
          <p className="mt-1 text-sm text-gray-400">
            Antes de importar, revisá cuántas hectáreas ya están ocupadas. Podés cargar varios
            cañaverales en el mismo lote si hay espacio libre.
          </p>
        </div>
      </div>

      {conOcupacion.length > 0 && (
        <div className="mb-4 rounded-lg border border-accent/30 bg-accent/5 px-4 py-3 text-sm text-gray-300">
          <strong className="text-accent">{conOcupacion.length} lote(s)</strong> ya tienen
          cañaverales cargados. Si volvés a cargar la misma superficie, el error será por espacio
          ocupado (no por el límite legal total del lote vacío).
        </div>
      )}

      {sinEspacio.length > 0 && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-gray-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
          <span>
            {sinEspacio.length} lote(s) sin espacio libre: no podrás agregar más cañaverales ahí.
          </span>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-gray-850">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-850/50 text-gray-400">
            <tr>
              <th className="px-4 py-2">Establecimiento</th>
              <th className="px-4 py-2">Lote</th>
              <th className="px-4 py-2">Legal</th>
              <th className="px-4 py-2">Ocupado</th>
              <th className="px-4 py-2">Libre</th>
              <th className="px-4 py-2">Cañaverales</th>
            </tr>
          </thead>
          <tbody>
            {lotes.map((l) => (
              <tr
                key={`${l.establecimiento}-${l.lote}`}
                className="border-t border-gray-850"
              >
                <td className="px-4 py-2 text-gray-400">{l.establecimiento}</td>
                <td className="px-4 py-2 text-white">{l.lote}</td>
                <td className="px-4 py-2 font-mono text-gray-300">{l.superficieLegalHa} ha</td>
                <td className="px-4 py-2 font-mono text-gray-300">{l.superficieOcupadaHa} ha</td>
                <td
                  className={`px-4 py-2 font-mono ${
                    l.superficieLibreHa <= 0.001 ? 'text-danger' : 'text-success'
                  }`}
                >
                  {l.superficieLibreHa} ha
                </td>
                <td className="px-4 py-2 text-gray-400">
                  {l.cantidadCañaverales > 0 ? (
                    <span title={l.detalleCañaverales}>
                      {l.cantidadCañaverales} cargado{l.cantidadCañaverales === 1 ? '' : 's'}
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};