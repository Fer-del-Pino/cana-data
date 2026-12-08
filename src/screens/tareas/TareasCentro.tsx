import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  CheckCircle,
  ClipboardList,
  Play,
  Plus,
  RotateCcw,
  Sprout,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { useEconomiaHabilitada } from '../../hooks/useEconomia';
import {
  tareasListadoService,
  TareaZafraConContexto,
  TareaCañaveralConContexto,
  FiltrosTareas,
} from '../../services/tareasListadoService';
import { tareaService } from '../../services/tareaService';
import { tareaCañaveralService } from '../../services/tareaCañaveralService';
import { TIPOS_TAREA_CAÑAVERAL, TIPO_TAREA_CAÑAVERAL_LABELS } from '../../lib/tipoTareaCañaveral';
import { plantillaTareaService } from '../../services/plantillaTareaService';
import { ordenTrabajoService } from '../../services/ordenTrabajoService';
import { zafraService, getZafraPeriodo, ZafraConContexto } from '../../services/zafraService';
import { estructuraService } from '../../services/estructuraService';
import { establecimientoService } from '../../services/establecimientoService';
import { loteService } from '../../services/loteService';
import { calcularCostoTarea } from '../../lib/calcularCostoTarea';
import {
  CATEGORIAS_TAREA,
  CATEGORIA_TAREA_LABELS,
} from '../../lib/seedPlantillas';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { labelCañaveral, labelZafra } from '../../lib/nombreCañaveral';
import {
  CategoriaTarea,
  EstadoTarea,
  Establecimiento,
  ESTADO_TAREA_LABELS,
  InsumoTarea,
  Lote,
  PlantillaTarea,
  TipoTareaCañaveral,
} from '../../types';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { ErrorAviso } from '../../components/ErrorAviso';
import { EstructuraPageHeader } from '../../components/EstructuraPageHeader';
import { EsquemaTareas } from '../../components/onboarding/EsquemaTareas';
import { FiltrosTareasPanel } from '../../components/FiltrosTareasPanel';
import { TareaEstadoBadge } from '../../components/TareaEstadoBadge';

type TabTareas = 'zafra' | 'cañaveral';
type ModoCreacion = 'plantilla' | 'manual';
type TipoCrear = 'zafra' | 'cañaveral';

const emptyInsumo = (): InsumoTarea => ({ nombre: '', dosisHa: 0, costoUnitario: 0 });

