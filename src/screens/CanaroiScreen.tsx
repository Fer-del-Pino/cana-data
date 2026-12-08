import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Calculator, Copy, Eye, RefreshCw, TrendingUp, X } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  BarChart,
  Bar,
} from 'recharts';
import { useAuth } from '../hooks/useAuth';
import { useProductor } from '../contexts/ProductorContext';
import { useEstructuraParams } from '../hooks/useEstructuraParams';
import { getGestionEconomica } from '../lib/gestionEconomica';
import { useEconomiaHabilitada } from '../hooks/useEconomia';
import {
  calcularRentabilidadCanaroi,
  edadAppACanaroi,
  labelEdadCanaroi,
} from '../lib/canaroi/calcularRentabilidad';
import { CANAROI_HELP } from '../lib/canaroi/fieldHelp';
import { validarInputsCanaroi, AvisoSimulacion } from '../lib/canaroi/validarSimulacion';
import {
  CanaroiInputs,
  CanaroiResultados,
  EdadCanaroi,
  MonedaCanaroi,
} from '../lib/canaroi/types';
import { FieldHelp } from '../components/FieldHelp';
import { cañaveralService } from '../services/cañaveralService';
import { loteService } from '../services/loteService';
import { tareaService } from '../services/tareaService';
import { zafraService, getZafraPeriodo, ZafraConContexto } from '../services/zafraService';
import { productorService } from '../services/productorService';
import { simulacionCanaroiService } from '../services/simulacionCanaroiService';
import {
  mercadoService,
  CotizacionDolar,
  PrecioBolsaMercado,
} from '../services/mercadoService';
import { rutas } from '../lib/rutas';
import { mensajeError } from '../lib/mensajes';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EdadCañaveral, SimulacionCanaroi } from '../types';

const EDADES: EdadCanaroi[] = ['planta', 'soca1', 'soca2', 'soca3', 'soca4', 'soca5plus'];

const fmtArs = (n: number) => `$${Math.round(n).toLocaleString('es-AR')}`;
const fmtUsd = (n: number) => `USD ${n.toFixed(0)}`;

type ZafraOpt = ZafraConContexto & { label: string };

const LabelWithHelp: React.FC<{
  text: string;
  help: { title: string; body: string };
}> = ({ text, help }) => (
  <label className="label inline-flex items-center">
    {text}
    <FieldHelp title={help.title}>{help.body}</FieldHelp>
  </label>
);

