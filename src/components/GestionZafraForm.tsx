import React, { useEffect, useState } from 'react';
import { Calendar, Hand, Wheat } from 'lucide-react';
import { getGestionZafra, previewFechaApertura } from '../lib/gestionZafra';
import { mensajes } from '../lib/mensajes';
import { GestionZafraConfig, ModoGestionZafra, ProductorNegocio } from '../types';

interface GestionZafraFormProps {
  productor: ProductorNegocio | null;
  onSave: (config: GestionZafraConfig) => Promise<void>;
  compact?: boolean;
}

const MESES = [
  { value: 1, label: 'Enero' },
  { value: 2, label: 'Febrero' },
  { value: 3, label: 'Marzo' },
  { value: 4, label: 'Abril' },
  { value: 5, label: 'Mayo' },
  { value: 6, label: 'Junio' },
  { value: 7, label: 'Julio' },
  { value: 8, label: 'Agosto' },
  { value: 9, label: 'Septiembre' },
  { value: 10, label: 'Octubre' },
  { value: 11, label: 'Noviembre' },
  { value: 12, label: 'Diciembre' },
];

const OPCIONES: {
  modo: ModoGestionZafra;
  titulo: string;
  desc: string;
  icon: React.ElementType;
}[] = [
  {
    modo: 'MANUAL',
    titulo: mensajes.gestionZafra.manualTitulo,
    desc: mensajes.gestionZafra.manualDesc,
    icon: Hand,
  },
  {
    modo: 'POR_COSECHA',
    titulo: mensajes.gestionZafra.cosechaTitulo,
    desc: mensajes.gestionZafra.cosechaDesc,
    icon: Wheat,
  },
  {
    modo: 'POR_FECHA_FIJA',
    titulo: mensajes.gestionZafra.fechaTitulo,
    desc: mensajes.gestionZafra.fechaDesc,
    icon: Calendar,
  },
];

export const GestionZafraForm: React.FC<GestionZafraFormProps> = ({
  productor,
  onSave,
  compact = false,
}) => {
  const inicial = getGestionZafra(productor);
  const [modo, setModo] = useState<ModoGestionZafra>(inicial.modo);
  const [mesApertura, setMesApertura] = useState(inicial.mesApertura ?? 9);
  const [diaApertura, setDiaApertura] = useState(inicial.diaApertura ?? 1);
  const [abrirSiguiente, setAbrirSiguiente] = useState(inicial.abrirSiguienteAutomatico !== false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const cfg = getGestionZafra(productor);
    setModo(cfg.modo);
    setMesApertura(cfg.mesApertura ?? 9);
    setDiaApertura(cfg.diaApertura ?? 1);
    setAbrirSiguiente(cfg.abrirSiguienteAutomatico !== false);
  }, [productor]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const config: GestionZafraConfig = {
      modo,
      abrirSiguienteAutomatico: abrirSiguiente,
    };
    if (modo === 'POR_FECHA_FIJA') {
      config.mesApertura = mesApertura;
      config.diaApertura = Math.min(31, Math.max(1, diaApertura));
    }
    if (productor?.gestionZafra?.ultimaAperturaAutomatica) {
      config.ultimaAperturaAutomatica = productor.gestionZafra.ultimaAperturaAutomatica;
    }

    try {
      setSaving(true);
      setError(null);
      setOk(false);
      await onSave(config);
      setOk(true);
    } catch {
      setError(mensajes.gestionZafra.errorGuardar);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className={`grid gap-4 ${compact ? 'grid-cols-1' : 'md:grid-cols-3'}`}>
        {OPCIONES.map(({ modo: m, titulo, desc, icon: Icon }) => (
          <button
            key={m}
            type="button"
            onClick={() => setModo(m)}
            className={`rounded-xl border p-5 text-left transition-colors ${
              modo === m
                ? 'border-accent bg-accent/10'
                : 'border-gray-850 bg-surface hover:border-gray-700'
            }`}
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/20">
              <Icon className="h-5 w-5 text-accent" />
            </div>
            <p className="font-semibold text-white">{titulo}</p>
            <p className="mt-2 text-sm text-gray-400">{desc}</p>
          </button>
        ))}
      </div>

      {modo === 'POR_FECHA_FIJA' && (
        <div className="rounded-xl border border-gray-850 bg-surface p-5">
          <p className="mb-4 text-sm text-gray-400">
            {mensajes.gestionZafra.previewFecha(previewFechaApertura(mesApertura, diaApertura))}
          </p>
          <div className="grid grid-cols-2 gap-4 max-w-md">
            <div>
              <label htmlFor="mes-apertura" className="label">
                Mes
              </label>
              <select
                id="mes-apertura"
                value={mesApertura}
                onChange={(e) => setMesApertura(Number(e.target.value))}
                className="input-field"
              >
                {MESES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="dia-apertura" className="label">
                Día
              </label>
              <input
                id="dia-apertura"
                type="number"
                min={1}
                max={31}
                value={diaApertura}
                onChange={(e) => setDiaApertura(Number(e.target.value))}
                className="input-field font-mono"
              />
            </div>
          </div>
        </div>
      )}

      {modo === 'POR_COSECHA' && (
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-850 bg-surface p-4">
          <input
            type="checkbox"
            checked={abrirSiguiente}
            onChange={(e) => setAbrirSiguiente(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-gray-600 text-accent"
          />
          <span className="text-sm text-gray-300">{mensajes.gestionZafra.abrirSiguiente}</span>
        </label>
      )}

      {error && <p className="text-sm text-danger">{error}</p>}
      {ok && <p className="text-sm text-success">{mensajes.gestionZafra.guardado}</p>}

      <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">
        {saving ? 'Guardando...' : 'Guardar configuración'}
      </button>
    </form>
  );
};