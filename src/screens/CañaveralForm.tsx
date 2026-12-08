import React, { useCallback, useEffect, useState } from 'react';
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import { ArrowLeft, Sprout, Plus, CheckCircle } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';
import { useAuth } from '../hooks/useAuth';
import { useProductor } from '../contexts/ProductorContext';
import { useEstructuraParams } from '../hooks/useEstructuraParams';
import { cañaveralService } from '../services/cañaveralService';
import { loteService } from '../services/loteService';
import { zafraService } from '../services/zafraService';
import { estructuraService, LoteConEstablecimiento } from '../services/estructuraService';

import { validarNuevaSuperficieCañaveral } from '../lib/superficieLote';
import { rutas } from '../lib/rutas';
import { mensajeError, mensajes } from '../lib/mensajes';
import { GeoJSONPolygon, Lote, CañaveralMVP } from '../types';
import {
  EDAD_CAÑAVERAL_LABELS,
  ciclosPreviosDesdePlantacion,
  resolverCiclosPrevios,
} from '../lib/edadCañaveral';
import { nombreCañaveralSugerido } from '../lib/nombreCañaveral';
import { dateFromISO } from '../lib/fechaLocal';
import { getPeriodoZafraActual } from '../lib/periodoZafra';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { VistaSuperposicionLote } from '../components/VistaSuperposicionLote';
import { CargadorPoligono } from '../components/CargadorPoligono';