export const CanaroiScreen: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor, reload } = useProductor();
  const [searchParams] = useSearchParams();
  const pathParams = useEstructuraParams();
  const estIdQ = searchParams.get('est') ?? pathParams.estId ?? undefined;
  const loteIdQ = searchParams.get('lote') ?? pathParams.loteId ?? undefined;
  const cañaveralIdQ =
    searchParams.get('canaveral') ?? pathParams.cañaveralId ?? undefined;
  const zafraIdQ = searchParams.get('zafra') ?? pathParams.zafraId ?? undefined;

  const gestion = getGestionEconomica(productor);
  const economiaOn = useEconomiaHabilitada();
  const p = gestion.parametrosCanaroi ?? {};

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [prefillLabel, setPrefillLabel] = useState<string | null>(null);
  const [zafrasOpts, setZafrasOpts] = useState<ZafraOpt[]>([]);
  const [zafraKey, setZafraKey] = useState('');
  /** Superficie del cañaveral (ha) — el motor siempre calcula /ha */
  const [superficieHa, setSuperficieHa] = useState(1);
  const [ctxZafra, setCtxZafra] = useState<{
    estId?: string;
    loteId?: string;
    cañaveralId?: string;
    zafraId?: string;
    cañaveralNombre?: string;
    zafraPeriodo?: string;
    loteNombre?: string;
  }>({});
  const [erroresValidacion, setErroresValidacion] = useState<AvisoSimulacion[]>([]);
  const [avisosPendientes, setAvisosPendientes] = useState<AvisoSimulacion[] | null>(null);
  const [disclaimers, setDisclaimers] = useState<string[]>([]);
  const [simulaciones, setSimulaciones] = useState<SimulacionCanaroi[]>([]);
  const [guardandoSim, setGuardandoSim] = useState(false);
  const [msgOk, setMsgOk] = useState<string | null>(null);
  const [cotizacion, setCotizacion] = useState<CotizacionDolar | null>(null);
  const [bolsaMercado, setBolsaMercado] = useState<PrecioBolsaMercado | null>(null);
  const [cargandoMercado, setCargandoMercado] = useState(false);
  const [tcFuente, setTcFuente] = useState<'oficial' | 'blue' | 'manual'>('oficial');
  const [simDetalle, setSimDetalle] = useState<SimulacionCanaroi | null>(null);

  const [nombreManejo, setNombreManejo] = useState('Simulación');
  const [edad, setEdad] = useState<EdadCanaroi>('soca2');
  const [tipoCambio, setTipoCambio] = useState(String(p.tipoCambio ?? 1000));
  const [precioBolsa, setPrecioBolsa] = useState(String(p.precioBolsa ?? ''));
  const [tch, setTch] = useState('70');
  const [rtoFabril, setRtoFabril] = useState(String(p.rtoFabrilPorcent ?? 10));
  const [trash, setTrash] = useState(String(p.trashPorcent ?? 8));
  const [participacion, setParticipacion] = useState(
    String(p.participacionCañeroPorcent ?? 58)
  );
  const [descEEAOC, setDescEEAOC] = useState(String(p.descEEAOCPorcent ?? 0.6));
  const [descIPAAT, setDescIPAAT] = useState(String(p.descIPAATPorcent ?? 0.35));
  const [añosAmort, setAñosAmort] = useState(
    String(gestion.añosAmortizacionPlantacion ?? 5)
  );
  const [costoPlantacion, setCostoPlantacion] = useState('0');
  const [costoPlantacionMoneda, setCostoPlantacionMoneda] =
    useState<MonedaCanaroi>('usd');
  const [arriendoBolsas, setArriendoBolsas] = useState(String(p.arriendoBolsas ?? 10));
  const [costoManejoUsdHa, setCostoManejoUsdHa] = useState('0');
  const [costoCosecha, setCostoCosecha] = useState(String(p.costoCosecha ?? 0));
  const [costoArranque, setCostoArranque] = useState(String(p.costoArranque ?? 0));
  const [costoFleteKm, setCostoFleteKm] = useState(String(p.costoFleteKm ?? 0));
  const [distanciaKm, setDistanciaKm] = useState(String(p.distanciaKmDefault ?? 30));
  const [administracion, setAdministracion] = useState(String(p.administracion ?? 0));
  const [zafrasCerradas, setZafrasCerradas] = useState('1');
  const [resultados, setResultados] = useState<CanaroiResultados | null>(null);
  const [savingParams, setSavingParams] = useState(false);
  const [chartTab, setChartTab] = useState<'tch' | 'bolsa' | 'km' | 'part'>('tch');

  const applyPrefillFromZafra = useCallback(
    async (z: ZafraConContexto) => {
      if (!user || !prodId) return;
      const [cañaveral, lote, tareas, cerradas] = await Promise.all([
        cañaveralService.getCañaveral(user.uid, prodId, z.estId, z.loteId, z.cañaveralId),
        loteService.getLote(user.uid, prodId, z.estId, z.loteId),
        tareaService.getTareas(
          user.uid,
          { prodId, estId: z.estId, loteId: z.loteId, cañaveralId: z.cañaveralId },
          z.id
        ),
        zafraService.contarZafrasCerradas(
          user.uid,
          prodId,
          z.estId,
          z.loteId,
          z.cañaveralId
        ),
      ]);
      if (!cañaveral) return;

      const periodo = getZafraPeriodo(z);
      const ha = cañaveral.superficieHa > 0 ? cañaveral.superficieHa : 1;
      setSuperficieHa(ha);
      setNombreManejo(`${cañaveral.nombre} · ${periodo}`);
      setEdad(edadAppACanaroi(cañaveral.edad as EdadCañaveral));
      // Implantación siempre en USD/ha (el total del cañaveral se divide por ha)
      const plantTotal = cañaveral.costoPlantacionUsd ?? 0;
      setCostoPlantacion(String(plantTotal / ha));
      setCostoPlantacionMoneda('usd');
      setZafrasCerradas(String(Math.max(1, cerradas || 1)));

      const resumen = tareaService.calcularResumenCostos(tareas);
      const manejoUsd = (resumen.comprometido + resumen.ejecutado) / ha;
      setCostoManejoUsdHa(manejoUsd.toFixed(2));

      if (z.tch) setTch(String(z.tch));
      if (z.precioBolsa) setPrecioBolsa(String(z.precioBolsa));

      const dist =
        lote?.distanciaIngenioKm ??
        getGestionEconomica(productor).parametrosCanaroi?.distanciaKmDefault ??
        30;
      setDistanciaKm(String(dist));

      setCtxZafra({
        estId: z.estId,
        loteId: z.loteId,
        cañaveralId: z.cañaveralId,
        zafraId: z.id,
        cañaveralNombre: cañaveral.nombre,
        zafraPeriodo: periodo,
        loteNombre: lote?.nombre,
      });

      setPrefillLabel(
        `${cañaveral.nombre} · ${ha.toFixed(1)} ha · Zafra ${periodo} · ` +
          `implant. USD ${(plantTotal / ha).toFixed(0)}/ha · manejo USD ${manejoUsd.toFixed(0)}/ha` +
          (lote?.distanciaIngenioKm != null
            ? ` · ${lote.distanciaIngenioKm} km al ingenio`
            : '')
      );
      setResultados(null);
      setDisclaimers([]);
      setErroresValidacion([]);
      setAvisosPendientes(null);
    },
    [user, prodId, productor]
  );

  const cargarMercado = useCallback(async () => {
    setCargandoMercado(true);
    try {
      const [dolar, bolsa] = await Promise.all([
        mercadoService.fetchDolar(),
        mercadoService.fetchPrecioBolsa(
          getGestionEconomica(productor).parametrosCanaroi?.precioBolsa
        ),
      ]);
      if (dolar) {
        setCotizacion(dolar);
        setTipoCambio(String(Math.round(dolar.oficialVenta)));
        setTcFuente('oficial');
      }
      setBolsaMercado(bolsa);
      if (bolsa.precioArs > 0) {
        setPrecioBolsa((prev) => (prev && parseFloat(prev) > 0 ? prev : String(bolsa.precioArs)));
      }
    } finally {
      setCargandoMercado(false);
    }
  }, [productor]);

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId) return;
      try {
        setLoading(true);
        setError(null);

        void cargarMercado();

        const todas = await zafraService.getTodasLasZafras(user.uid, prodId);
        const opts: ZafraOpt[] = [];
        for (const z of todas) {
          const c = await cañaveralService.getCañaveral(
            user.uid,
            prodId,
            z.estId,
            z.loteId,
            z.cañaveralId
          );
          const periodo = getZafraPeriodo(z);
          opts.push({
            ...z,
            label: `${periodo} · ${c?.nombre ?? '—'} · ${z.estado === 'ABIERTA' ? 'Abierta' : 'Cerrada'}`,
          });
        }
        opts.sort((a, b) => getZafraPeriodo(b).localeCompare(getZafraPeriodo(a)));
        setZafrasOpts(opts);

        try {
          const sims = await simulacionCanaroiService.listar(user.uid, prodId, 30);
          setSimulaciones(sims);
        } catch {
          setSimulaciones([]);
        }

        // Prefill inicial desde URL o primera zafra abierta
        let target = opts.find(
          (z) =>
            zafraIdQ &&
            z.id === zafraIdQ &&
            z.estId === estIdQ &&
            z.loteId === loteIdQ &&
            z.cañaveralId === cañaveralIdQ
        );
        if (!target && zafraIdQ) {
          target = opts.find((z) => z.id === zafraIdQ);
        }
        if (!target) {
          target = opts.find((z) => z.estado === 'ABIERTA') ?? opts[0];
        }
        if (target) {
          setZafraKey(`${target.estId}|${target.loteId}|${target.cañaveralId}|${target.id}`);
          await applyPrefillFromZafra(target);
        } else {
          setPrefillLabel(null);
        }
      } catch (err) {
        setError(mensajeError(err, 'No se pudo cargar datos para CanaROI.'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, prodId, estIdQ, loteIdQ, cañaveralIdQ, zafraIdQ, applyPrefillFromZafra, cargarMercado]);

  const aplicarTc = (tipo: 'oficial' | 'blue') => {
    if (!cotizacion) return;
    const v = tipo === 'oficial' ? cotizacion.oficialVenta : cotizacion.blueVenta;
    setTipoCambio(String(Math.round(v)));
    setTcFuente(tipo);
  };

  const aplicarBolsaMercado = () => {
    if (!bolsaMercado) return;
    setPrecioBolsa(String(bolsaMercado.precioArs));
  };

  const cargarSimulacionEnFormulario = (s: SimulacionCanaroi, duplicar: boolean) => {
    const i = s.inputs;
    setNombreManejo(duplicar ? `${s.nombre} (copia)` : s.nombre);
    setSuperficieHa(s.superficieHa || 1);
    setTipoCambio(String(i.tipoCambio));
    setPrecioBolsa(String(i.precioBolsa));
    setTch(String(i.tch));
    setRtoFabril(String(i.rtoFabril * 100));
    setTrash(String(i.trash * 100));
    setParticipacion(String(i.participacionCañero * 100));
    setDescEEAOC(String(i.descEEAOC * 100));
    setDescIPAAT(String(i.descIPAAT * 100));
    setEdad(i.edad as EdadCanaroi);
    setAñosAmort(String(i.añosAmortizacion));
    setZafrasCerradas(String(i.zafrasCerradas ?? 1));
    setCostoPlantacion(String(i.costoPlantacion));
    setCostoPlantacionMoneda(i.costoPlantacionMoneda);
    setArriendoBolsas(String(i.arriendoBolsas));
    setCostoManejoUsdHa(String(i.costoManejoUsdHa));
    setCostoCosecha(String(i.costoCosecha));
    setCostoArranque(String(i.costoArranque));
    setCostoFleteKm(String(i.costoFleteKm));
    setDistanciaKm(String(i.distanciaKm));
    setAdministracion(String(i.administracion));
    setCtxZafra({
      estId: s.estId,
      loteId: s.loteId,
      cañaveralId: s.cañaveralId,
      zafraId: s.zafraId,
      cañaveralNombre: s.cañaveralNombre,
      zafraPeriodo: s.zafraPeriodo,
      loteNombre: s.loteNombre,
    });
    setPrefillLabel(
      duplicar
        ? `Copia de simulación del ${s.createdAt.toDate().toLocaleString('es-AR')}`
        : `Vista: ${s.nombre}`
    );
    setResultados(null);
    setDisclaimers(s.avisos ?? []);
    setSimDetalle(null);
    if (duplicar) {
      setMsgOk('Simulación cargada en el formulario. Revisá y calculá de nuevo para guardar.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleZafraSelect = async (key: string) => {
    setZafraKey(key);
    const [estId, loteId, cañaveralId, zafraId] = key.split('|');
    const z = zafrasOpts.find(
      (x) =>
        x.estId === estId &&
        x.loteId === loteId &&
        x.cañaveralId === cañaveralId &&
        x.id === zafraId
    );
    if (z) {
      try {
        setError(null);
        await applyPrefillFromZafra(z);
      } catch (err) {
        setError(mensajeError(err, 'No se pudo cargar la zafra.'));
      }
    }
  };

  const inputs: CanaroiInputs = useMemo(
    () => ({
      tipoCambio: parseFloat(tipoCambio) || 0,
      precioBolsa: parseFloat(precioBolsa) || 0,
      tch: parseFloat(tch) || 0,
      rtoFabril: (parseFloat(rtoFabril) || 0) / 100,
      trash: (parseFloat(trash) || 0) / 100,
      participacionCañero: (parseFloat(participacion) || 0) / 100,
      descEEAOC: (parseFloat(descEEAOC) || 0) / 100,
      descIPAAT: (parseFloat(descIPAAT) || 0) / 100,
      edad,
      modoAmortizacion: gestion.modoAmortizacion ?? 'POR_AÑOS',
      añosAmortizacion: parseFloat(añosAmort) || 5,
      zafrasCerradas: parseInt(zafrasCerradas, 10) || 1,
      costoPlantacion: parseFloat(costoPlantacion) || 0,
      costoPlantacionMoneda,
      arriendoBolsas: parseFloat(arriendoBolsas) || 0,
      costoManejoUsdHa: parseFloat(costoManejoUsdHa) || 0,
      costoCosecha: parseFloat(costoCosecha) || 0,
      costoCosechaMoneda: (p.costoCosechaMoneda ?? 'usd') as MonedaCanaroi,
      costoArranque: parseFloat(costoArranque) || 0,
      costoArranqueMoneda: (p.costoArranqueMoneda ?? 'usd') as MonedaCanaroi,
      costoFleteKm: parseFloat(costoFleteKm) || 0,
      costoFleteKmMoneda: (p.costoFleteKmMoneda ?? 'usd') as MonedaCanaroi,
      distanciaKm: parseFloat(distanciaKm) || 0,
      administracion: parseFloat(administracion) || 0,
      administracionMoneda: (p.administracionMoneda ?? 'usd') as MonedaCanaroi,
    }),
    [
      tipoCambio,
      precioBolsa,
      tch,
      rtoFabril,
      trash,
      participacion,
      descEEAOC,
      descIPAAT,
      edad,
      gestion.modoAmortizacion,
      añosAmort,
      zafrasCerradas,
      costoPlantacion,
      costoPlantacionMoneda,
      arriendoBolsas,
      costoManejoUsdHa,
      costoCosecha,
      costoArranque,
      costoFleteKm,
      distanciaKm,
      administracion,
      p,
    ]
  );

  const ejecutarCalculo = (forceAvisos = false) => {
    const v = validarInputsCanaroi(inputs);
    setErroresValidacion(v.errores);
    if (!v.puedeCalcular) {
      setError('Completá los campos obligatorios (cosecha, flete, distancia, precios y TCH).');
      setAvisosPendientes(null);
      return;
    }
    if (v.avisos.length > 0 && !forceAvisos) {
      setAvisosPendientes(v.avisos);
      setError(null);
      return;
    }
    setAvisosPendientes(null);
    setError(null);
    setDisclaimers(v.avisos.map((a) => a.mensaje));
    setResultados(calcularRentabilidadCanaroi(inputs));
    setMsgOk(null);
  };

  const handleCalcular = () => ejecutarCalculo(false);

  const totalesHa = useMemo(() => {
    if (!resultados || superficieHa <= 0) return null;
    return {
      ingreso: resultados.ingresoTotalPesos * superficieHa,
      egreso: resultados.egresoTotalPesos * superficieHa,
      margen: resultados.margenPesos * superficieHa,
      margenUsd: resultados.margenUsd * superficieHa,
    };
  }, [resultados, superficieHa]);

  const handleGuardarSimulacion = async () => {
    if (!user || !prodId || !resultados) return;
    try {
      setGuardandoSim(true);
      setMsgOk(null);
      const sim = await simulacionCanaroiService.create(user.uid, prodId, {
        nombre: nombreManejo || 'Simulación CanaROI',
        superficieHa,
        inputs: {
          tipoCambio: inputs.tipoCambio,
          precioBolsa: inputs.precioBolsa,
          tch: inputs.tch,
          rtoFabril: inputs.rtoFabril,
          trash: inputs.trash,
          participacionCañero: inputs.participacionCañero,
          descEEAOC: inputs.descEEAOC,
          descIPAAT: inputs.descIPAAT,
          edad: inputs.edad,
          modoAmortizacion: inputs.modoAmortizacion,
          añosAmortizacion: inputs.añosAmortizacion,
          zafrasCerradas: inputs.zafrasCerradas,
          costoPlantacion: inputs.costoPlantacion,
          costoPlantacionMoneda: inputs.costoPlantacionMoneda,
          arriendoBolsas: inputs.arriendoBolsas,
          costoManejoUsdHa: inputs.costoManejoUsdHa,
          costoCosecha: inputs.costoCosecha,
          costoCosechaMoneda: inputs.costoCosechaMoneda,
          costoArranque: inputs.costoArranque,
          costoArranqueMoneda: inputs.costoArranqueMoneda,
          costoFleteKm: inputs.costoFleteKm,
          costoFleteKmMoneda: inputs.costoFleteKmMoneda,
          distanciaKm: inputs.distanciaKm,
          administracion: inputs.administracion,
          administracionMoneda: inputs.administracionMoneda,
        },
        resultados: {
          bolsasNetas: resultados.bolsasNetas,
          ingresoTotalPesos: resultados.ingresoTotalPesos,
          egresoTotalPesos: resultados.egresoTotalPesos,
          margenPesos: resultados.margenPesos,
          margenUsd: resultados.margenUsd,
          rentabilidad: resultados.rentabilidad,
          margenBolsas: resultados.margenBolsas,
          breakevenBolsa: resultados.breakevenBolsa,
          amortizacionPesos: resultados.amortizacionPesos,
          arriendoPesos: resultados.arriendoPesos,
          costoManejoPesos: resultados.costoManejoPesos,
          cosechaFletePesos: resultados.cosechaFletePesos,
          administracionPesos: resultados.administracionPesos,
        },
        totales: {
          ingresoPesos: resultados.ingresoTotalPesos * superficieHa,
          egresoPesos: resultados.egresoTotalPesos * superficieHa,
          margenPesos: resultados.margenPesos * superficieHa,
          margenUsd: resultados.margenUsd * superficieHa,
        },
        ...ctxZafra,
        avisos: disclaimers,
        usuarioNombre: user.nombre,
        usuarioEmail: user.email,
        usuarioUid: user.uid,
      });
      setSimulaciones((prev) => [sim, ...prev]);
      setMsgOk('Simulación guardada en el repositorio.');
    } catch (err) {
      setError(mensajeError(err, 'No se pudo guardar la simulación.'));
    } finally {
      setGuardandoSim(false);
    }
  };

  const sensitivity = useMemo(() => {
    if (!resultados) return null;
    const base = inputs;
    const tchSeries = [];
    for (let t = Math.max(20, base.tch - 20); t <= base.tch + 20; t += 5) {
      const r = calcularRentabilidadCanaroi({ ...base, tch: t });
      tchSeries.push({ x: t, margen: Math.round(r.margenPesos) });
    }
    const bolsaSeries = [];
    const pb0 = base.precioBolsa;
    for (let i = -4; i <= 4; i++) {
      const pb = Math.max(1000, pb0 * (1 + i * 0.05));
      const r = calcularRentabilidadCanaroi({ ...base, precioBolsa: pb });
      bolsaSeries.push({ x: Math.round(pb), margen: Math.round(r.margenPesos) });
    }
    const kmSeries = [];
    for (let km = 0; km <= 80; km += 10) {
      const r = calcularRentabilidadCanaroi({ ...base, distanciaKm: km });
      kmSeries.push({ x: km, margen: Math.round(r.margenPesos) });
    }
    const partSeries = [];
    for (let pct = 50; pct <= 70; pct += 2) {
      const r = calcularRentabilidadCanaroi({
        ...base,
        participacionCañero: pct / 100,
      });
      partSeries.push({ x: pct, margen: Math.round(r.margenPesos) });
    }
    return { tchSeries, bolsaSeries, kmSeries, partSeries, baseTch: base.tch, baseKm: base.distanciaKm };
  }, [resultados, inputs]);

  const handleGuardarParams = async () => {
    if (!user || !prodId) return;
    try {
      setSavingParams(true);
      const next = getGestionEconomica(productor);
      await productorService.updateProductor(user.uid, prodId, {
        gestionEconomica: {
          ...next,
          configExplicita: next.configExplicita ?? true,
          añosAmortizacionPlantacion: parseFloat(añosAmort) || 5,
          parametrosCanaroi: {
            ...next.parametrosCanaroi,
            tipoCambio: parseFloat(tipoCambio) || 1000,
            tipoCambioFuente: 'manual',
            precioBolsa: parseFloat(precioBolsa) || 0,
            rtoFabrilPorcent: parseFloat(rtoFabril) || 10,
            trashPorcent: parseFloat(trash) || 8,
            participacionCañeroPorcent: parseFloat(participacion) || 58,
            descEEAOCPorcent: parseFloat(descEEAOC) || 0.6,
            descIPAATPorcent: parseFloat(descIPAAT) || 0.35,
            arriendoBolsas: parseFloat(arriendoBolsas) || 0,
            administracion: parseFloat(administracion) || 0,
            costoCosecha: parseFloat(costoCosecha) || 0,
            costoArranque: parseFloat(costoArranque) || 0,
            costoFleteKm: parseFloat(costoFleteKm) || 0,
            distanciaKmDefault: parseFloat(distanciaKm) || 30,
          },
        },
      });
      await reload();
    } catch (err) {
      setError(mensajeError(err, 'No se pudieron guardar los parámetros.'));
    } finally {
      setSavingParams(false);
    }
  };

  if (loadingProductor || loading) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  if (!economiaOn) {
    return (
      <div className="animate-fade-in py-12 text-center">
        <Calculator className="mx-auto mb-4 h-12 w-12 text-gray-500" />
        <h1 className="text-xl font-bold text-white">CanaROI</h1>
        <p className="mx-auto mt-2 max-w-md text-gray-400">
          Activá la gestión económica para usar CanaROI, nuestro simulador especializado de
          rentabilidad.
        </p>
        <Link to={rutas.gestionEconomica(prodId)} className="btn-primary mt-6 inline-flex">
          Activar en configuración
        </Link>
      </div>
    );
  }

  const r = resultados;
  const chartData =
    chartTab === 'tch'
      ? sensitivity?.tchSeries
      : chartTab === 'bolsa'
        ? sensitivity?.bolsaSeries
        : chartTab === 'km'
          ? sensitivity?.kmSeries
          : sensitivity?.partSeries;
  const chartXLabel =
    chartTab === 'tch'
      ? 'TCH'
      : chartTab === 'bolsa'
        ? 'Precio bolsa'
        : chartTab === 'km'
          ? 'Km al ingenio'
          : '% Participación';

  return (
    <div className="animate-fade-in">
      <Link
        to={rutas.inicio(prodId)}
        className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver
      </Link>

      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
              <TrendingUp className="h-6 w-6 text-accent" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">CanaROI</h1>
              <p className="text-sm text-gray-400">
                Nuestro simulador especializado de rentabilidad cañera
              </p>
            </div>
          </div>
          {prefillLabel && (
            <p className="mt-2 text-sm text-accent">Datos cargados: {prefillLabel}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void cargarMercado()}
            disabled={cargandoMercado}
            className="btn-secondary inline-flex items-center gap-2 text-sm disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${cargandoMercado ? 'animate-spin' : ''}`} />
            {cargandoMercado ? 'Cotizaciones…' : 'Actualizar mercado'}
          </button>
          <button
            type="button"
            onClick={handleGuardarParams}
            disabled={savingParams}
            className="btn-secondary text-sm disabled:opacity-50"
            title="Se guardan en Configuración → Gestión económica (parámetros por defecto)"
          >
            {savingParams ? 'Guardando...' : 'Guardar parámetros de la empresa'}
          </button>
        </div>
      </div>

      <p className="mb-4 text-xs text-gray-500">
        Los parámetros de empresa (TC, bolsa, cosecha, flete default…) se ven y editan en{' '}
        <Link to={rutas.gestionEconomica(prodId)} className="text-accent hover:underline">
          Configuración → Gestión económica
        </Link>
        . La distancia al ingenio de cada lote está en la ficha del lote (estructura).
      </p>

      {/* Ticker mercado */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-850 bg-surface p-4">
          <p className="text-xs text-gray-400">USD oficial (venta)</p>
          <p className="mt-1 font-mono text-xl font-semibold text-white">
            {cotizacion
              ? `$${Math.round(cotizacion.oficialVenta).toLocaleString('es-AR')}`
              : '—'}
          </p>
          <button
            type="button"
            onClick={() => aplicarTc('oficial')}
            disabled={!cotizacion}
            className="mt-2 text-xs text-accent hover:underline disabled:opacity-40"
          >
            Usar en simulación
          </button>
        </div>
        <div className="rounded-xl border border-gray-850 bg-surface p-4">
          <p className="text-xs text-gray-400">USD blue (venta)</p>
          <p className="mt-1 font-mono text-xl font-semibold text-white">
            {cotizacion
              ? `$${Math.round(cotizacion.blueVenta).toLocaleString('es-AR')}`
              : '—'}
          </p>
          <button
            type="button"
            onClick={() => aplicarTc('blue')}
            disabled={!cotizacion}
            className="mt-2 text-xs text-accent hover:underline disabled:opacity-40"
          >
            Usar en simulación
          </button>
        </div>
        <div className="rounded-xl border border-gray-850 bg-surface p-4">
          <p className="text-xs text-gray-400">Bolsa 50 kg (ref.)</p>
          <p className="mt-1 font-mono text-xl font-semibold text-white">
            {bolsaMercado
              ? `$${Math.round(bolsaMercado.precioArs).toLocaleString('es-AR')}`
              : '—'}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={aplicarBolsaMercado}
              disabled={!bolsaMercado}
              className="text-xs text-accent hover:underline disabled:opacity-40"
            >
              Usar en simulación
            </button>
            <a
              href="https://www.ipaat.gov.ar/valores-de-mercado"
              target="_blank"
              rel="noreferrer"
              className="text-xs text-gray-400 hover:text-accent"
            >
              Ver IPAAT ↗
            </a>
          </div>
          {bolsaMercado && (
            <p className="mt-1 text-[10px] text-gray-500">{bolsaMercado.fuente}</p>
          )}
        </div>
      </div>
      {cotizacion && (
        <p className="mb-4 text-xs text-gray-500">
          Dólar: {cotizacion.fuente} · {cotizacion.fecha.toLocaleString('es-AR')}
          {tcFuente !== 'manual' ? ` · TC del formulario: ${tcFuente}` : ''}
        </p>
      )}

      {error && (
        <div className="mb-4 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}
      {msgOk && (
        <div className="mb-4 rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
          {msgOk}
        </div>
      )}
      {erroresValidacion.length > 0 && (
        <div className="mb-4 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          <p className="font-medium">No se puede calcular todavía:</p>
          <ul className="mt-2 list-inside list-disc space-y-1">
            {erroresValidacion.map((e) => (
              <li key={e.id}>{e.mensaje}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Modal avisos (como CanaROI: costos opcionales en 0) */}
      {avisosPendientes && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-gray-850 bg-surface p-6 shadow-2xl">
            <h3 className="text-lg font-semibold text-white">Avanzás sin algunos costos</h3>
            <p className="mt-2 text-sm text-gray-400">
              El ROI puede quedar sobreestimado. Podés completar los datos o continuar de todas
              formas.
            </p>
            <ul className="mt-4 space-y-2 text-sm text-gray-300">
              {avisosPendientes.map((a) => (
                <li key={a.id} className="rounded-lg border border-gray-850 bg-background px-3 py-2">
                  {a.mensaje}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                className="btn-secondary flex-1"
                onClick={() => setAvisosPendientes(null)}
              >
                Completar datos
              </button>
              <button
                type="button"
                className="btn-primary flex-1"
                onClick={() => ejecutarCalculo(true)}
              >
                Continuar de todas formas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Selector de zafra real */}
      <section className="mb-6 rounded-xl border border-accent/30 bg-accent/5 p-5">
        <h2 className="mb-2 text-lg font-semibold text-white">Usar datos de una zafra</h2>
        <p className="mb-3 text-sm text-gray-400">
          El motor siempre simula <strong className="text-gray-300">1 ha</strong>. Al elegir una
          zafra, implantación y manejo se cargan en <strong className="text-gray-300">USD/ha</strong>{' '}
          (totales del cañaveral ÷ hectáreas). Después ves también el total del cañaveral.
        </p>
        {zafrasOpts.length === 0 ? (
          <p className="text-sm text-gray-500">
            No hay zafras todavía. Podés simular a mano o abrir una zafra en la estructura.
          </p>
        ) : (
          <select
            className="input-field max-w-xl"
            value={zafraKey}
            onChange={(e) => {
              const v = e.target.value;
              if (!v) {
                setZafraKey('');
                setCtxZafra({});
                setSuperficieHa(1);
                setPrefillLabel(null);
                return;
              }
              void handleZafraSelect(v);
            }}
          >
            <option value="">Simulación libre (1 ha, sin zafra)</option>
            {zafrasOpts.map((z) => (
              <option
                key={`${z.estId}-${z.loteId}-${z.cañaveralId}-${z.id}`}
                value={`${z.estId}|${z.loteId}|${z.cañaveralId}|${z.id}`}
              >
                {z.label}
              </option>
            ))}
          </select>
        )}
        <div className="mt-3 max-w-xs">
          <label className="label">Superficie del cañaveral (ha)</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            className="input-field font-mono"
            value={superficieHa}
            onChange={(e) => setSuperficieHa(parseFloat(e.target.value) || 1)}
          />
          <p className="mt-1 text-xs text-gray-500">
            Solo multiplica resultados por ha → totales. No cambia el cálculo unitario.
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <section className="rounded-xl border border-gray-850 bg-surface p-5">
            <h2 className="mb-4 text-lg font-semibold text-white">Variables de negocio</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="label">Nombre del manejo</label>
                <input
                  className="input-field"
                  value={nombreManejo}
                  onChange={(e) => setNombreManejo(e.target.value)}
                />
              </div>
              <div className="col-span-2">
                <label className="label">Edad del cultivo</label>
                <select
                  className="input-field"
                  value={edad}
                  onChange={(e) => setEdad(e.target.value as EdadCanaroi)}
                >
                  {EDADES.map((ed) => (
                    <option key={ed} value={ed}>
                      {labelEdadCanaroi(ed)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <LabelWithHelp text="Tipo de cambio (ARS/USD)" help={CANAROI_HELP.tipoCambio} />
                <input
                  type="number"
                  className="input-field font-mono"
                  value={tipoCambio}
                  onChange={(e) => {
                    setTipoCambio(e.target.value);
                    setTcFuente('manual');
                  }}
                />
                <p className="mt-1 text-xs text-gray-500">
                  Oficial BNA vía dolarapi / Bluelytics (venta). Editable.
                </p>
              </div>
              <div>
                <LabelWithHelp text="Precio bolsa 50 kg (ARS)" help={CANAROI_HELP.precioBolsa} />
                <input
                  type="number"
                  className="input-field font-mono"
                  value={precioBolsa}
                  onChange={(e) => setPrecioBolsa(e.target.value)}
                />
                <p className="mt-1 text-xs text-gray-500">
                  IPAAT no publica API abierta; usá la ref. o el valor de{' '}
                  <a
                    href="https://www.ipaat.gov.ar/valores-de-mercado"
                    target="_blank"
                    rel="noreferrer"
                    className="text-accent hover:underline"
                  >
                    ipaat.gov.ar
                  </a>
                  .
                </p>
              </div>
              <div>
                <LabelWithHelp text="TCH" help={CANAROI_HELP.tch} />
                <input
                  type="number"
                  className="input-field font-mono"
                  value={tch}
                  onChange={(e) => setTch(e.target.value)}
                />
              </div>
              <div>
                <LabelWithHelp text="Rto. fabril (%)" help={CANAROI_HELP.rtoFabril} />
                <input
                  type="number"
                  className="input-field font-mono"
                  value={rtoFabril}
                  onChange={(e) => setRtoFabril(e.target.value)}
                />
              </div>
              <div>
                <LabelWithHelp text="Trash (%)" help={CANAROI_HELP.trash} />
                <input
                  type="number"
                  className="input-field font-mono"
                  value={trash}
                  onChange={(e) => setTrash(e.target.value)}
                />
              </div>
              <div>
                <LabelWithHelp text="Participación cañero (%)" help={CANAROI_HELP.participacion} />
                <input
                  type="number"
                  className="input-field font-mono"
                  value={participacion}
                  onChange={(e) => setParticipacion(e.target.value)}
                />
              </div>
              <div>
                <LabelWithHelp text="Desc. EEAOC (%)" help={CANAROI_HELP.eeaoc} />
                <input
                  type="number"
                  className="input-field font-mono"
                  value={descEEAOC}
                  onChange={(e) => setDescEEAOC(e.target.value)}
                />
              </div>
              <div>
                <LabelWithHelp text="Desc. IPAAT (%)" help={CANAROI_HELP.ipaat} />
                <input
                  type="number"
                  className="input-field font-mono"
                  value={descIPAAT}
                  onChange={(e) => setDescIPAAT(e.target.value)}
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-gray-850 bg-surface p-5">
            <h2 className="mb-4 text-lg font-semibold text-white">Egresos del ciclo</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <LabelWithHelp text="Años amortización" help={CANAROI_HELP.amort} />
                <input
                  type="number"
                  className="input-field font-mono"
                  value={añosAmort}
                  onChange={(e) => setAñosAmort(e.target.value)}
                  disabled={gestion.modoAmortizacion === 'POR_ZAFRAS_CERRADAS'}
                />
              </div>
              {gestion.modoAmortizacion === 'POR_ZAFRAS_CERRADAS' && (
                <div>
                  <label className="label">Zafras cerradas</label>
                  <input
                    type="number"
                    className="input-field font-mono"
                    value={zafrasCerradas}
                    onChange={(e) => setZafrasCerradas(e.target.value)}
                  />
                </div>
              )}
              <div>
                <LabelWithHelp
                  text="Costo implantación (USD/ha)"
                  help={CANAROI_HELP.costoPlantacion}
                />
                <input
                  type="number"
                  className="input-field font-mono"
                  value={costoPlantacion}
                  onChange={(e) => setCostoPlantacion(e.target.value)}
                />
                <p className="mt-1 text-xs text-gray-500">Por hectárea (no el total del lote).</p>
              </div>
              <div>
                <label className="label">Moneda implantación</label>
                <select
                  className="input-field"
                  value={costoPlantacionMoneda}
                  onChange={(e) =>
                    setCostoPlantacionMoneda(e.target.value as MonedaCanaroi)
                  }
                >
                  <option value="usd">USD</option>
                  <option value="pesos">ARS</option>
                </select>
              </div>
              <div>
                <LabelWithHelp text="Arriendo (bolsas/ha)" help={CANAROI_HELP.arriendo} />
                <input
                  type="number"
                  className="input-field font-mono"
                  value={arriendoBolsas}
                  onChange={(e) => setArriendoBolsas(e.target.value)}
                />
              </div>
              <div>
                <LabelWithHelp text="Manejo del ciclo (USD/ha)" help={CANAROI_HELP.manejo} />
                <input
                  type="number"
                  className="input-field font-mono"
                  value={costoManejoUsdHa}
                  onChange={(e) => setCostoManejoUsdHa(e.target.value)}
                />
              </div>
              <div>
                <LabelWithHelp text="Cosecha (USD/t)" help={CANAROI_HELP.cosecha} />
                <input
                  type="number"
                  className="input-field font-mono"
                  value={costoCosecha}
                  onChange={(e) => setCostoCosecha(e.target.value)}
                />
              </div>
              <div>
                <LabelWithHelp text="Arranque (USD/t)" help={CANAROI_HELP.arranque} />
                <input
                  type="number"
                  className="input-field font-mono"
                  value={costoArranque}
                  onChange={(e) => setCostoArranque(e.target.value)}
                />
              </div>
              <div>
                <LabelWithHelp text="Flete (USD/t/km)" help={CANAROI_HELP.flete} />
                <input
                  type="number"
                  className="input-field font-mono"
                  value={costoFleteKm}
                  onChange={(e) => setCostoFleteKm(e.target.value)}
                />
              </div>
              <div>
                <LabelWithHelp text="Distancia ingenio (km)" help={CANAROI_HELP.distancia} />
                <input
                  type="number"
                  className="input-field font-mono"
                  value={distanciaKm}
                  onChange={(e) => setDistanciaKm(e.target.value)}
                />
              </div>
              <div className="col-span-2">
                <LabelWithHelp text="Administración (USD/ha)" help={CANAROI_HELP.admin} />
                <input
                  type="number"
                  className="input-field font-mono"
                  value={administracion}
                  onChange={(e) => setAdministracion(e.target.value)}
                />
              </div>
            </div>

            <button type="button" onClick={handleCalcular} className="btn-primary mt-6 w-full">
              <Calculator className="mr-2 inline h-4 w-4" />
              Calcular rentabilidad
            </button>
          </section>
        </div>

        <div className="space-y-6">
          {!r ? (
            <div className="rounded-xl border border-dashed border-gray-850 bg-surface/50 p-12 text-center">
              <p className="text-gray-400">
                Elegí una zafra o completá los parámetros y calculá la rentabilidad.
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-accent/30 bg-accent/5 p-6">
                <p className="text-sm text-gray-400">
                  {nombreManejo} — {labelEdadCanaroi(edad)}
                </p>
                <p className="mt-1 text-sm text-gray-500">Margen neto</p>
                <p
                  className={`font-mono text-3xl font-bold ${
                    r.margenPesos >= 0 ? 'text-success' : 'text-danger'
                  }`}
                >
                  {fmtArs(r.margenPesos)}
                </p>
                <p className="mt-1 font-mono text-gray-400">{fmtUsd(r.margenUsd)} / ha</p>
              </div>

              {disclaimers.length > 0 && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100/90">
                  <p className="font-medium text-amber-200">Aviso sobre el ROI</p>
                  <ul className="mt-2 list-inside list-disc space-y-1 text-xs">
                    {disclaimers.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>
              )}

              {totalesHa && superficieHa > 1 && (
                <div className="rounded-xl border border-gray-850 bg-surface p-5">
                  <h3 className="mb-1 font-semibold text-white">
                    Totales del cañaveral ({superficieHa.toFixed(1)} ha)
                  </h3>
                  <p className="mb-3 text-xs text-gray-500">
                    Resultado por ha × superficie (misma lógica que “armar simulación con
                    hectáreas” en CanaROI).
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <Kpi label="Ingresos totales" value={fmtArs(totalesHa.ingreso)} />
                    <Kpi label="Egresos totales" value={fmtArs(totalesHa.egreso)} />
                    <Kpi label="Margen total" value={fmtArs(totalesHa.margen)} />
                    <Kpi label="Margen total USD" value={fmtUsd(totalesHa.margenUsd)} />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <Kpi label="Rentabilidad (ROI)" value={`${(r.rentabilidad * 100).toFixed(1)}%`} />
                <Kpi label="Margen bolsas/ha" value={`${r.margenBolsas.toFixed(1)} bls`} />
                <Kpi label="Ingresos / ha" value={fmtArs(r.ingresoTotalPesos)} />
                <Kpi label="Egresos / ha" value={fmtArs(r.egresoTotalPesos)} />
                <Kpi label="Break-even bolsa" value={fmtArs(r.breakevenBolsa)} />
                <Kpi label="Bolsas netas" value={`${r.bolsasNetas.toFixed(1)} bls/ha`} />
                <Kpi label="Impacto +10 km" value={`−${fmtArs(r.impacto10KmPesos)}`} />
                <Kpi
                  label="Impacto +1 pto part."
                  value={`+${fmtArs(r.impacto1PtoParticipacionPesos)}`}
                />
                <Kpi
                  label="Impacto +1 TCH"
                  value={`${r.impacto1TchPesos >= 0 ? '+' : ''}${fmtArs(r.impacto1TchPesos)}`}
                />
              </div>

              <button
                type="button"
                onClick={() => void handleGuardarSimulacion()}
                disabled={guardandoSim}
                className="btn-primary w-full disabled:opacity-50"
              >
                {guardandoSim ? 'Guardando…' : 'Guardar simulación en repositorio'}
              </button>

              <section className="rounded-xl border border-gray-850 bg-surface p-5">
                <h3 className="mb-3 font-semibold text-success">Ingresos — detalle</h3>
                <Breakdown
                  rows={[
                    [`TAH total`, `${r.azucarTotalTah.toFixed(3)} TAH`],
                    [`Azúcar cañero bruta`, `${r.azucarCañeroBruta.toFixed(4)} TAH`],
                    [
                      `− EEAOC`,
                      `−${((r.descEEAOCTah * 1000) / 50).toFixed(2)} bls`,
                    ],
                    [
                      `− IPAAT`,
                      `−${((r.descIPAATTah * 1000) / 50).toFixed(2)} bls`,
                    ],
                    [`Bolsas netas`, `${r.bolsasNetas.toFixed(2)} bls/ha`],
                    [`Total ingresos`, fmtArs(r.ingresoTotalPesos)],
                  ]}
                />
              </section>

              <section className="rounded-xl border border-gray-850 bg-surface p-5">
                <h3 className="mb-3 font-semibold text-accent">Egresos — detalle</h3>
                <Breakdown
                  rows={[
                    ...(r.amortizacionPesos > 0
                      ? ([['Amortización plantación', fmtArs(r.amortizacionPesos)]] as [
                          string,
                          string,
                        ][])
                      : []),
                    ['Arriendo', fmtArs(r.arriendoPesos)],
                    ['Manejo (cultivo)', fmtArs(r.costoManejoPesos)],
                    ['Cosecha y flete', fmtArs(r.cosechaFletePesos)],
                    ...(r.administracionPesos > 0
                      ? ([['Administración', fmtArs(r.administracionPesos)]] as [
                          string,
                          string,
                        ][])
                      : []),
                    ['Total egresos', fmtArs(r.egresoTotalPesos)],
                  ]}
                />
              </section>

              {sensitivity && chartData && (
                <section className="rounded-xl border border-gray-850 bg-surface p-5">
                  <h3 className="mb-2 font-semibold text-white">Análisis de sensibilidad</h3>
                  <p className="mb-3 text-xs text-gray-500">
                    Impacto sobre el margen neto ($/ha), como en CanaROI original.
                  </p>
                  <div className="mb-4 flex flex-wrap gap-2">
                    {(
                      [
                        ['tch', 'TCH'],
                        ['bolsa', 'Precio bolsa'],
                        ['km', 'Distancia'],
                        ['part', '% Participación'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setChartTab(id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                          chartTab === id
                            ? 'bg-accent/20 text-accent'
                            : 'bg-gray-850 text-gray-400'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      {chartTab === 'part' ? (
                        <BarChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                          <XAxis dataKey="x" stroke="#9CA3AF" fontSize={11} />
                          <YAxis stroke="#9CA3AF" fontSize={11} />
                          <Tooltip
                            contentStyle={{
                              background: '#111827',
                              border: '1px solid #374151',
                            }}
                            formatter={(v: number) => [fmtArs(v), 'Margen']}
                            labelFormatter={(l) => `${chartXLabel}: ${l}`}
                          />
                          <Bar dataKey="margen" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      ) : (
                        <LineChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                          <XAxis dataKey="x" stroke="#9CA3AF" fontSize={11} />
                          <YAxis stroke="#9CA3AF" fontSize={11} />
                          <Tooltip
                            contentStyle={{
                              background: '#111827',
                              border: '1px solid #374151',
                            }}
                            formatter={(v: number) => [fmtArs(v), 'Margen']}
                            labelFormatter={(l) => `${chartXLabel}: ${l}`}
                          />
                          {chartTab === 'tch' && sensitivity.baseTch > 0 && (
                            <ReferenceLine
                              x={sensitivity.baseTch}
                              stroke="#10B981"
                              strokeDasharray="4 4"
                            />
                          )}
                          {chartTab === 'km' && (
                            <ReferenceLine
                              x={sensitivity.baseKm}
                              stroke="#10B981"
                              strokeDasharray="4 4"
                            />
                          )}
                          <Line
                            type="monotone"
                            dataKey="margen"
                            stroke="#F59E0B"
                            strokeWidth={2}
                            dot={{ r: 3 }}
                          />
                        </LineChart>
                      )}
                    </ResponsiveContainer>
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>

      {/* Repositorio de simulaciones */}
      <section className="mt-10 rounded-xl border border-gray-850 bg-surface p-5">
        <h2 className="mb-1 text-lg font-semibold text-white">Repositorio de simulaciones</h2>
        <p className="mb-4 text-sm text-gray-400">
          Podés ver el detalle o duplicar al formulario (no se editan ni eliminan las guardadas).
        </p>
        {simulaciones.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">
            Todavía no hay simulaciones guardadas.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-850 text-gray-400">
                <tr>
                  <th className="px-3 py-2 font-medium">Fecha</th>
                  <th className="px-3 py-2 font-medium">Nombre</th>
                  <th className="px-3 py-2 font-medium">Usuario</th>
                  <th className="px-3 py-2 font-medium">Ha</th>
                  <th className="px-3 py-2 font-medium">Margen / ha</th>
                  <th className="px-3 py-2 font-medium">Margen total</th>
                  <th className="px-3 py-2 font-medium">ROI</th>
                  <th className="px-3 py-2 font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {simulaciones.map((s) => (
                  <tr key={s.id} className="border-b border-gray-850/60 last:border-0">
                    <td className="px-3 py-2 text-gray-400">
                      {s.createdAt.toDate().toLocaleString('es-AR')}
                    </td>
                    <td className="px-3 py-2 text-white">
                      {s.nombre}
                      {s.zafraPeriodo && (
                        <span className="mt-0.5 block text-xs text-gray-500">
                          {s.cañaveralNombre} · {s.zafraPeriodo}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-gray-300">
                      {s.usuarioNombre}
                      {s.usuarioEmail && (
                        <span className="mt-0.5 block text-xs text-gray-500">
                          {s.usuarioEmail}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 font-mono text-gray-300">
                      {s.superficieHa.toFixed(1)}
                    </td>
                    <td className="px-3 py-2 font-mono text-accent">
                      {fmtArs(s.resultados.margenPesos)}
                    </td>
                    <td className="px-3 py-2 font-mono text-accent">
                      {fmtArs(s.totales.margenPesos)}
                    </td>
                    <td className="px-3 py-2 font-mono text-gray-300">
                      {(s.resultados.rentabilidad * 100).toFixed(1)}%
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setSimDetalle(s)}
                          className="inline-flex items-center gap-1 rounded-lg bg-gray-850 px-2 py-1 text-xs text-gray-300 hover:text-white"
                          title="Ver detalle"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Ver
                        </button>
                        <button
                          type="button"
                          onClick={() => cargarSimulacionEnFormulario(s, true)}
                          className="inline-flex items-center gap-1 rounded-lg bg-primary/20 px-2 py-1 text-xs text-accent hover:bg-primary/30"
                          title="Duplicar al formulario"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Duplicar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal ver simulación (solo lectura) */}
      {simDetalle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-gray-850 bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-white">{simDetalle.nombre}</h3>
                <p className="mt-1 text-sm text-gray-400">
                  {simDetalle.createdAt.toDate().toLocaleString('es-AR')} ·{' '}
                  {simDetalle.usuarioNombre}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSimDetalle(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-850 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-3">
              <Kpi label="Margen / ha" value={fmtArs(simDetalle.resultados.margenPesos)} />
              <Kpi label="Margen total" value={fmtArs(simDetalle.totales.margenPesos)} />
              <Kpi
                label="ROI"
                value={`${(simDetalle.resultados.rentabilidad * 100).toFixed(1)}%`}
              />
              <Kpi label="Superficie" value={`${simDetalle.superficieHa.toFixed(1)} ha`} />
            </div>

            <h4 className="mb-2 text-sm font-medium text-gray-300">Parámetros (/ha)</h4>
            <dl className="mb-4 space-y-1 text-xs text-gray-400">
              {[
                ['TCH', simDetalle.inputs.tch],
                ['TC', simDetalle.inputs.tipoCambio],
                ['Bolsa ARS', simDetalle.inputs.precioBolsa],
                ['Rto. fabril %', (simDetalle.inputs.rtoFabril * 100).toFixed(1)],
                ['Participación %', (simDetalle.inputs.participacionCañero * 100).toFixed(1)],
                ['Implantación', simDetalle.inputs.costoPlantacion],
                ['Manejo USD/ha', simDetalle.inputs.costoManejoUsdHa],
                ['Cosecha', simDetalle.inputs.costoCosecha],
                ['Flete /t/km', simDetalle.inputs.costoFleteKm],
                ['Km ingenio', simDetalle.inputs.distanciaKm],
                ['Arriendo bls', simDetalle.inputs.arriendoBolsas],
              ].map(([k, v]) => (
                <div key={String(k)} className="flex justify-between border-b border-gray-850/50 py-1">
                  <dt>{k}</dt>
                  <dd className="font-mono text-gray-200">{v}</dd>
                </div>
              ))}
            </dl>

            {simDetalle.avisos && simDetalle.avisos.length > 0 && (
              <div className="mb-4 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-100/90">
                {simDetalle.avisos.map((a) => (
                  <p key={a}>{a}</p>
                ))}
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                className="btn-secondary flex-1"
                onClick={() => setSimDetalle(null)}
              >
                Cerrar
              </button>
              <button
                type="button"
                className="btn-primary flex flex-1 items-center justify-center gap-2"
                onClick={() => cargarSimulacionEnFormulario(simDetalle, true)}
              >
                <Copy className="h-4 w-4" />
                Duplicar al formulario
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const Kpi: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="rounded-xl border border-gray-850 bg-surface p-4">
    <p className="text-xs text-gray-400">{label}</p>
    <p className="mt-1 font-mono text-lg font-semibold text-white">{value}</p>
  </div>
);

const Breakdown: React.FC<{ rows: [string, string][] }> = ({ rows }) => (
  <div className="space-y-2 text-sm">
    {rows.map(([name, value]) => (
      <div
        key={name}
        className="flex justify-between gap-4 border-b border-gray-850/60 py-1.5 last:border-0"
      >
        <span className="text-gray-400">{name}</span>
        <span className="font-mono text-gray-200">{value}</span>
      </div>
    ))}
  </div>
);
