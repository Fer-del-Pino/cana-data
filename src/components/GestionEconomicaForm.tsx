import React, { useEffect, useState } from 'react';
import { getGestionEconomica, PARAMETROS_CANAROI_DEFAULT } from '../lib/gestionEconomica';
import { mensajes } from '../lib/mensajes';
import {
  GestionEconomicaConfig,
  ModoAmortizacion,
  ParametrosCanaroi,
  ProductorNegocio,
} from '../types';

interface GestionEconomicaFormProps {
  productor: ProductorNegocio | null;
  onSave: (config: GestionEconomicaConfig) => Promise<void>;
}

export const GestionEconomicaForm: React.FC<GestionEconomicaFormProps> = ({
  productor,
  onSave,
}) => {
  const inicial = getGestionEconomica(productor);
  const [habilitada, setHabilitada] = useState(inicial.habilitada);
  const [modoAmortizacion, setModoAmortizacion] = useState<ModoAmortizacion>(
    inicial.modoAmortizacion ?? 'POR_AÑOS'
  );
  const [años, setAños] = useState(String(inicial.añosAmortizacionPlantacion ?? 5));
  const [params, setParams] = useState<ParametrosCanaroi>(
    inicial.parametrosCanaroi ?? { ...PARAMETROS_CANAROI_DEFAULT }
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const cfg = getGestionEconomica(productor);
    setHabilitada(cfg.habilitada);
    setModoAmortizacion(cfg.modoAmortizacion ?? 'POR_AÑOS');
    setAños(String(cfg.añosAmortizacionPlantacion ?? 5));
    setParams(cfg.parametrosCanaroi ?? { ...PARAMETROS_CANAROI_DEFAULT });
  }, [productor]);

  const setP = <K extends keyof ParametrosCanaroi>(key: K, value: ParametrosCanaroi[K]) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const añosNum = parseInt(años, 10);
    if (modoAmortizacion === 'POR_AÑOS' && (isNaN(añosNum) || añosNum < 1 || añosNum > 20)) {
      setError('Ingresá entre 1 y 20 años.');
      return;
    }

    const config: GestionEconomicaConfig = {
      habilitada,
      configExplicita: true,
      modoAmortizacion,
      añosAmortizacionPlantacion:
        modoAmortizacion === 'POR_AÑOS' ? añosNum : (parseInt(años, 10) || 5),
      parametrosCanaroi: params,
    };

    try {
      setSaving(true);
      setError(null);
      setOk(false);
      await onSave(config);
      setOk(true);
    } catch {
      setError(mensajes.gestionEconomica.errorGuardar);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
      <div className="rounded-xl border border-gray-850 bg-surface p-6">
        <label className="flex cursor-pointer items-start gap-4">
          <input
            type="checkbox"
            checked={habilitada}
            onChange={(e) => setHabilitada(e.target.checked)}
            className="mt-1 h-5 w-5 rounded border-gray-600 bg-background text-accent focus:ring-accent"
          />
          <span>
            <span className="block text-base font-semibold text-white">
              {mensajes.gestionEconomica.toggleLabel}
            </span>
            <span className="mt-1 block text-sm text-gray-400">
              {habilitada
                ? mensajes.gestionEconomica.toggleDescOn
                : mensajes.gestionEconomica.toggleDescOff}
            </span>
          </span>
        </label>
      </div>

      {habilitada && (
        <>
          <div className="space-y-5 rounded-xl border border-gray-850 bg-surface p-6">
            <div>
              <h3 className="text-lg font-semibold text-white">
                {mensajes.gestionEconomica.amortTitulo}
              </h3>
              <p className="mt-1 text-sm text-gray-400">
                Cómo se reparte la inversión de implantación en cada campaña.
              </p>
            </div>

            <div className="space-y-3">
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-850 p-4 hover:border-accent/40">
                <input
                  type="radio"
                  name="modoAmort"
                  checked={modoAmortizacion === 'POR_AÑOS'}
                  onChange={() => setModoAmortizacion('POR_AÑOS')}
                  className="mt-1"
                />
                <span>
                  <span className="block font-medium text-white">
                    {mensajes.gestionEconomica.amortPorAños}
                  </span>
                  <span className="mt-1 block text-sm text-gray-400">
                    {mensajes.gestionEconomica.amortPorAñosDesc}
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-850 p-4 hover:border-accent/40">
                <input
                  type="radio"
                  name="modoAmort"
                  checked={modoAmortizacion === 'POR_ZAFRAS_CERRADAS'}
                  onChange={() => setModoAmortizacion('POR_ZAFRAS_CERRADAS')}
                  className="mt-1"
                />
                <span>
                  <span className="block font-medium text-white">
                    {mensajes.gestionEconomica.amortPorZafras}
                  </span>
                  <span className="mt-1 block text-sm text-gray-400">
                    {mensajes.gestionEconomica.amortPorZafrasDesc}
                  </span>
                </span>
              </label>
            </div>

            {modoAmortizacion === 'POR_AÑOS' && (
              <div>
                <label className="label" htmlFor="años-amort">
                  {mensajes.gestionEconomica.añosLabel}
                </label>
                <input
                  id="años-amort"
                  type="number"
                  min={1}
                  max={20}
                  value={años}
                  onChange={(e) => setAños(e.target.value)}
                  className="input-field font-mono max-w-[8rem]"
                />
                <p className="mt-1 text-xs text-gray-500">{mensajes.gestionEconomica.añosHint}</p>
              </div>
            )}
          </div>

          <div className="space-y-5 rounded-xl border border-gray-850 bg-surface p-6">
            <div>
              <h3 className="text-lg font-semibold text-white">
                Parámetros por defecto de CanaROI
              </h3>
              <p className="mt-1 text-sm text-gray-400">
                Se usan al abrir el simulador y al pre-rellenar. La{' '}
                <strong className="text-gray-300">distancia al ingenio por lote</strong> se carga
                en la ficha del lote (estructura); acá solo el valor por defecto si el lote no
                tiene distancia.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Tipo de cambio (ARS/USD)"
                value={params.tipoCambio}
                onChange={(v) => setP('tipoCambio', v)}
              />
              <Field
                label="Precio bolsa 50 kg (ARS)"
                value={params.precioBolsa}
                onChange={(v) => setP('precioBolsa', v)}
              />
              <Field
                label="Rto. fabril (%)"
                value={params.rtoFabrilPorcent}
                onChange={(v) => setP('rtoFabrilPorcent', v)}
              />
              <Field
                label="Trash (%)"
                value={params.trashPorcent}
                onChange={(v) => setP('trashPorcent', v)}
              />
              <Field
                label="Participación cañero (%)"
                value={params.participacionCañeroPorcent}
                onChange={(v) => setP('participacionCañeroPorcent', v)}
              />
              <Field
                label="Desc. EEAOC (%)"
                value={params.descEEAOCPorcent}
                onChange={(v) => setP('descEEAOCPorcent', v)}
              />
              <Field
                label="Desc. IPAAT (%)"
                value={params.descIPAATPorcent}
                onChange={(v) => setP('descIPAATPorcent', v)}
              />
              <Field
                label="Arriendo (bolsas/ha)"
                value={params.arriendoBolsas}
                onChange={(v) => setP('arriendoBolsas', v)}
              />
              <Field
                label="Cosecha (USD/t)"
                value={params.costoCosecha}
                onChange={(v) => setP('costoCosecha', v)}
              />
              <Field
                label="Arranque (USD/t)"
                value={params.costoArranque}
                onChange={(v) => setP('costoArranque', v)}
              />
              <Field
                label="Flete (USD/t/km)"
                value={params.costoFleteKm}
                onChange={(v) => setP('costoFleteKm', v)}
              />
              <Field
                label="Distancia ingenio default (km)"
                value={params.distanciaKmDefault}
                onChange={(v) => setP('distanciaKmDefault', v)}
                hint="Solo si el lote no tiene distancia propia."
              />
              <Field
                label="Administración (USD/ha)"
                value={params.administracion}
                onChange={(v) => setP('administracion', v)}
              />
            </div>
          </div>

          <div className="rounded-lg border border-accent/20 bg-accent/5 p-4">
            <p className="font-medium text-accent">{mensajes.gestionEconomica.canaroiTitulo}</p>
            <p className="mt-1 text-sm text-gray-400">{mensajes.gestionEconomica.canaroiDesc}</p>
          </div>
        </>
      )}

      {error && <p className="text-sm text-danger">{error}</p>}
      {ok && <p className="text-sm text-success">{mensajes.gestionEconomica.guardado}</p>}

      <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">
        {saving ? 'Guardando...' : 'Guardar'}
      </button>
    </form>
  );
};

const Field: React.FC<{
  label: string;
  value?: number;
  onChange: (v: number) => void;
  hint?: string;
}> = ({ label, value, onChange, hint }) => (
  <div>
    <label className="label">{label}</label>
    <input
      type="number"
      step="any"
      className="input-field font-mono"
      value={value ?? ''}
      onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
    />
    {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
  </div>
);
