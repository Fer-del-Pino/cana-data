import React from 'react';
import { AlertCircle, CheckCircle, XCircle } from 'lucide-react';
import { FilaDescartadaImportacion } from '../lib/importarCañaverales';

interface ResumenImportacionPanelProps {
  titulo: string;
  totalLeidas: number;
  aceptadas: number;
  descartadas: FilaDescartadaImportacion[];
  importados?: string[];
  exito?: boolean;
}

const filaLabel = (d: FilaDescartadaImportacion): string => {
  const partes = [d.nombre, d.lote, d.establecimiento].filter(Boolean);
  return partes.length > 0 ? partes.join(' · ') : `Fila ${d.fila}`;
};

export const ResumenImportacionPanel: React.FC<ResumenImportacionPanelProps> = ({
  titulo,
  totalLeidas,
  aceptadas,
  descartadas,
  importados,
  exito,
}) => {
  const rechazadas = descartadas.length;

  return (
    <div className="space-y-4 rounded-xl border border-gray-850 bg-surface p-6">
      <div className="flex items-center gap-2">
        {exito ? (
          <CheckCircle className="h-5 w-5 text-success" />
        ) : (
          <AlertCircle className="h-5 w-5 text-accent" />
        )}
        <h2 className="text-lg font-semibold text-white">{titulo}</h2>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-lg border border-gray-850 bg-background px-3 py-3">
          <p className="text-2xl font-semibold text-white">{totalLeidas}</p>
          <p className="text-xs text-gray-500">Filas leídas</p>
        </div>
        <div className="rounded-lg border border-success/30 bg-success/5 px-3 py-3">
          <p className="text-2xl font-semibold text-success">{aceptadas}</p>
          <p className="text-xs text-gray-500">Aceptadas</p>
        </div>
        <div className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-3">
          <p className="text-2xl font-semibold text-danger">{rechazadas}</p>
          <p className="text-xs text-gray-500">Descartadas</p>
        </div>
      </div>

      {importados && importados.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-medium text-gray-300">Importados correctamente</p>
          <ul className="space-y-1 text-sm text-gray-400">
            {importados.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {descartadas.length > 0 && (
        <div className="rounded-lg border border-danger/30 bg-danger/5 p-4">
          <p className="mb-2 flex items-center gap-2 text-sm font-medium text-danger">
            <XCircle className="h-4 w-4" />
            Filas descartadas
          </p>
          <ul className="space-y-2 text-sm text-gray-400">
            {descartadas.map((d) => (
              <li key={`${d.fila}-${d.motivo}`}>
                <span className="font-mono text-gray-500">Fila {d.fila}</span>
                {' — '}
                <span className="text-gray-300">{filaLabel(d)}</span>
                <span className="block text-xs text-danger/90">{d.motivo}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};