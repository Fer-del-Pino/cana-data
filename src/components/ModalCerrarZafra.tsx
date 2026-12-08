import React, { useState } from 'react';
import { X } from 'lucide-react';
import { RendimientoZafra } from '../services/zafraService';
import { mensajes } from '../lib/mensajes';

interface ModalCerrarZafraProps {
  open: boolean;
  titulo?: string;
  descripcion?: string;
  periodo?: string;
  cañaveralNombre?: string;
  cerrando?: boolean;
  /** Si false, no se pide precio bolsa (modo campo). Default true. */
  economiaHabilitada?: boolean;
  onConfirm: (rendimiento: RendimientoZafra) => void;
  onCancel: () => void;
}

export const ModalCerrarZafra: React.FC<ModalCerrarZafraProps> = ({
  open,
  titulo = 'Cerrar zafra',
  descripcion,
  periodo,
  cañaveralNombre,
  cerrando = false,
  economiaHabilitada = true,
  onConfirm,
  onCancel,
}) => {
  const [tch, setTch] = useState('');
  const [toneladas, setToneladas] = useState('');
  const [bolsas, setBolsas] = useState('');
  const [precioBolsa, setPrecioBolsa] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const tchN = parseFloat(tch);
    const tonN = parseFloat(toneladas);
    const bolsasN = parseFloat(bolsas);
    const precioN = economiaHabilitada ? parseFloat(precioBolsa) : 0;

    if ([tchN, tonN, bolsasN].some((v) => isNaN(v) || v < 0)) {
      setError(
        economiaHabilitada
          ? mensajes.validacion.rendimientoInvalido
          : 'Completá TCH, toneladas y bolsas con valores válidos (≥ 0).'
      );
      return;
    }
    if (economiaHabilitada && (isNaN(precioN) || precioN < 0)) {
      setError(mensajes.validacion.rendimientoInvalido);
      return;
    }

    setError(null);
    onConfirm({
      tch: tchN,
      toneladas: tonN,
      bolsas: bolsasN,
      precioBolsa: precioN,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-xl border border-gray-850 bg-surface p-6 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white">{titulo}</h3>
            {(periodo || cañaveralNombre) && (
              <p className="mt-1 text-sm text-gray-400">
                {[cañaveralNombre, periodo ? `Zafra ${periodo}` : ''].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-850 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {descripcion && <p className="mb-4 text-sm text-gray-400">{descripcion}</p>}
        {!economiaHabilitada && (
          <p className="mb-4 rounded-lg border border-gray-850 bg-background px-3 py-2 text-sm text-gray-400">
            Modo campo: se registra el rendimiento agronómico. No se pide precio ni se calcula
            margen.
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="modal-tch" className="label">
              TCH (t/ha)
            </label>
            <input
              id="modal-tch"
              type="number"
              step="0.1"
              min="0"
              value={tch}
              onChange={(e) => setTch(e.target.value)}
              className="input-field font-mono"
              required
            />
          </div>
          <div>
            <label htmlFor="modal-toneladas" className="label">
              Toneladas totales
            </label>
            <input
              id="modal-toneladas"
              type="number"
              step="0.01"
              min="0"
              value={toneladas}
              onChange={(e) => setToneladas(e.target.value)}
              className="input-field font-mono"
              required
            />
          </div>
          <div>
            <label htmlFor="modal-bolsas" className="label">
              Bolsas
            </label>
            <input
              id="modal-bolsas"
              type="number"
              step="0.01"
              min="0"
              value={bolsas}
              onChange={(e) => setBolsas(e.target.value)}
              className="input-field font-mono"
              required
            />
          </div>
          {economiaHabilitada && (
            <div>
              <label htmlFor="modal-precio" className="label">
                Precio bolsa (ARS s/IVA)
              </label>
              <input
                id="modal-precio"
                type="number"
                step="0.01"
                min="0"
                value={precioBolsa}
                onChange={(e) => setPrecioBolsa(e.target.value)}
                className="input-field font-mono"
                required
              />
              <p className="mt-1 text-xs text-gray-500">
                Usado por CanaROI para ingresos y margen al cierre.
              </p>
            </div>
          )}

          {error && <p className="text-sm text-danger">{error}</p>}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onCancel} className="btn-secondary flex-1">
              Cancelar
            </button>
            <button type="submit" disabled={cerrando} className="btn-primary flex-1 disabled:opacity-50">
              {cerrando ? 'Cerrando...' : 'Confirmar cierre'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