export const CañaveralForm: React.FC = () => {
  const { estId, loteId, cañaveralId } = useEstructuraParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const esEdicion = Boolean(cañaveralId && location.pathname.endsWith('/editar'));
  // Nuevo desde lista: sin params en path. Nuevo desde lote: ?est=&lote=
  const estFromQuery = searchParams.get('est') ?? undefined;
  const loteFromQuery = searchParams.get('lote') ?? undefined;
  const estIdRuta = estId ?? estFromQuery;
  const loteIdRuta = loteId ?? loteFromQuery;
  const esModoDirecto = !esEdicion && !(estIdRuta && loteIdRuta);
  const { user } = useAuth();
  const { prodId, loading: loadingProductor } = useProductor();
  const navigate = useNavigate();

  const [lotesDisponibles, setLotesDisponibles] = useState<LoteConEstablecimiento[]>([]);
  const [loteKey, setLoteKey] = useState(
    estFromQuery && loteFromQuery ? `${estFromQuery}:${loteFromQuery}` : ''
  );
  const [lote, setLote] = useState<Lote | null>(null);
  const [cañaveralesExistentes, setCañaveralesExistentes] = useState<CañaveralMVP[]>([]);
  const [nombre, setNombre] = useState('');
  const [variedad, setVariedad] = useState('');
  /** En alta: ciclos previos según plantación. En edición: cerradas en app. */
  const [ciclosPrevios, setCiclosPrevios] = useState(0);
  const [zafrasCerradasApp, setZafrasCerradasApp] = useState(0);
  const [superficieHa, setSuperficieHa] = useState('');
  const [fechaPlantacion, setFechaPlantacion] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [fechaDescepe, setFechaDescepe] = useState('');
  const [poligono, setPoligono] = useState<GeoJSONPolygon | undefined>();
  const [cargandoLote, setCargandoLote] = useState(true);
  const [cargandoEdicion, setCargandoEdicion] = useState(esEdicion);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creado, setCreado] = useState<{ id: string; nombre: string } | null>(null);

  const estIdEfectivo = esModoDirecto
    ? lotesDisponibles.find((l) => `${l.establecimientoId}:${l.id}` === loteKey)?.establecimientoId
    : estIdRuta;
  const loteIdEfectivo = esModoDirecto
    ? lotesDisponibles.find((l) => `${l.establecimientoId}:${l.id}` === loteKey)?.id
    : loteIdRuta;

  const resetCampos = useCallback(() => {
    setNombre('');
    setVariedad('');
    setSuperficieHa('');
    setFechaPlantacion(new Date().toISOString().split('T')[0]);
    setFechaDescepe('');
    setPoligono(undefined);
    setError(null);
  }, []);

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId) return;

      if (esModoDirecto) {
        try {
          setCargandoLote(true);
          setError(null);
          const lotes = await estructuraService.getLotesConEstablecimiento(user.uid, prodId);
          setLotesDisponibles(lotes);
          if (lotes.length === 1) {
            setLoteKey(`${lotes[0].establecimientoId}:${lotes[0].id}`);
          }
        } catch (err) {
          setError(mensajeError(err, mensajes.pantallas.errorCargarCañaveral));
        } finally {
          setCargandoLote(false);
        }
        return;
      }

      if (!estIdRuta || !loteIdRuta) {
        setError('Falta la ubicación del cañaveral (establecimiento o lote).');
        setCargandoLote(false);
        setCargandoEdicion(false);
        return;
      }

      try {
        setCargandoLote(true);
        setError(null);
        const [loteData, cañaveralesData] = await Promise.all([
          loteService.getLote(user.uid, prodId, estIdRuta, loteIdRuta),
          cañaveralService.getCañaverales(user.uid, prodId, estIdRuta, loteIdRuta),
        ]);

        if (!loteData) {
          setError('Lote no encontrado.');
          return;
        }

        setLote(loteData);
        setCañaveralesExistentes(cañaveralesData);

        if (esEdicion && cañaveralId) {
          // Preferir get directo (más confiable que buscar en la lista)
          const existente =
            (await cañaveralService.getCañaveral(
              user.uid,
              prodId,
              estIdRuta,
              loteIdRuta,
              cañaveralId
            )) ?? cañaveralesData.find((c) => c.id === cañaveralId);

          if (!existente) {
            setError('Cañaveral no encontrado. Volvé a la lista e intentá de nuevo.');
            return;
          }
          setNombre(existente.nombre);
          setVariedad(existente.variedad);
          const cerradas = await zafraService.contarZafrasCerradas(
            user.uid,
            prodId,
            estIdRuta,
            loteIdRuta,
            cañaveralId
          );
          setZafrasCerradasApp(cerradas);
          setCiclosPrevios(resolverCiclosPrevios(existente, cerradas));
          setSuperficieHa(String(existente.superficieHa));
          const fp = existente.fechaPlantacion.toDate();
          setFechaPlantacion(
            `${fp.getFullYear()}-${String(fp.getMonth() + 1).padStart(2, '0')}-${String(fp.getDate()).padStart(2, '0')}`
          );
          if (existente.fechaDescepe) {
            const fd = existente.fechaDescepe.toDate();
            setFechaDescepe(
              `${fd.getFullYear()}-${String(fd.getMonth() + 1).padStart(2, '0')}-${String(fd.getDate()).padStart(2, '0')}`
            );
          } else {
            setFechaDescepe('');
          }
          setPoligono(existente.poligono);
        }
      } catch (err) {
        setError(mensajeError(err, mensajes.pantallas.errorCargarCañaveral));
      } finally {
        setCargandoLote(false);
        setCargandoEdicion(false);
      }
    };
    load();
  }, [user, prodId, estIdRuta, loteIdRuta, esEdicion, cañaveralId, esModoDirecto]);

  useEffect(() => {
    const loadLoteSeleccionado = async () => {
      if (!esModoDirecto || !user || !prodId || !estIdEfectivo || !loteIdEfectivo) {
        if (esModoDirecto) setLote(null);
        return;
      }
      try {
        setCargandoLote(true);
        const [loteData, cañaveralesData] = await Promise.all([
          loteService.getLote(user.uid, prodId, estIdEfectivo, loteIdEfectivo),
          cañaveralService.getCañaverales(user.uid, prodId, estIdEfectivo, loteIdEfectivo),
        ]);
        setLote(loteData);
        setCañaveralesExistentes(cañaveralesData);
      } finally {
        setCargandoLote(false);
      }
    };
    loadLoteSeleccionado();
  }, [esModoDirecto, user, prodId, estIdEfectivo, loteIdEfectivo]);

  useEffect(() => {
    if (esEdicion || !fechaPlantacion) return;
    try {
      setCiclosPrevios(ciclosPreviosDesdePlantacion(dateFromISO(fechaPlantacion)));
      setZafrasCerradasApp(0);
    } catch {
      setCiclosPrevios(0);
      setZafrasCerradasApp(0);
    }
  }, [fechaPlantacion, esEdicion]);

  /** Nombre operativo derivado (no editable): lote · variedad · año */
  useEffect(() => {
    if (!lote) return;
    const derivado = nombreCañaveralSugerido(
      lote.nombre,
      variedad || 'Caña',
      fechaPlantacion || ''
    );
    setNombre(derivado);
  }, [lote, variedad, fechaPlantacion]);

  const edadOperativa = cañaveralService.edadOperativa(ciclosPrevios, zafrasCerradasApp);
  const periodoActual = getPeriodoZafraActual();
  const superficieNum = parseFloat(superficieHa);
  const validacion =
    lote && !isNaN(superficieNum) && superficieNum > 0
      ? validarNuevaSuperficieCañaveral(
          lote.superficieTotalHa,
          cañaveralesExistentes,
          superficieNum,
          esEdicion ? cañaveralId : undefined
        )
      : null;

  const cañaveralesPreview: CañaveralMVP[] = (() => {
    if (esEdicion && cañaveralId) {
      return cañaveralesExistentes.map((c) =>
        c.id === cañaveralId
          ? {
              ...c,
              nombre: nombre || c.nombre,
              variedad: variedad || c.variedad,
              superficieHa: isNaN(superficieNum) ? c.superficieHa : superficieNum,
              poligono: poligono ?? c.poligono,
            }
          : c
      );
    }
    if (poligono && loteIdEfectivo) {
      return [
        ...cañaveralesExistentes,
        {
          id: 'preview',
          loteId: loteIdEfectivo,
          nombre: nombre || 'Nuevo cañaveral',
          variedad: variedad || '—',
          edad: edadOperativa,
          superficieHa: isNaN(superficieNum) ? 0 : superficieNum,
          fechaPlantacion: Timestamp.now(),
          poligono,
          createdAt: Timestamp.now(),
        },
      ];
    }
    return cañaveralesExistentes;
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !prodId || !estIdEfectivo || !loteIdEfectivo || !lote) return;

    const superficie = parseFloat(superficieHa);
    if (isNaN(superficie) || superficie <= 0) {
      setError(mensajes.validacion.superficieInvalida);
      return;
    }

    const { valido, libreDisponible } = validarNuevaSuperficieCañaveral(
      lote.superficieTotalHa,
      cañaveralesExistentes,
      superficie,
      esEdicion ? cañaveralId : undefined
    );
    if (!valido) {
      setError(
        mensajes.negocio.superficieExcedeLote(
          lote.superficieTotalHa - libreDisponible + superficie,
          lote.superficieTotalHa
        )
      );
      return;
    }

    const fechaPlantacionDate = dateFromISO(fechaPlantacion);
    const fechaDescepeDate = fechaDescepe ? dateFromISO(fechaDescepe) : null;

    try {
      const previosAlta = esEdicion
        ? ciclosPrevios
        : ciclosPreviosDesdePlantacion(fechaPlantacionDate);
      cañaveralService.validarEdadYPlantacion(
        fechaPlantacionDate,
        esEdicion
          ? cañaveralService.edadOperativa(previosAlta, zafrasCerradasApp)
          : cañaveralService.edadOperativa(previosAlta, 0),
        previosAlta,
        esEdicion ? zafrasCerradasApp : 0,
        {
          exigirCoherenciaPlantacion: !esEdicion,
          fechaDescepe: fechaDescepeDate,
        }
      );
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCrearCañaveral));
      return;
    }

    try {
      setSaving(true);
      setError(null);

      if (esEdicion && cañaveralId) {
        await cañaveralService.updateCañaveral(
          user.uid,
          prodId,
          estIdEfectivo,
          loteIdEfectivo,
          cañaveralId,
          {
            nombre,
            variedad,
            superficieHa: superficie,
            fechaPlantacion: Timestamp.fromDate(fechaPlantacionDate),
            fechaDescepe: fechaDescepeDate ? Timestamp.fromDate(fechaDescepeDate) : null,
            poligono,
          },
          { nombre: user.nombre, email: user.email }
        );
        navigate(rutas.cañaveral(prodId, estIdEfectivo, loteIdEfectivo, cañaveralId));
      } else {
        const cañaveral = await cañaveralService.createCañaveral(
          user.uid,
          prodId,
          estIdEfectivo,
          loteIdEfectivo,
          {
            nombre,
            variedad,
            superficieHa: superficie,
            fechaPlantacion: Timestamp.fromDate(fechaPlantacionDate),
            fechaDescepe: fechaDescepeDate ? Timestamp.fromDate(fechaDescepeDate) : null,
            poligono,
            ciclosPrevios: ciclosPreviosDesdePlantacion(fechaPlantacionDate),
          },
          { nombre: user.nombre, email: user.email }
        );
        if (esModoDirecto) {
          setCreado({ id: cañaveral.id, nombre: cañaveral.nombre });
        } else {
          navigate(rutas.cañaveral(prodId, estIdEfectivo, loteIdEfectivo, cañaveral.id));
        }
      }
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCrearCañaveral));
    } finally {
      setSaving(false);
    }
  };

  if (loadingProductor || cargandoEdicion) {
    return <LoadingSpinner className="py-20" />;
  }

  if (!prodId) {
    return <Navigate to={rutas.productores()} replace />;
  }

  const volverUrl = esModoDirecto
    ? rutas.cañaveralesLista(prodId)
    : rutas.lote(prodId, estId!, loteId!);

  if (esModoDirecto && !cargandoLote && lotesDisponibles.length === 0) {
    return (
      <div className="animate-fade-in py-20 text-center">
        <p className="mb-4 text-gray-400">{mensajes.cañaveral.sinLotes}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link to={rutas.loteNuevo(prodId)} className="btn-primary">
            Crear lote
          </Link>
          <Link to={rutas.importarEstructura(prodId)} className="btn-secondary">
            Importar estructura
          </Link>
        </div>
      </div>
    );
  }

  if (creado && estIdEfectivo && loteIdEfectivo) {
    return (
      <div className="animate-fade-in py-20 text-center">
        <CheckCircle className="mx-auto mb-4 h-16 w-16 text-success" />
        <h2 className="mb-2 text-xl font-bold text-white">{mensajes.cañaveral.creadoTitulo}</h2>
        <p className="mb-6 text-gray-400">
          {mensajes.cañaveral.creadoDesc(creado.nombre)}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setCreado(null);
              resetCampos();
            }}
            className="btn-primary inline-flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            {mensajes.cañaveral.crearOtro}
          </button>
          <Link
            to={rutas.cañaveral(prodId, estIdEfectivo, loteIdEfectivo, creado.id)}
            className="btn-secondary"
          >
            Ver cañaveral
          </Link>
          <Link to={rutas.cañaveralesLista(prodId)} className="btn-secondary">
            Ir a la lista
          </Link>
        </div>
      </div>
    );
  }

  if (!esModoDirecto && !lote) {
    return (
      <div className="py-20 text-center">
        <p className="text-gray-400">Lote no encontrado.</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <Link
        to={volverUrl}
        className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        {esModoDirecto ? 'Volver a cañaverales' : 'Volver al lote'}
      </Link>

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">
          {esEdicion ? 'Editar cañaveral' : 'Nuevo cañaveral'}
        </h1>
        {lote && (
          <p className="mt-2 text-gray-400">
            En <strong className="text-gray-300">{lote.nombre}</strong> (
            {lote.superficieTotalHa.toFixed(2)} ha).
            {esEdicion
              ? ' Actualizá datos, polígono KMZ/GeoJSON o superficie.'
              : ' La suma de cañaverales no puede superar la superficie del lote.'}
          </p>
        )}
      </div>

      {esModoDirecto && (
        <div className="mb-6 max-w-lg">
          <label htmlFor="lote-select" className="label">
            Lote
          </label>
          <select
            id="lote-select"
            value={loteKey}
            onChange={(e) => setLoteKey(e.target.value)}
            className="input-field"
            required
          >
            <option value="">Seleccionar lote...</option>
            {lotesDisponibles.map((l) => (
              <option key={l.id} value={`${l.establecimientoId}:${l.id}`}>
                {l.nombre} · {l.estNombre} · {l.libreHa.toFixed(1)} ha libres
              </option>
            ))}
          </select>
        </div>
      )}

      {cargandoLote && esModoDirecto && loteKey ? (
        <LoadingSpinner className="py-12" />
      ) : lote ? (
        <>
          <div className="mb-8">
            <VistaSuperposicionLote
              loteNombre={lote.nombre}
              superficieTotalHa={lote.superficieTotalHa}
              poligonoLote={lote.poligono}
              cañaverales={cañaveralesPreview}
              latitud={lote.latitud}
              longitud={lote.longitud}
              height="280px"
              compact
              mostrarCompartir={false}
            />
          </div>

          <form onSubmit={handleSubmit} className="max-w-lg space-y-6">
            <div className="space-y-5 rounded-xl border border-gray-850 bg-surface p-6">
              <div>
                <label htmlFor="variedad" className="label">
                  Variedad
                </label>
                <input
                  id="variedad"
                  type="text"
                  value={variedad}
                  onChange={(e) => setVariedad(e.target.value)}
                  className="input-field"
                  placeholder="Ej. LCP 85-384"
                  required
                />
              </div>

              <div>
                <label className="label">Identificador (automático)</label>
                <div className="input-field bg-gray-850/50 text-white">
                  {nombre || 'Se arma con lote · variedad · año de plantación'}
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  No se edita a mano: evita confusiones al elegir cañaverales y zafras en tareas.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label className="label">Edad (automática)</label>
                  <div className="input-field flex items-center justify-between bg-gray-850/50 text-white">
                    <span>{EDAD_CAÑAVERAL_LABELS[edadOperativa]}</span>
                    <span className="text-xs text-gray-500">
                      {esEdicion
                        ? `${ciclosPrevios} previos + ${zafrasCerradasApp} en app`
                        : ciclosPrevios > 0
                          ? `${ciclosPrevios} ciclo${ciclosPrevios === 1 ? '' : 's'} previo${ciclosPrevios === 1 ? '' : 's'}`
                          : 'Planta (ciclo actual)'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    {esEdicion
                      ? `Se actualiza al cerrar cada zafra · período ${periodoActual}`
                      : ciclosPrevios > 0
                        ? `Según plantación vs período ${periodoActual}. La primera zafra en Cana-Data arranca en esta edad.`
                        : `Plantación del período actual · avanza al cerrar cada zafra`}
                  </p>
                </div>

                <div>
                  <label htmlFor="superficie" className="label">
                    Superficie (ha)
                  </label>
                  <input
                    id="superficie"
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={validacion ? validacion.libreDisponible + 0.001 : undefined}
                    value={superficieHa}
                    onChange={(e) => setSuperficieHa(e.target.value)}
                    className="input-field font-mono"
                    required
                  />
                  {validacion && (
                    <p
                      className={`mt-1 text-xs ${
                        validacion.valido ? 'text-gray-400' : 'text-danger'
                      }`}
                    >
                      Disponible en el lote: {validacion.libreDisponible.toFixed(2)} ha
                      {!validacion.valido && ' · Supera el límite'}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label htmlFor="fechaPlantacion" className="label">
                    Fecha de plantación
                  </label>
                  <input
                    id="fechaPlantacion"
                    type="date"
                    value={fechaPlantacion}
                    onChange={(e) => setFechaPlantacion(e.target.value)}
                    className="input-field"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="fechaDescepe" className="label">
                    Fecha de descepe (opcional)
                  </label>
                  <input
                    id="fechaDescepe"
                    type="date"
                    value={fechaDescepe}
                    onChange={(e) => setFechaDescepe(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>

              <CargadorPoligono
                label="Mapa del cañaveral"
                ayuda="Contorno del bloque de caña. GeoJSON, KMZ o KML. Se superpone al lote en el mapa."
                poligono={poligono}
                onChange={setPoligono}
                tipoCapa="CAÑAVERAL"
                nombreCapa={nombre || 'Cañaveral'}
                heightMapa="240px"
              />
            </div>

            {error && <p className="text-sm text-danger">{error}</p>}

            <button
              type="submit"
              disabled={saving || (validacion !== null && !validacion.valido)}
              className="btn-primary flex items-center gap-2 disabled:opacity-50"
            >
              <Sprout className="h-4 w-4" />
              {saving ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Crear cañaveral'}
            </button>
          </form>
        </>
      ) : esModoDirecto ? (
        <p className="text-sm text-gray-400">{mensajes.cañaveral.seleccionarLote}</p>
      ) : null}
    </div>
  );
};