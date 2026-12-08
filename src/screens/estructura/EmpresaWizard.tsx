import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Compass,
  FileSpreadsheet,
  Sprout,
  Upload,
  Download,
  CheckCircle,
  ArrowRight,
  PartyPopper,
  BookOpen,
  CalendarClock,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { productorService } from '../../services/productorService';
import { establecimientoService } from '../../services/establecimientoService';
import { loteService } from '../../services/loteService';
import { cañaveralService } from '../../services/cañaveralService';
import {
  descargarPlantillaEstructura,
  parsearExcelEstructura,
  validarEmpresaEnEstablecimientos,
  validarEmpresaEnLotes,
  DatosImportacion,
} from '../../lib/importarEstructura';
import {
  descargarPlantillaCañaverales,
  parsearExcelCañaverales,
  DatosImportacionCañaverales,
} from '../../lib/importarCañaverales';
import { lotesParaPlantillaCañaverales } from '../../lib/lotesPlantillaCañaverales';
import { ResumenImportacionPanel } from '../../components/ResumenImportacionPanel';
import type { ResultadoImportacionCañaverales } from '../../lib/ejecutarImportacionCañaverales';
import { ejecutarImportacionCañaverales } from '../../lib/ejecutarImportacionCañaverales';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { EstructuraPageHeader } from '../../components/EstructuraPageHeader';
import { PasoWizard } from '../../components/onboarding/PasoWizard';
import { EsquemaJerarquia } from '../../components/onboarding/EsquemaJerarquia';
import { EsquemaZafras } from '../../components/onboarding/EsquemaZafras';
import { GestionZafraForm } from '../../components/GestionZafraForm';
import { GestionZafraConfig } from '../../types';

export type ModoEmpresaWizard = 'configuracion' | 'guia';

const PASOS_GUIA = [
  { id: 1, titulo: 'Entender', icono: Compass },
  { id: 2, titulo: 'Estructura', icono: FileSpreadsheet },
  { id: 3, titulo: 'Cañaverales', icono: Sprout },
  { id: 4, titulo: 'Listo', icono: CheckCircle },
];

const PASOS_CONFIG = [
  { id: 1, titulo: 'Entender', icono: Compass },
  { id: 2, titulo: 'Estructura', icono: FileSpreadsheet },
  { id: 3, titulo: 'Cañaverales', icono: Sprout },
  { id: 4, titulo: 'Zafras', icono: CalendarClock },
  { id: 5, titulo: 'Listo', icono: CheckCircle },
];

async function importarEstructura(
  uid: string,
  prodId: string,
  datos: DatosImportacion
): Promise<{ establecimientos: number; lotes: number }> {
  const estMap = new Map<string, string>();
  const existentes = await establecimientoService.getEstablecimientos(uid, prodId);
  for (const est of existentes) {
    estMap.set(est.nombre.trim().toLowerCase(), est.id);
  }

  let creadosEst = 0;
    const estZonaMap = new Map<string, string>();

  for (const fila of datos.establecimientos) {
    const key = fila.nombre.trim().toLowerCase();
    estZonaMap.set(key, fila.zona.trim());
    if (estMap.has(key)) continue;
    const est = await establecimientoService.createEstablecimiento(uid, prodId, {
      nombre: fila.nombre.trim(),
      zona: fila.zona.trim(),
      ...(fila.departamento ? { departamento: fila.departamento } : {}),
      ...(fila.provincia ? { provincia: fila.provincia } : {}),
    });
    estMap.set(key, est.id);
    creadosEst++;
  }

  let creadosLotes = 0;
  for (const fila of datos.lotes) {
    const estKey = fila.establecimiento.trim().toLowerCase();
    let estId = estMap.get(estKey);
    if (!estId) {
      const est = await establecimientoService.createEstablecimiento(uid, prodId, {
        nombre: fila.establecimiento.trim(),
        zona: 'Importado',
      });
      estId = est.id;
      estMap.set(estKey, estId);
      estZonaMap.set(estKey, 'Importado');
      creadosEst++;
    }

    const zonaEst = estZonaMap.get(estKey) ?? 'Sin especificar';

    await loteService.createLote(uid, prodId, estId, {
      establecimientoId: estId,
      nombre: fila.nombre.trim(),
      superficieTotalHa: fila.superficieHa,
      regionAgroecologica: fila.regionAgroecologica ?? zonaEst,
      clasificacionSuelo: 'No especificado',
      riegoInstalado: fila.riegoInstalado,
      latitud: 0,
      longitud: 0,
      napaFreatica: 'NO',
      posibilidadRiego: 'NO',
      pluviometro: 'No instalado',
      disponible: true,
    });
    creadosLotes++;
  }

  return { establecimientos: creadosEst, lotes: creadosLotes };
}