export const TareasCentro: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const economiaOn = useEconomiaHabilitada();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tab, setTab] = useState<TabTareas>('zafra');
  const [tareasZafra, setTareasZafra] = useState<TareaZafraConContexto[]>([]);
  const [tareasCañaveral, setTareasCañaveral] = useState<TareaCañaveralConContexto[]>([]);
  const [establecimientos, setEstablecimientos] = useState<Establecimiento[]>([]);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [filtros, setFiltros] = useState<FiltrosTareas>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [accionando, setAccionando] = useState<string | null>(null);

  const [mostrarCrear, setMostrarCrear] = useState(false);
  const [tipoCrear, setTipoCrear] = useState<TipoCrear | null>(null);
  const [cañaveralSeleccionado, setCañaveralSeleccionado] = useState('');
  const [tipoCañ, setTipoCañ] = useState<TipoTareaCañaveral>('PREPARACION_SUELO');
  const [nombreCañ, setNombreCañ] = useState('');
  const [superficieCañ, setSuperficieCañ] = useState('');
  const [insumosCañ, setInsumosCañ] = useState<InsumoTarea[]>([emptyInsumo()]);
  const [costoMOCañ, setCostoMOCañ] = useState('0');
  const [costoMaqCañ, setCostoMaqCañ] = useState('0');
  const [costoContrCañ, setCostoContrCañ] = useState('0');
  const [notasCañ, setNotasCañ] = useState('');
  const [zafrasAbiertas, setZafrasAbiertas] = useState<
    (ZafraConContexto & {
      cañaveralNombre: string;
      superficieHa: number;
      label: string;
      loteNombre: string;
      variedad?: string;
      edad?: import('../../types').EdadCañaveral;
      fechaPlantacion?: import('firebase/firestore').Timestamp;
    })[]
  >([]);
  const [filtroOtId, setFiltroOtId] = useState('');
  const [otCatalogo, setOtCatalogo] = useState<{ id: string; codigo: string; titulo: string }[]>(
    []
  );
  const [cañaverales, setCañaverales] = useState<
    Awaited<ReturnType<typeof estructuraService.getCañaveralesConContexto>>
  >([]);
  const [plantillas, setPlantillas] = useState<PlantillaTarea[]>([]);

  const [zafraSeleccionada, setZafraSeleccionada] = useState('');
  const [modoCreacion, setModoCreacion] = useState<ModoCreacion>('plantilla');
  const [plantillaId, setPlantillaId] = useState('');
  const [superficieHa, setSuperficieHa] = useState('');
  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState<CategoriaTarea>('AGROQUIMICOS');
  const [insumos, setInsumos] = useState<InsumoTarea[]>([emptyInsumo()]);
  const [costoManoObraHa, setCostoManoObraHa] = useState('0');
  const [costoMaquinariaHa, setCostoMaquinariaHa] = useState('0');
  const [costoContratistaHa, setCostoContratistaHa] = useState('0');
  const [notas, setNotas] = useState('');
  const [creando, setCreando] = useState(false);

  const cargar = useCallback(async () => {
    if (!user || !prodId) return;
    try {
      setLoading(true);
      setErrorCarga(null);
      const [tz, tc, ests, pls, zAb, cañs, ots] = await Promise.all([
        tareasListadoService.getTodasTareasZafra(user.uid, prodId),
        tareasListadoService.getTodasTareasCañaveral(user.uid, prodId),
        establecimientoService.getEstablecimientos(user.uid, prodId),
        plantillaTareaService.getPlantillas(user.uid, true),
        zafraService.getZafrasAbiertas(user.uid, prodId),
        estructuraService.getCañaveralesConContexto(user.uid, prodId),
        ordenTrabajoService.listar(user.uid, prodId),
      ]);

      const lotesAll: Lote[] = [];
      for (const est of ests) {
        const lotesEst = await loteService.getLotesByEstablecimiento(user.uid, prodId, est.id);
        lotesAll.push(...lotesEst);
      }

      const zafrasEnriquecidas = zAb.map((z) => {
        const periodo = getZafraPeriodo(z);
        return {
          ...z,
          label: labelZafra(
            periodo,
            {
              nombre: z.cañaveralNombre,
              variedad: z.variedad,
              edad: z.edad,
              fechaPlantacion: z.fechaPlantacion,
            },
            z.loteNombre,
            { superficieHa: z.superficieHa }
          ),
        };
      });

      setTareasZafra(tz);
      setTareasCañaveral(tc);
      setEstablecimientos(ests);
      setLotes(lotesAll);
      setPlantillas(pls);
      setZafrasAbiertas(zafrasEnriquecidas);
      setCañaverales(cañs);
      setOtCatalogo(ots.map((o) => ({ id: o.id, codigo: o.codigo, titulo: o.titulo })));
    } catch (err) {
      setErrorCarga(mensajeError(err, mensajes.generico.errorCargar));
    } finally {
      setLoading(false);
    }
  }, [user, prodId]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    if (searchParams.get('crear') === '1') {
      setMostrarCrear(true);
      setTipoCrear(null);
    }
  }, [searchParams]);

  const zafraCtx = zafrasAbiertas.find((z) => z.id === zafraSeleccionada);

  useEffect(() => {
    if (zafraCtx) {
      setSuperficieHa(String(zafraCtx.superficieHa));
    }
  }, [zafraCtx?.id]);

  const filtradasZafra = useMemo(() => {
    let list = tareasListadoService.filtrarTareasZafra(tareasZafra, filtros);
    if (filtroOtId) {
      list = list.filter((t) => t.ordenTrabajoId === filtroOtId);
    }
    return list;
  }, [tareasZafra, filtros, filtroOtId]);

  const otsEnLista = useMemo(() => {
    const ids = new Set(
      tareasZafra.map((t) => t.ordenTrabajoId).filter((x): x is string => Boolean(x))
    );
    return otCatalogo.filter((o) => ids.has(o.id));
  }, [tareasZafra, otCatalogo]);

  const filtradasCañaveral = useMemo(
    () => tareasListadoService.filtrarTareasCañaveral(tareasCañaveral, filtros),
    [tareasCañaveral, filtros]
  );

  const costoPreview =
    tab === 'zafra' && modoCreacion === 'plantilla' && plantillaId
      ? (() => {
          const p = plantillas.find((pl) => pl.id === plantillaId);
          if (!p) return 0;
          return calcularCostoTarea(
            p.insumos,
            p.costoManoObraHa,
            p.costoMaquinariaHa,
            p.costoContratistaHa,
            parseFloat(superficieHa) || 0
          ).costoTotal;
        })()
      : tab === 'zafra' && modoCreacion === 'manual'
        ? calcularCostoTarea(
            insumos.filter((i) => i.nombre.trim()),
            parseFloat(costoManoObraHa) || 0,
            parseFloat(costoMaquinariaHa) || 0,
            parseFloat(costoContratistaHa) || 0,
            parseFloat(superficieHa) || 0
          ).costoTotal
        : 0;

  const resetCrear = () => {
    setZafraSeleccionada('');
    setModoCreacion('plantilla');
    setPlantillaId('');
    setSuperficieHa('');
    setNombre('');
    setCategoria('AGROQUIMICOS');
    setInsumos([emptyInsumo()]);
    setCostoManoObraHa('0');
    setCostoMaquinariaHa('0');
    setCostoContratistaHa('0');
    setNotas('');
    setTipoCrear(null);
    setCañaveralSeleccionado('');
    setTipoCañ('PREPARACION_SUELO');
    setNombreCañ('');
    setSuperficieCañ('');
    setInsumosCañ([emptyInsumo()]);
    setCostoMOCañ('0');
    setCostoMaqCañ('0');
    setCostoContrCañ('0');
    setNotasCañ('');
  };

  const cerrarCrear = () => {
    setMostrarCrear(false);
    resetCrear();
    if (searchParams.get('crear')) {
      searchParams.delete('crear');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const cañaveralCtx = cañaverales.find(
    (c) => `${c.estId}:${c.loteId}:${c.id}` === cañaveralSeleccionado
  );

  useEffect(() => {
    if (cañaveralCtx) {
      setSuperficieCañ(String(cañaveralCtx.superficieHa));
    }
  }, [cañaveralCtx?.id]);

  const costoPreviewCañ = calcularCostoTarea(
    insumosCañ.filter((i) => i.nombre.trim()),
    parseFloat(costoMOCañ) || 0,
    parseFloat(costoMaqCañ) || 0,
    parseFloat(costoContrCañ) || 0,
    parseFloat(superficieCañ) || 0
  ).costoTotal;

  const handleCrearCañaveral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !prodId) return;
    if (!cañaveralCtx) {
      setError(mensajes.validacion.cañaveralRequerido);
      return;
    }

    const superficie = parseFloat(superficieCañ);
    if (isNaN(superficie) || superficie <= 0) {
      setError(mensajes.validacion.superficieInvalida);
      return;
    }
    if (!nombreCañ.trim()) {
      setError(mensajes.validacion.nombreRequerido);
      return;
    }

    try {
      setCreando(true);
      setError(null);
      await tareaCañaveralService.createTarea(
        user.uid,
        {
          prodId,
          estId: cañaveralCtx.estId,
          loteId: cañaveralCtx.loteId,
          cañaveralId: cañaveralCtx.id,
        },
        {
          tipo: tipoCañ,
          nombre: nombreCañ.trim(),
          superficieHa: superficie,
          insumos: insumosCañ.filter((i) => i.nombre.trim()),
          costoManoObraHa: parseFloat(costoMOCañ) || 0,
          costoMaquinariaHa: parseFloat(costoMaqCañ) || 0,
          costoContratistaHa: parseFloat(costoContrCañ) || 0,
          notas: notasCañ || undefined,
        },
        { nombre: user.nombre, email: user.email }
      );
      cerrarCrear();
      setTab('cañaveral');
      await cargar();
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCrearTarea));
    } finally {
      setCreando(false);
    }
  };

  const handleCambiarEstado = async (
    t: TareaZafraConContexto,
    nuevoEstado: EstadoTarea
  ) => {
    if (!user) return;
    if (nuevoEstado === 'EN_PLAN' && !confirm(mensajes.validacion.confirmarVolverPlan)) return;

    try {
      setAccionando(t.id);
      await tareaService.cambiarEstado(
        user.uid,
        { prodId: t.prodId, estId: t.estId, loteId: t.loteId, cañaveralId: t.cañaveralId },
        t.zafraId,
        t.id,
        nuevoEstado
      );
      await cargar();
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCambiarEstado));
    } finally {
      setAccionando(null);
    }
  };

  const handleCrearZafra = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !prodId) return;
    if (!zafraCtx) {
      setError(mensajes.validacion.zafraRequerida);
      return;
    }

    const superficie = parseFloat(superficieHa);
    if (isNaN(superficie) || superficie <= 0) {
      setError(mensajes.validacion.superficieInvalida);
      return;
    }

    const params = {
      prodId,
      estId: zafraCtx.estId,
      loteId: zafraCtx.loteId,
      cañaveralId: zafraCtx.cañaveralId,
    };

    try {
      setCreando(true);
      setError(null);

      if (modoCreacion === 'plantilla') {
        if (!plantillaId) {
          setError(mensajes.validacion.plantillaRequerida);
          setCreando(false);
          return;
        }
        await tareaService.createTareaDesdePlantilla(
          user.uid,
          params,
          zafraCtx.id,
          plantillaId,
          superficie
        );
      } else {
        if (!nombre.trim()) {
          setError(mensajes.validacion.nombreRequerido);
          setCreando(false);
          return;
        }
        await tareaService.createTareaAdHoc(user.uid, params, zafraCtx.id, {
          nombre,
          categoria,
          superficieHa: superficie,
          insumos: insumos.filter((i) => i.nombre.trim()),
          costoManoObraHa: parseFloat(costoManoObraHa) || 0,
          costoMaquinariaHa: parseFloat(costoMaquinariaHa) || 0,
          costoContratistaHa: parseFloat(costoContratistaHa) || 0,
          notas: notas || undefined,
        });
      }

      cerrarCrear();
      setTab('zafra');
      await cargar();
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCrearTarea));
    } finally {
      setCreando(false);
    }
  };

  if (loadingProductor) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  return (
    <div className="animate-fade-in">
      <EstructuraPageHeader
        titulo={mensajes.tareas.gestionarTitulo}
        subtitulo={`${productor?.nombre ?? 'Empresa'} · ${mensajes.tareas.gestionarSubtitulo}`}
        icono={ClipboardList}
        volverTo={rutas.productorEstructura(prodId)}
        volverLabel="Volver a estructura"
      />

      <div className="mb-6 flex flex-wrap gap-2">
        <Link
          to={rutas.ordenesTrabajo(prodId)}
          className="inline-flex items-center gap-2 rounded-lg border border-accent/40 bg-accent/10 px-4 py-2 text-sm font-medium text-accent hover:bg-accent/20"
        >
          Órdenes de trabajo (multilote)
        </Link>
      </div>

      <EsquemaTareas />

      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('zafra')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            tab === 'zafra'
              ? 'bg-accent text-gray-900'
              : 'bg-gray-850 text-gray-400 hover:text-white'
          }`}
        >
          Tareas de zafra
        </button>
        <button
          type="button"
          onClick={() => setTab('cañaveral')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            tab === 'cañaveral'
              ? 'bg-accent text-gray-900'
              : 'bg-gray-850 text-gray-400 hover:text-white'
          }`}
        >
          Tareas de cañaveral
        </button>
        <button
          type="button"
          onClick={() => {
            if (mostrarCrear) cerrarCrear();
            else {
              setMostrarCrear(true);
              setTipoCrear(null);
            }
          }}
          className="ml-auto flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90"
        >
          {mostrarCrear ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {mostrarCrear ? 'Cancelar' : mensajes.tareas.crearEnCentro}
        </button>
      </div>

      {errorCarga && (
        <div className="mb-4">
          <ErrorAviso mensaje={errorCarga} onRetry={cargar} />
        </div>
      )}

      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      {mostrarCrear && tipoCrear === null && (
        <div className="mb-8 rounded-xl border border-accent/30 bg-surface p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">{mensajes.tareas.elegirTipo}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setTipoCrear('zafra');
                setTab('zafra');
                // Refrescar zafras abiertas al entrar al formulario (evita lista vacía por race)
                void cargar();
              }}
              className="rounded-xl border border-gray-850 bg-background p-5 text-left transition-colors hover:border-accent/50"
            >
              <Calendar className="mb-3 h-6 w-6 text-accent" />
              <p className="font-semibold text-white">{mensajes.tareas.zafraCard}</p>
              <p className="mt-1 text-sm text-gray-400">{mensajes.tareas.zafraCardDesc}</p>
            </button>
            <button
              type="button"
              onClick={() => {
                setTipoCrear('cañaveral');
                setTab('cañaveral');
              }}
              className="rounded-xl border border-gray-850 bg-background p-5 text-left transition-colors hover:border-accent/50"
            >
              <Sprout className="mb-3 h-6 w-6 text-success" />
              <p className="font-semibold text-white">{mensajes.tareas.cañaveralCard}</p>
              <p className="mt-1 text-sm text-gray-400">{mensajes.tareas.cañaveralCardDesc}</p>
            </button>
          </div>
        </div>
      )}

      {mostrarCrear && tipoCrear === 'zafra' && (
        <form
          onSubmit={handleCrearZafra}
          className="mb-8 space-y-5 rounded-xl border border-accent/30 bg-surface p-6"
        >
          <h2 className="text-lg font-semibold text-white">Nueva tarea de zafra</h2>

          <div>
            <label className="label">Zafra abierta</label>
            {loading ? (
              <p className="text-sm text-gray-400">Cargando zafras abiertas…</p>
            ) : zafrasAbiertas.length === 0 ? (
              <p className="text-sm text-gray-400">
                No hay zafras abiertas en este momento.{' '}
                <Link to={rutas.zafras(prodId)} className="text-accent hover:underline">
                  Abrí o revisá zafras
                </Link>
              </p>
            ) : (
              <select
                value={zafraSeleccionada}
                onChange={(e) => setZafraSeleccionada(e.target.value)}
                className="input-field"
                required
              >
                <option value="">Seleccionar zafra...</option>
                {zafrasAbiertas.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          {zafraSeleccionada && (
            <>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setModoCreacion('plantilla')}
                  className={`rounded-lg px-4 py-2 text-sm font-medium ${
                    modoCreacion === 'plantilla'
                      ? 'bg-accent/20 text-accent'
                      : 'bg-gray-850 text-gray-400'
                  }`}
                >
                  Desde plantilla
                </button>
                <button
                  type="button"
                  onClick={() => setModoCreacion('manual')}
                  className={`rounded-lg px-4 py-2 text-sm font-medium ${
                    modoCreacion === 'manual'
                      ? 'bg-accent/20 text-accent'
                      : 'bg-gray-850 text-gray-400'
                  }`}
                >
                  Manual
                </button>
              </div>

              <div>
                <label className="label">Superficie (ha)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={superficieHa}
                  onChange={(e) => setSuperficieHa(e.target.value)}
                  className="input-field font-mono"
                  required
                />
              </div>

              {modoCreacion === 'plantilla' ? (
                <div>
                  <label className="label">Plantilla</label>
                  <select
                    value={plantillaId}
                    onChange={(e) => setPlantillaId(e.target.value)}
                    className="input-field"
                    required
                  >
                    <option value="">Seleccionar...</option>
                    {plantillas.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre} — {CATEGORIA_TAREA_LABELS[p.categoria]}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <>
                  <div>
                    <label className="label">Nombre</label>
                    <input
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Categoría</label>
                    <select
                      value={categoria}
                      onChange={(e) => setCategoria(e.target.value as CategoriaTarea)}
                      className="input-field"
                    >
                      {CATEGORIAS_TAREA.map((c) => (
                        <option key={c} value={c}>
                          {CATEGORIA_TAREA_LABELS[c]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="label">M.O. / ha</label>
                      <input
                        type="number"
                        step="0.01"
                        value={costoManoObraHa}
                        onChange={(e) => setCostoManoObraHa(e.target.value)}
                        className="input-field font-mono"
                      />
                    </div>
                    <div>
                      <label className="label">Maq. / ha</label>
                      <input
                        type="number"
                        step="0.01"
                        value={costoMaquinariaHa}
                        onChange={(e) => setCostoMaquinariaHa(e.target.value)}
                        className="input-field font-mono"
                      />
                    </div>
                    <div>
                      <label className="label">Contr. / ha</label>
                      <input
                        type="number"
                        step="0.01"
                        value={costoContratistaHa}
                        onChange={(e) => setCostoContratistaHa(e.target.value)}
                        className="input-field font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="label">Notas</label>
                    <textarea
                      value={notas}
                      onChange={(e) => setNotas(e.target.value)}
                      className="input-field min-h-[60px]"
                    />
                  </div>
                </>
              )}

              <p className="text-sm text-gray-400">
                Estado inicial: <span className="text-white">En Plan</span>
                {economiaOn && (
                  <>
                    {' '}
                    · Costo estimado:{' '}
                    <span className="font-mono text-accent">USD {costoPreview.toFixed(2)}</span>
                  </>
                )}
              </p>

              <button
                type="submit"
                disabled={creando || zafrasAbiertas.length === 0}
                className="btn-primary flex items-center gap-2 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {creando ? 'Creando...' : 'Crear tarea'}
              </button>
            </>
          )}
        </form>
      )}

      {mostrarCrear && tipoCrear === 'cañaveral' && (
        <form
          onSubmit={handleCrearCañaveral}
          className="mb-8 space-y-5 rounded-xl border border-accent/30 bg-surface p-6"
        >
          <h2 className="text-lg font-semibold text-white">Nueva tarea de cañaveral</h2>

          <div>
            <label className="label">Cañaveral</label>
            {cañaverales.length === 0 ? (
              <p className="text-sm text-gray-400">
                No hay cañaverales.{' '}
                <Link to={rutas.cañaveralNuevoDirecto(prodId)} className="text-accent hover:underline">
                  Crear cañaveral
                </Link>
              </p>
            ) : (
              <select
                value={cañaveralSeleccionado}
                onChange={(e) => setCañaveralSeleccionado(e.target.value)}
                className="input-field"
                required
              >
                <option value="">Seleccionar cañaveral...</option>
                {cañaverales.map((c) => (
                  <option key={c.id} value={`${c.estId}:${c.loteId}:${c.id}`}>
                    {labelCañaveral(c, c.loteNombre)}
                  </option>
                ))}
              </select>
            )}
          </div>

          {cañaveralSeleccionado && (
            <>
              <div>
                <label className="label">Tipo</label>
                <select
                  value={tipoCañ}
                  onChange={(e) => setTipoCañ(e.target.value as TipoTareaCañaveral)}
                  className="input-field"
                >
                  {TIPOS_TAREA_CAÑAVERAL.map((t) => (
                    <option key={t} value={t}>
                      {TIPO_TAREA_CAÑAVERAL_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Nombre</label>
                <input
                  value={nombreCañ}
                  onChange={(e) => setNombreCañ(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="label">Superficie (ha)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={superficieCañ}
                  onChange={(e) => setSuperficieCañ(e.target.value)}
                  className="input-field font-mono"
                  required
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="label">M.O. / ha</label>
                  <input
                    type="number"
                    step="0.01"
                    value={costoMOCañ}
                    onChange={(e) => setCostoMOCañ(e.target.value)}
                    className="input-field font-mono"
                  />
                </div>
                <div>
                  <label className="label">Maq. / ha</label>
                  <input
                    type="number"
                    step="0.01"
                    value={costoMaqCañ}
                    onChange={(e) => setCostoMaqCañ(e.target.value)}
                    className="input-field font-mono"
                  />
                </div>
                <div>
                  <label className="label">Contr. / ha</label>
                  <input
                    type="number"
                    step="0.01"
                    value={costoContrCañ}
                    onChange={(e) => setCostoContrCañ(e.target.value)}
                    className="input-field font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="label">Notas</label>
                <textarea
                  value={notasCañ}
                  onChange={(e) => setNotasCañ(e.target.value)}
                  className="input-field min-h-[60px]"
                />
              </div>
              {economiaOn && (
                <p className="text-sm text-gray-400">
                  Costo estimado:{' '}
                  <span className="font-mono text-accent">USD {costoPreviewCañ.toFixed(2)}</span>
                </p>
              )}
              <button
                type="submit"
                disabled={creando}
                className="btn-primary flex items-center gap-2 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {creando ? 'Creando...' : 'Crear tarea de cañaveral'}
              </button>
            </>
          )}
        </form>
      )}

      <FiltrosTareasPanel
        filtros={filtros}
        onChange={setFiltros}
        establecimientos={establecimientos}
        lotes={lotes}
        opcionesTipo={
          tab === 'zafra'
            ? CATEGORIAS_TAREA.map((c) => ({ value: c, label: CATEGORIA_TAREA_LABELS[c] }))
            : [
                { value: 'PREPARACION_SUELO', label: 'Preparación de suelo' },
                { value: 'PLANTACION', label: 'Plantación' },
              ]
        }
        labelTipo={tab === 'zafra' ? 'Categoría' : 'Tipo'}
        opcionesEstado={
          tab === 'zafra'
            ? (['EN_PLAN', 'PLAN_APROBADO', 'LABOR_EJECUTADA'] as EstadoTarea[]).map((e) => ({
                value: e,
                label: ESTADO_TAREA_LABELS[e],
              }))
            : undefined
        }
      />

      {tab === 'zafra' && otsEnLista.length > 0 && (
        <div className="mb-4">
          <label className="label">Orden de trabajo</label>
          <select
            value={filtroOtId}
            onChange={(e) => setFiltroOtId(e.target.value)}
            className="input-field max-w-md"
          >
            <option value="">Todas</option>
            {otsEnLista.map((o) => (
              <option key={o.id} value={o.id}>
                {o.codigo} — {o.titulo}
              </option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <LoadingSpinner className="py-20" />
      ) : tab === 'zafra' ? (
        filtradasZafra.length === 0 ? (
          <div className="py-20 text-center">
            <ClipboardList className="mx-auto mb-4 h-16 w-16 text-gray-600" />
            <p className="text-gray-400">No hay tareas de zafra.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtradasZafra.map((t) => (
              <div
                key={t.id}
                className="rounded-xl border border-gray-850 bg-surface p-5 transition-colors hover:border-gray-700"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={rutas.tarea(
                          prodId,
                          t.estId,
                          t.loteId,
                          t.cañaveralId,
                          t.zafraId,
                          t.id
                        )}
                        className="text-lg font-semibold text-white hover:text-accent"
                      >
                        {t.nombre}
                      </Link>
                      <TareaEstadoBadge estado={t.estado} />
                      {t.ordenTrabajoId && (
                        <Link
                          to={rutas.ordenTrabajo(prodId, t.ordenTrabajoId)}
                          className="rounded-full bg-primary/20 px-2 py-0.5 text-xs text-accent hover:bg-primary/30"
                        >
                          OT
                        </Link>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-gray-400">
                      {CATEGORIA_TAREA_LABELS[t.categoria]} · Zafra {t.zafraPeriodo}
                    </p>
                    <p className="text-xs text-gray-500">
                      {t.loteNombre} · {t.cañaveralNombre}
                      {t.responsable ? ` · Resp. ${t.responsable}` : ''}
                    </p>
                  </div>
                  {economiaOn && (
                    <p className="font-mono text-lg text-accent">USD {t.costoTotal.toFixed(2)}</p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {t.estado === 'EN_PLAN' && (
                    <button
                      type="button"
                      disabled={accionando === t.id}
                      onClick={() => handleCambiarEstado(t, 'PLAN_APROBADO')}
                      className="flex items-center gap-1.5 rounded-lg bg-primary/20 px-3 py-1.5 text-xs font-medium text-accent hover:bg-primary/30 disabled:opacity-50"
                    >
                      <CheckCircle className="h-3.5 w-3.5" />
                      Aprobar
                    </button>
                  )}
                  {t.estado === 'PLAN_APROBADO' && (
                    <>
                      <button
                        type="button"
                        disabled={accionando === t.id}
                        onClick={() => handleCambiarEstado(t, 'LABOR_EJECUTADA')}
                        className="flex items-center gap-1.5 rounded-lg bg-success/20 px-3 py-1.5 text-xs font-medium text-success hover:bg-success/30 disabled:opacity-50"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Ejecutar
                      </button>
                      <button
                        type="button"
                        disabled={accionando === t.id}
                        onClick={() => handleCambiarEstado(t, 'EN_PLAN')}
                        className="flex items-center gap-1.5 rounded-lg bg-gray-850 px-3 py-1.5 text-xs font-medium text-gray-400 hover:text-white disabled:opacity-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Volver a plan
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : filtradasCañaveral.length === 0 ? (
        <div className="py-20 text-center">
          <Sprout className="mx-auto mb-4 h-16 w-16 text-gray-600" />
          <p className="text-gray-400">No hay tareas de cañaveral.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtradasCañaveral.map((t) => (
            <Link
              key={t.id}
              to={rutas.tareaCañaveral(prodId, t.estId, t.loteId, t.cañaveralId, t.id)}
              className="block rounded-xl border border-gray-850 bg-surface p-5 transition-colors hover:border-accent/50"
            >
              <p className="font-semibold text-white">{t.nombre}</p>
              <p className="mt-1 text-sm text-gray-400">
                {t.tipo} · {t.cañaveralNombre} · {t.estNombre}
              </p>
              {economiaOn && (
                <p className="mt-2 font-mono text-accent">USD {t.costoTotal.toFixed(2)}</p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};