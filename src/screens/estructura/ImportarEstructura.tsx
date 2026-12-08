import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Upload, Download, FileSpreadsheet, CheckCircle, AlertCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductor } from '../../contexts/ProductorContext';
import { establecimientoService } from '../../services/establecimientoService';
import { loteService } from '../../services/loteService';
import {
  descargarPlantillaEstructura,
  parsearExcelEstructura,
  validarEmpresaEnEstablecimientos,
  validarEmpresaEnLotes,
  DatosImportacion,
} from '../../lib/importarEstructura';
import { rutas } from '../../lib/rutas';
import { mensajeError, mensajes } from '../../lib/mensajes';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { EstructuraPageHeader } from '../../components/EstructuraPageHeader';

export const ImportarEstructura: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const [importando, setImportando] = useState(false);
  const [leyendo, setLeyendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<DatosImportacion | null>(null);
  const [resultado, setResultado] = useState<{
    establecimientos: number;
    lotes: number;
    errores: string[];
  } | null>(null);

  const ejecutarImportacion = async (datos: DatosImportacion) => {
    if (!user || !prodId) return;

    const estMap = new Map<string, string>();
    const existentes = await establecimientoService.getEstablecimientos(user.uid, prodId);
    for (const est of existentes) {
      estMap.set(est.nombre.trim().toLowerCase(), est.id);
    }

    let creadosEst = 0;
    const estZonaMap = new Map<string, string>();

    for (const fila of datos.establecimientos) {
      const key = fila.nombre.trim().toLowerCase();
      estZonaMap.set(key, fila.zona.trim());
      if (estMap.has(key)) continue;
      const est = await establecimientoService.createEstablecimiento(user.uid, prodId, {
        nombre: fila.nombre.trim(),
        zona: fila.zona.trim(),
        ...(fila.departamento ? { departamento: fila.departamento } : {}),
        ...(fila.provincia ? { provincia: fila.provincia } : {}),
      });
      estMap.set(key, est.id);
      creadosEst++;
    }

    let creadosLotes = 0;
    const errores = [...datos.errores];

    for (const fila of datos.lotes) {
      const estKey = fila.establecimiento.trim().toLowerCase();
      let estId = estMap.get(estKey);
      if (!estId) {
        const est = await establecimientoService.createEstablecimiento(user.uid, prodId, {
          nombre: fila.establecimiento.trim(),
          zona: 'Importado',
        });
        estId = est.id;
        estMap.set(estKey, estId);
        estZonaMap.set(estKey, 'Importado');
        creadosEst++;
      }

      const zonaEst = estZonaMap.get(estKey) ?? 'Sin especificar';

      await loteService.createLote(user.uid, prodId, estId, {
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

    setResultado({ establecimientos: creadosEst, lotes: creadosLotes, errores });
    setPreview(null);
  };

  const handleArchivo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !prodId) return;

    try {
      setLeyendo(true);
      setError(null);
      setResultado(null);
      const datos = await parsearExcelEstructura(file);
      const empresaNombre = productor?.nombre ?? '';
      const advertencias = [
        ...validarEmpresaEnEstablecimientos(datos.establecimientos, empresaNombre),
        ...validarEmpresaEnLotes(datos.lotes, empresaNombre),
      ];
      const previewData = { ...datos, errores: [...datos.errores, ...advertencias] };
      setPreview(previewData);
      if (previewData.establecimientos.length === 0 && previewData.lotes.length === 0) {
        setError(
          'No se leyeron filas válidas. Revisá que las hojas se llamen Establecimientos y Lotes, y que las columnas coincidan con la plantilla.'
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
    if (
      preview.errores.length > 0 &&
      preview.establecimientos.length === 0 &&
      preview.lotes.length === 0
    ) {
      setResultado({ establecimientos: 0, lotes: 0, errores: preview.errores });
      setPreview(null);
      return;
    }

    try {
      setImportando(true);
      setError(null);
      await ejecutarImportacion(preview);
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorLeerArchivo));
    } finally {
      setImportando(false);
    }
  };

  if (loadingProductor) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  return (
    <div className="animate-fade-in">
      <EstructuraPageHeader
        titulo="Importar estructura"
        subtitulo={`${productor?.nombre ?? mensajes.empresa.fallbackNombre} · Carga masiva desde Excel`}
        icono={FileSpreadsheet}
        volverTo={rutas.productorEstructura(prodId)}
        volverLabel={mensajes.empresa.volverEmpresa}
      />

      <div className="max-w-3xl space-y-6">
        <div className="rounded-xl border border-gray-850 bg-surface p-6">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-white">
            <FileSpreadsheet className="h-5 w-5 text-accent" />
            Formato del archivo
          </h2>
          <p className="mb-4 text-sm text-gray-400">
            Hojas <strong className="text-gray-300">Establecimientos</strong> (empresa, nombre,
            zona agroecológica, departamento, provincia) y{' '}
            <strong className="text-gray-300">Lotes</strong> (nombre del establecimiento, nombre del
            lote, <strong className="text-gray-300">superficie legal/catastral</strong>). La superficie
            de cultivo se carga después en cañaverales. Los polígonos KMZ se suben en la app al editar
            cada lote.
          </p>
          <button
            type="button"
            onClick={() => descargarPlantillaEstructura(productor?.nombre)}
            className="inline-flex items-center gap-2 rounded-lg border border-accent/40 px-4 py-2 text-sm text-accent transition-colors hover:bg-accent/10"
          >
            <Download className="h-4 w-4" />
            Descargar plantilla Excel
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
              <p className="mt-1 text-sm text-gray-400">
                Primero verás una vista previa antes de importar
              </p>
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
          <div className="space-y-4 rounded-xl border border-accent/30 bg-surface p-6">
            <h2 className="text-lg font-semibold text-white">Vista previa</h2>
            <p className="text-sm text-gray-400">
              {preview.establecimientos.length} establecimiento(s) · {preview.lotes.length} lote(s)
            </p>

            {preview.establecimientos.length > 0 && (
              <div className="overflow-x-auto rounded-lg border border-gray-850">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-850/50 text-gray-400">
                    <tr>
                      <th className="px-4 py-2">Establecimiento</th>
                      <th className="px-4 py-2">Zona</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.establecimientos.slice(0, 10).map((e, i) => (
                      <tr key={i} className="border-t border-gray-850">
                        <td className="px-4 py-2 text-white">{e.nombre}</td>
                        <td className="px-4 py-2 text-gray-400">{e.zona}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {preview.establecimientos.length > 10 && (
                  <p className="px-4 py-2 text-xs text-gray-500">
                    +{preview.establecimientos.length - 10} más
                  </p>
                )}
              </div>
            )}

            {preview.lotes.length > 0 && (
              <div className="overflow-x-auto rounded-lg border border-gray-850">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-850/50 text-gray-400">
                    <tr>
                      <th className="px-4 py-2">Establecimiento</th>
                      <th className="px-4 py-2">Lote</th>
                      <th className="px-4 py-2">Ha</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.lotes.slice(0, 15).map((l, i) => (
                      <tr key={i} className="border-t border-gray-850">
                        <td className="px-4 py-2 text-gray-400">{l.establecimiento}</td>
                        <td className="px-4 py-2 text-white">{l.nombre}</td>
                        <td className="px-4 py-2 font-mono text-accent">{l.superficieHa}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {preview.lotes.length > 15 && (
                  <p className="px-4 py-2 text-xs text-gray-500">+{preview.lotes.length - 15} más</p>
                )}
              </div>
            )}

            {preview.errores.length > 0 && (
              <div className="rounded-lg border border-danger/30 bg-danger/5 p-4">
                <p className="mb-2 text-sm font-medium text-danger">Advertencias en el archivo</p>
                <ul className="list-inside list-disc space-y-1 text-xs text-gray-400">
                  {preview.errores.map((msg) => (
                    <li key={msg}>{msg}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleConfirmar}
                disabled={importando || (preview.establecimientos.length === 0 && preview.lotes.length === 0)}
                className="btn-primary disabled:opacity-50"
              >
                {importando ? 'Importando...' : 'Confirmar importación'}
              </button>
              <button type="button" onClick={() => setPreview(null)} className="btn-secondary">
                Cancelar
              </button>
            </div>
          </div>
        )}

        {resultado && (
          <div className="rounded-xl border border-gray-850 bg-surface p-6">
            <div className="mb-3 flex items-center gap-2 text-success">
              <CheckCircle className="h-5 w-5" />
              <span className="font-semibold text-white">Importación completada</span>
            </div>
            <p className="text-sm text-gray-300">
              {resultado.establecimientos} establecimiento(s) y {resultado.lotes} lote(s) creados.
            </p>
            {resultado.errores.length > 0 && (
              <div className="mt-4 rounded-lg border border-danger/30 bg-danger/5 p-4">
                <p className="mb-2 flex items-center gap-2 text-sm font-medium text-danger">
                  <AlertCircle className="h-4 w-4" />
                  Advertencias
                </p>
                <ul className="list-inside list-disc space-y-1 text-xs text-gray-400">
                  {resultado.errores.map((msg) => (
                    <li key={msg}>{msg}</li>
                  ))}
                </ul>
              </div>
            )}
            <Link to={rutas.productorEstructura(prodId)} className="btn-primary mt-4 inline-flex">
              Ver estructura
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};