const BloqueImportCañaverales: React.FC<{ onImportado: () => void }> = ({ onImportado }) => {
  const { user } = useAuth();
  const { prodId } = useProductor();
  const [importando, setImportando] = useState(false);
  const [leyendo, setLeyendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<DatosImportacionCañaverales | null>(null);
  const [resultado, setResultado] = useState<ResultadoImportacionCañaverales | null>(null);

  const handleArchivo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !prodId) return;
    try {
      setLeyendo(true);
      setError(null);
      setResultado(null);
      const datos = await parsearExcelCañaverales(file);
      setPreview(datos);
      if (datos.filas.length === 0) {
        setError(
          datos.descartadas.length > 0
            ? `Se leyeron filas pero ninguna es válida (${datos.descartadas.length} descartada(s)). Completá variedad, superficie y fecha.`
            : 'No se leyeron filas válidas. Completá al menos variedad, superficie de cultivo y fecha de plantación.'
        );
      }
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorLeerArchivo));
      setPreview(null);
    } finally {
      setLeyendo(false);
      e.target.value = '';
    }
  };

  const confirmar = async () => {
    if (!preview || !user || !prodId || preview.filas.length === 0) return;
    try {
      setImportando(true);
      setError(null);
      const res = await ejecutarImportacionCañaverales(
        user.uid,
        prodId,
        preview,
        { nombre: user.nombre, email: user.email }
      );
      setResultado(res);
      setPreview(null);
      if (res.creados > 0) onImportado();
      if (res.creados === 0) {
        setError(
          'No se creó ningún cañaveral. Revisá el resumen: puede faltar coincidencia de nombres de establecimiento/lote o superarse la superficie legal.'
        );
      }
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCrearCañaveral));
    } finally {
      setImportando(false);
    }
  };

  return (
    <div className="space-y-3">
      {!preview && !resultado && (
        <label
          className={`flex cursor-pointer flex-col items-center gap-3 rounded-xl border border-dashed border-gray-850 px-6 py-8 hover:border-accent/50 ${
            leyendo ? 'pointer-events-none opacity-60' : ''
          }`}
        >
          <Upload className="h-8 w-8 text-accent" />
          <span className="text-sm text-white">
            {leyendo ? 'Leyendo archivo...' : 'Cargar Excel de cañaverales'}
          </span>
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={handleArchivo}
            disabled={leyendo || importando}
            className="hidden"
          />
        </label>
      )}

      {preview && (
        <div className="space-y-3 rounded-lg border border-accent/30 bg-background p-4">
          <ResumenImportacionPanel
            titulo="Vista previa"
            totalLeidas={preview.totalFilasLeidas}
            aceptadas={preview.filas.length}
            descartadas={preview.descartadas}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={confirmar}
              disabled={importando || preview.filas.length === 0}
              className="btn-primary disabled:opacity-50"
            >
              {importando
                ? 'Importando...'
                : `Confirmar (${preview.filas.length} cañaveral${preview.filas.length === 1 ? '' : 'es'})`}
            </button>
            <button
              type="button"
              onClick={() => setPreview(null)}
              disabled={importando}
              className="btn-secondary"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {resultado && (
        <ResumenImportacionPanel
          titulo="Resultado de la importación"
          totalLeidas={resultado.totalFilasLeidas}
          aceptadas={resultado.creados}
          descartadas={resultado.descartadas}
          importados={resultado.importados}
          exito={resultado.creados > 0}
        />
      )}
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
};

const BloqueImportEstructura: React.FC<{
  empresaNombre: string;
  onImportado: () => void;
}> = ({ empresaNombre, onImportado }) => {
  const { user } = useAuth();
  const { prodId } = useProductor();
  const [preview, setPreview] = useState<DatosImportacion | null>(null);
  const [importando, setImportando] = useState(false);
  const [leyendo, setLeyendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const handleArchivo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !prodId) return;
    try {
      setLeyendo(true);
      setError(null);
      const datos = await parsearExcelEstructura(file);
      const advertencias = [
        ...validarEmpresaEnEstablecimientos(datos.establecimientos, empresaNombre),
        ...validarEmpresaEnLotes(datos.lotes, empresaNombre),
      ];
      const next = { ...datos, errores: [...datos.errores, ...advertencias] };
      setPreview(next);
      if (next.establecimientos.length === 0 && next.lotes.length === 0) {
        setError(
          'No se leyeron filas válidas. Revisá que las hojas y columnas coincidan con la plantilla.'
        );
      }
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorLeerArchivo));
      setPreview(null);
    } finally {
      setLeyendo(false);
      e.target.value = '';
    }
  };

  const confirmar = async () => {
    if (!preview || !user || !prodId) return;
    try {
      setImportando(true);
      setError(null);
      const res = await importarEstructura(user.uid, prodId, preview);
      setOk(true);
      setPreview(null);
      onImportado();
      if (res.lotes === 0 && res.establecimientos === 0) {
        setError('No se creó ningún registro. Puede que ya existieran con el mismo nombre.');
        setOk(false);
      }
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorLeerArchivo));
    } finally {
      setImportando(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-400">
        Descargá la plantilla con establecimientos y lotes. Cada lote queda vinculado a esta empresa.
      </p>
      <button
        type="button"
        onClick={() => descargarPlantillaEstructura(empresaNombre)}
        className="inline-flex items-center gap-2 rounded-lg border border-accent/40 px-4 py-2 text-sm text-accent hover:bg-accent/10"
      >
        <Download className="h-4 w-4" />
        Descargar plantilla de estructura
      </button>

      {!ok && !preview && (
        <label
          className={`flex cursor-pointer flex-col items-center gap-3 rounded-xl border border-dashed border-gray-850 px-6 py-8 hover:border-accent/50 ${
            leyendo ? 'pointer-events-none opacity-60' : ''
          }`}
        >
          <Upload className="h-8 w-8 text-accent" />
          <span className="text-sm text-white">
            {leyendo ? 'Leyendo archivo...' : 'Cargar Excel de estructura'}
          </span>
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={handleArchivo}
            disabled={leyendo}
            className="hidden"
          />
        </label>
      )}

      {preview && (
        <div className="space-y-3 rounded-lg border border-accent/30 bg-background p-4">
          <p className="text-sm text-gray-300">
            {preview.establecimientos.length} establecimiento(s) · {preview.lotes.length} lote(s)
          </p>
          {preview.errores.length > 0 && (
            <ul className="list-inside list-disc space-y-1 text-xs text-gray-400">
              {preview.errores.slice(0, 8).map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={confirmar}
              disabled={importando || (preview.establecimientos.length === 0 && preview.lotes.length === 0)}
              className="btn-primary disabled:opacity-50"
            >
              {importando ? 'Importando...' : 'Confirmar'}
            </button>
            <button
              type="button"
              onClick={() => setPreview(null)}
              disabled={importando}
              className="btn-secondary"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {ok && (
        <p className="flex items-center gap-2 text-sm text-success">
          <CheckCircle className="h-4 w-4" />
          Estructura importada correctamente
        </p>
      )}
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
};

interface EmpresaWizardProps {
  modo: ModoEmpresaWizard;
}

export const EmpresaWizard: React.FC<EmpresaWizardProps> = ({ modo }) => {
  const esGuia = modo === 'guia';
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor, reload } = useProductor();
  const [paso, setPaso] = useState(1);
  const [tieneLotes, setTieneLotes] = useState(false);
  const [tieneCañaverales, setTieneCañaverales] = useState(false);
  const [finalizando, setFinalizando] = useState(false);
  const [descargandoPlantilla, setDescargandoPlantilla] = useState(false);

  const empresaNombre = productor?.nombre ?? mensajes.empresa.fallbackNombre;
  const g = mensajes.empresa.guia;
  const pasos = esGuia ? PASOS_GUIA : PASOS_CONFIG;
  const pasoFinal = pasos.length;

  const verificarProgreso = async () => {
    if (!user || !prodId) return;
    const ests = await establecimientoService.getEstablecimientos(user.uid, prodId);
    let lotes = 0;
    let canas = 0;
    for (const est of ests) {
      const ls = await loteService.getLotesByEstablecimiento(user.uid, prodId, est.id);
      lotes += ls.length;
      for (const l of ls) {
        const cs = await cañaveralService.getCañaverales(user.uid, prodId, est.id, l.id);
        canas += cs.length;
      }
    }
    setTieneLotes(lotes > 0);
    setTieneCañaverales(canas > 0);
  };

  useEffect(() => {
    verificarProgreso();
  }, [user, prodId, paso]);

  const finalizar = async () => {
    if (!user || !prodId) return;
    try {
      setFinalizando(true);
      await productorService.updateProductor(user.uid, prodId, { onboardingCompleto: true });
      await reload();
    } finally {
      setFinalizando(false);
    }
  };

  if (loadingProductor) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;
  if (!esGuia && productor?.onboardingCompleto) {
    return <Navigate to={rutas.productorEstructura(prodId)} replace />;
  }

  const puedeContinuarPaso2 = esGuia || tieneLotes;
  const puedeContinuarPaso3 = esGuia || tieneCañaverales;

  return (
    <div className="animate-fade-in">
      {esGuia ? (
        <EstructuraPageHeader
          titulo={g.titulo}
          subtitulo={g.subtitulo}
          icono={BookOpen}
          volverTo={rutas.productorEstructura(prodId)}
          volverLabel={g.volverEstructura}
        />
      ) : null}

      <div
        className={`mb-6 rounded-xl border px-4 py-3 ${
          esGuia
            ? 'border-primary/30 bg-primary/5'
            : 'border-accent/20 bg-accent/5'
        }`}
      >
        <p className={`text-sm font-medium ${esGuia ? 'text-white' : 'text-accent'}`}>
          {esGuia ? g.banner(empresaNombre) : mensajes.empresa.configurando(empresaNombre)}
        </p>
        <p className="text-xs text-gray-400">
          {esGuia
            ? g.bannerDesc
            : 'Seguí los pasos para dejar tu empresa lista. Todo queda bajo esta empresa.'}
        </p>
      </div>

      <PasoWizard
        pasos={pasos}
        pasoActual={paso}
        onSeleccionarPaso={esGuia ? setPaso : undefined}
      />

      {paso === 1 && (
        <div className="space-y-6">
          <EsquemaJerarquia />
          <EsquemaZafras prodId={prodId} mostrarLinkGestion={esGuia} />
          <button
            type="button"
            onClick={() => setPaso(2)}
            className="btn-primary inline-flex items-center gap-2"
          >
            Continuar
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {paso === 2 && (
        <div className="rounded-xl border border-gray-850 bg-surface p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">
            {esGuia ? 'Establecimientos y lotes' : 'Paso 2: Cargar establecimientos y lotes'}
          </h2>
          <p className="mb-4 text-sm text-gray-400">
            En el Excel, la <strong className="text-gray-300">superficie del lote es la legal o
            catastral</strong> (padrón/título). La superficie de cultivo se carga en el paso de
            cañaverales. Definir bien las ha legales evita errores después.
          </p>
          {esGuia && (
            <p className="mb-4 text-sm text-gray-400">{g.pasoEstructuraOpcional}</p>
          )}
          <BloqueImportEstructura empresaNombre={empresaNombre} onImportado={verificarProgreso} />
          {esGuia && prodId && (
            <p className="mt-4 text-sm text-gray-500">
              También podés usar la{' '}
              <Link to={rutas.importarEstructura(prodId)} className="text-accent hover:underline">
                pantalla completa de importación
              </Link>
              .
            </p>
          )}
          <div className="mt-6 flex gap-3">
            <button type="button" onClick={() => setPaso(1)} className="btn-secondary">
              Atrás
            </button>
            <button
              type="button"
              onClick={() => setPaso(3)}
              disabled={!puedeContinuarPaso2}
              className="btn-primary inline-flex items-center gap-2 disabled:opacity-50"
            >
              Continuar
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          {!esGuia && !tieneLotes && (
            <p className="mt-2 text-xs text-gray-500">Importá al menos un lote para continuar.</p>
          )}
        </div>
      )}

      {paso === 3 && (
        <div className="space-y-6">
          <div className="rounded-xl border border-gray-850 bg-surface p-6">
            <h2 className="mb-2 text-lg font-semibold text-white">
              {esGuia ? 'Cañaverales' : 'Paso 3: Cargar cañaverales'}
            </h2>
            <p className="mb-4 text-sm text-gray-400">
              Por cada lote podés cargar varios cañaverales activos. El nombre del cañaveral es
              opcional (si falta, se arma con lote + variedad + año). La suma de ha de cultivo no
              puede superar la superficie legal del lote. Se crea una tarea de plantación
              automática; el costo USD/ha es opcional.
            </p>
            {esGuia && (
              <p className="mb-4 text-sm text-gray-500">{g.pasoCañaveralesOpcional}</p>
            )}
            <button
              type="button"
              disabled={descargandoPlantilla || !user || !prodId}
              onClick={async () => {
                if (!user || !prodId) return;
                try {
                  setDescargandoPlantilla(true);
                  const filas = await lotesParaPlantillaCañaverales(user.uid, prodId);
                  descargarPlantillaCañaverales(filas, empresaNombre);
                } finally {
                  setDescargandoPlantilla(false);
                }
              }}
              className="mb-4 inline-flex items-center gap-2 rounded-lg border border-accent/40 px-4 py-2 text-sm text-accent hover:bg-accent/10 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {descargandoPlantilla ? 'Preparando...' : 'Descargar plantilla con mis lotes'}
            </button>
            <BloqueImportCañaverales onImportado={verificarProgreso} />
            {esGuia && prodId && (
              <p className="mt-4 text-sm text-gray-500">
                También podés usar la{' '}
                <Link
                  to={rutas.importarCañaverales(prodId)}
                  className="text-accent hover:underline"
                >
                  pantalla completa de importación
                </Link>
                .
              </p>
            )}
          </div>

          <div className="flex gap-3">
            <button type="button" onClick={() => setPaso(2)} className="btn-secondary">
              Atrás
            </button>
            <button
              type="button"
              onClick={() => {
                verificarProgreso();
                setPaso(esGuia ? pasoFinal : 4);
              }}
              disabled={!puedeContinuarPaso3}
              className="btn-primary inline-flex items-center gap-2 disabled:opacity-50"
            >
              Continuar
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          {!esGuia && !tieneCañaverales && (
            <p className="text-xs text-gray-500">
              Importá al menos un cañaveral para continuar.{' '}
              <button
                type="button"
                onClick={() => verificarProgreso()}
                className="text-accent hover:underline"
              >
                Verificar de nuevo
              </button>
            </p>
          )}
        </div>
      )}

      {!esGuia && paso === 4 && (
        <div className="rounded-xl border border-gray-850 bg-surface p-6">
          <h2 className="mb-2 text-lg font-semibold text-white">Paso 4: Gestión de zafras</h2>
          <p className="mb-6 text-sm text-gray-400">{mensajes.gestionZafra.subtitulo}</p>
          <GestionZafraForm
            productor={productor}
            compact
            onSave={async (config: GestionZafraConfig) => {
              if (!user || !prodId) return;
              await productorService.updateProductor(user.uid, prodId, { gestionZafra: config });
              await reload();
            }}
          />
          <div className="mt-6 flex gap-3">
            <button type="button" onClick={() => setPaso(3)} className="btn-secondary">
              Atrás
            </button>
            <button
              type="button"
              onClick={() => setPaso(pasoFinal)}
              className="btn-primary inline-flex items-center gap-2"
            >
              Continuar
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {paso === pasoFinal && (
        <div className="rounded-xl border border-success/30 bg-success/5 p-8 text-center">
          <PartyPopper className="mx-auto mb-4 h-12 w-12 text-success" />
          <h2 className="mb-2 text-xl font-bold text-white">
            {esGuia ? g.finTitulo : '¡Listo!'}
          </h2>
          <p className="mb-6 text-gray-400">
            {esGuia ? (
              g.finDesc
            ) : (
              <>
                Tu empresa <strong className="text-white">{empresaNombre}</strong> ya tiene
                estructura y cañaverales cargados. Ahora podés gestionar zafras y tareas.
              </>
            )}
          </p>
          {esGuia ? (
            <Link
              to={rutas.productorEstructura(prodId)}
              className="btn-primary inline-flex items-center gap-2"
            >
              {g.volverEstructura}
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={async () => {
                await finalizar();
                window.location.href = rutas.productorEstructura(prodId);
              }}
              disabled={finalizando}
              className="btn-primary inline-flex items-center gap-2 disabled:opacity-50"
            >
              {finalizando ? 'Guardando...' : 'Ir a la estructura'}
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};