import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Upload, Download, FileSpreadsheet } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { ejecutarImportacionCañaverales } from '../../lib/ejecutarImportacionCañaverales';
import {
  descargarPlantillaCañaverales,
  parsearExcelCañaverales,
  DatosImportacionCañaverales,
  FilaCañaveral,
  LotePlantillaCañaveral,
} from '../../lib/importarCañaverales';
import { lotesParaPlantillaCañaverales } from '../../lib/lotesPlantillaCañaverales';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { EstructuraPageHeader } from '../../components/EstructuraPageHeader';
import { ResumenImportacionPanel } from '../../components/ResumenImportacionPanel';
import { PanelEstadoLotesImportacion } from '../../components/PanelEstadoLotesImportacion';

import type { ResultadoImportacionCañaverales } from '../../lib/ejecutarImportacionCañaverales';

export const ImportarCañaverales: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const [importando, setImportando] = useState(false);
  const [leyendo, setLeyendo] = useState(false);
  const [descargando, setDescargando] = useState(false);
  const [cargandoLotes, setCargandoLotes] = useState(true);
  const [lotesEstado, setLotesEstado] = useState<LotePlantillaCañaveral[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<DatosImportacionCañaverales | null>(null);
  const [resultado, setResultado] = useState<ResultadoImportacionCañaverales | null>(null);

  const empresaNombre = productor?.nombre ?? mensajes.empresa.fallbackNombre;

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId) return;
      try {
        setCargandoLotes(true);
        setLotesEstado(await lotesParaPlantillaCañaverales(user.uid, prodId));
      } catch (err) {
        setError(mensajeError(err, mensajes.generico.errorCargar));
      } finally {
        setCargandoLotes(false);
      }
    };
    load();
  }, [user, prodId]);

  const handleDescargarPlantilla = async () => {
    if (!user || !prodId) return;
    try {
      setDescargando(true);
      const lotes =
        lotesEstado.length > 0
          ? lotesEstado
          : await lotesParaPlantillaCañaverales(user.uid, prodId);
      descargarPlantillaCañaverales(lotes, empresaNombre);
    } catch (err) {
      setError(mensajeError(err, mensajes.generico.errorCargar));
    } finally {
      setDescargando(false);
    }
  };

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
            ? `Se leyeron ${datos.totalFilasLeidas} fila(s) pero ninguna es válida. Revisá las advertencias abajo.`
            : 'No se leyeron filas válidas. Completá variedad, superficie de cultivo y fecha de plantación (las filas vacías de la plantilla se ignoran).'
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

  const handleConfirmar = async () => {
    if (!preview || !user || !prodId) return;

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
      setLotesEstado(await lotesParaPlantillaCañaverales(user.uid, prodId));
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCrearCañaveral));
    } finally {
      setImportando(false);
    }
  };

  if (loadingProductor) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  return (
    <div className="animate-fade-in">
      <EstructuraPageHeader
        titulo="Importar cañaverales"
        subtitulo={`${empresaNombre} · Carga masiva desde Excel`}
        icono={FileSpreadsheet}
        volverTo={rutas.productorEstructura(prodId)}
        volverLabel={mensajes.empresa.volverEmpresa}
      />

      <div className="max-w-3xl space-y-6">
        {cargandoLotes ? (
          <LoadingSpinner className="py-8" />
        ) : (
          <PanelEstadoLotesImportacion lotes={lotesEstado} />
        )}

        <div className="rounded-xl border border-gray-850 bg-surface p-6">
          <h2 className="mb-3 text-lg font-semibold text-white">Formato del archivo</h2>
          <p className="mb-4 text-sm text-gray-400">
            Columnas: nombre de establecimiento y de lote, nombre de cañaveral (opcional: si va vacío
            se completa con lote + variedad + año), variedad, superficie de cultivo, fecha de
            plantación y costo de plantación USD/ha (opcional). Solo caña activa; la edad se calcula
            sola. La plantilla trae tus lotes y la hoja <strong className="text-gray-300">Estado lotes</strong>.
          </p>
          <button
            type="button"
            onClick={handleDescargarPlantilla}
            disabled={descargando || cargandoLotes}
            className="inline-flex items-center gap-2 rounded-lg border border-accent/40 px-4 py-2 text-sm text-accent transition-colors hover:bg-accent/10 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {descargando ? 'Preparando plantilla...' : 'Descargar plantilla con mis lotes'}
          </button>
        </div>

        {!preview && !resultado && (
          <label
            className={`flex cursor-pointer flex-col items-center gap-4 rounded-xl border border-dashed border-gray-850 bg-background px-6 py-10 transition-colors hover:border-accent/50 ${
              leyendo ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            {leyendo ? (
              <LoadingSpinner className="py-2" />
            ) : (
              <Upload className="h-10 w-10 text-accent" />
            )}
            <div className="text-center">
              <p className="font-medium text-white">
                {leyendo ? 'Leyendo archivo...' : 'Seleccionar archivo .xlsx'}
              </p>
              <p className="mt-1 text-sm text-gray-400">Vista previa antes de importar</p>
            </div>
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={handleArchivo}
              disabled={leyendo}
              className="hidden"
            />
          </label>
        )}

        {error && <p className="text-sm text-danger">{error}</p>}

        {preview && (
          <div className="space-y-4">
            <ResumenImportacionPanel
              titulo="Vista previa del archivo"
              totalLeidas={preview.totalFilasLeidas}
              aceptadas={preview.filas.length}
              descartadas={preview.descartadas}
            />

            {preview.filas.length > 0 && (
              <div className="overflow-x-auto rounded-lg border border-gray-850">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-850/50 text-gray-400">
                    <tr>
                      <th className="px-4 py-2">Fila</th>
                      <th className="px-4 py-2">Establecimiento</th>
                      <th className="px-4 py-2">Lote</th>
                      <th className="px-4 py-2">Cañaveral</th>
                      <th className="px-4 py-2">Ha</th>
                      <th className="px-4 py-2">Plantación</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.filas.slice(0, 15).map((f: FilaCañaveral) => (
                      <tr key={f.filaExcel} className="border-t border-gray-850">
                        <td className="px-4 py-2 font-mono text-gray-500">{f.filaExcel}</td>
                        <td className="px-4 py-2 text-gray-400">{f.establecimiento}</td>
                        <td className="px-4 py-2 text-gray-400">{f.lote}</td>
                        <td className="px-4 py-2 text-white">{f.nombre}</td>
                        <td className="px-4 py-2 font-mono text-accent">{f.superficieHa}</td>
                        <td className="px-4 py-2 text-gray-400">{f.fechaPlantacion}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleConfirmar}
                disabled={importando || preview.filas.length === 0}
                className="btn-primary disabled:opacity-50"
              >
                {importando
                  ? 'Importando...'
                  : `Confirmar importación (${preview.filas.length} fila${preview.filas.length === 1 ? '' : 's'})`}
              </button>
              <button type="button" onClick={() => setPreview(null)} className="btn-secondary">
                Cancelar
              </button>
            </div>
          </div>
        )}

        {resultado && (
          <div className="space-y-4">
            <ResumenImportacionPanel
              titulo="Resultado de la importación"
              totalLeidas={resultado.totalFilasLeidas}
              aceptadas={resultado.creados}
              descartadas={resultado.descartadas}
              importados={resultado.importados}
              exito={resultado.creados > 0}
            />
            <p className="text-sm text-gray-400">
              Se crearon {resultado.tareas} tarea(s) de plantación asociadas. Podés verlas y editarlas
              desde el centro de tareas de cañaveral.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to={rutas.tareasCañaveralLista(prodId)} className="btn-primary inline-flex">
                Ver tareas creadas
              </Link>
              <Link to={rutas.productorEstructura(prodId)} className="btn-secondary inline-flex">
                Ver estructura
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};