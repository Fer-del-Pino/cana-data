import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { rutas } from '../lib/rutas';
import { Settings, ClipboardList, Download, CalendarClock, Wallet } from 'lucide-react';
import { getStoredProdId } from '../contexts/ProductorContext';
import { useAuth } from '../hooks/useAuth';
import { plantillaTareaService } from '../services/plantillaTareaService';
import { descargarJson, exportarCuenta } from '../services/backupService';
import { SEED_PLANTILLAS } from '../lib/seedPlantillas';
import { mensajeError, mensajes } from '../lib/mensajes';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const Configuracion: React.FC = () => {
  const { user } = useAuth();
  const storedProdId = getStoredProdId();
  const [plantillaCount, setPlantillaCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      try {
        const plantillas = await plantillaTareaService.getPlantillas(user.uid);
        setPlantillaCount(plantillas.length);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  const handleSeed = async () => {
    if (!user || plantillaCount > 0) return;

    try {
      setSeeding(true);
      setMessage(null);
      for (const seed of SEED_PLANTILLAS) {
        await plantillaTareaService.createPlantilla(user.uid, seed);
      }
      setPlantillaCount(SEED_PLANTILLAS.length);
      setMessage('Plantillas de ejemplo cargadas correctamente.');
    } catch (err) {
      setMessage(mensajeError(err, mensajes.pantallas.errorCargarPlantillas));
    } finally {
      setSeeding(false);
    }
  };

  const handleExportar = async () => {
    if (!user) return;
    try {
      setExportando(true);
      setMessage(null);
      const data = await exportarCuenta(user.uid);
      const fecha = new Date().toISOString().slice(0, 10);
      descargarJson(`cana-data-${fecha}.json`, data);
      setMessage('Copia descargada. Guardala en tu computadora.');
    } catch (err) {
      setMessage(mensajeError(err, 'No se pudo descargar la copia de tus datos.'));
    } finally {
      setExportando(false);
    }
  };

  if (loading) {
    return <LoadingSpinner className="py-20" />;
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary">
          <Settings className="h-7 w-7 text-accent" />
        </div>
        <h1 className="text-2xl font-bold text-white">Configuración</h1>
        <p className="mt-2 text-gray-400">Catálogos y ajustes de la cuenta</p>
        <p className="mt-3 rounded-lg border border-gray-850 bg-surface px-4 py-3 text-sm text-gray-400">
          {mensajes.tareas.configIntro}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {storedProdId ? (
          <Link
            to={rutas.gestionZafra(storedProdId)}
            className="group rounded-xl border border-gray-850 bg-surface p-6 transition-colors hover:border-accent/50"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/20">
              <CalendarClock className="h-6 w-6 text-accent" />
            </div>
            <h2 className="text-lg font-semibold text-white group-hover:text-accent">
              {mensajes.gestionZafra.titulo}
            </h2>
            <p className="mt-2 text-sm text-gray-400">{mensajes.gestionZafra.subtitulo}</p>
          </Link>
        ) : (
          <div className="rounded-xl border border-gray-850 bg-surface p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/20">
              <CalendarClock className="h-6 w-6 text-accent" />
            </div>
            <h2 className="text-lg font-semibold text-white">{mensajes.gestionZafra.titulo}</h2>
            <p className="mt-2 text-sm text-gray-400">{mensajes.gestionZafra.sinEmpresaActiva}</p>
          </div>
        )}

        {storedProdId ? (
          <Link
            to={rutas.gestionEconomica(storedProdId)}
            className="group rounded-xl border border-gray-850 bg-surface p-6 transition-colors hover:border-accent/50"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/20">
              <Wallet className="h-6 w-6 text-accent" />
            </div>
            <h2 className="text-lg font-semibold text-white group-hover:text-accent">
              {mensajes.gestionEconomica.titulo}
            </h2>
            <p className="mt-2 text-sm text-gray-400">{mensajes.gestionEconomica.cardDesc}</p>
          </Link>
        ) : (
          <div className="rounded-xl border border-gray-850 bg-surface p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/20">
              <Wallet className="h-6 w-6 text-accent" />
            </div>
            <h2 className="text-lg font-semibold text-white">{mensajes.gestionEconomica.titulo}</h2>
            <p className="mt-2 text-sm text-gray-400">
              {mensajes.gestionEconomica.sinEmpresaActiva}
            </p>
          </div>
        )}

        <Link
          to={rutas.plantillas()}
          className="group rounded-xl border border-gray-850 bg-surface p-6 transition-colors hover:border-accent/50"
        >
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/20">
            <ClipboardList className="h-6 w-6 text-accent" />
          </div>
          <h2 className="text-lg font-semibold text-white group-hover:text-accent">
            Plantillas de tareas
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            {plantillaCount} plantilla{plantillaCount !== 1 ? 's' : ''} registrada
            {plantillaCount !== 1 ? 's' : ''}
          </p>
        </Link>

        <div className="rounded-xl border border-gray-850 bg-surface p-6">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10">
            <Download className="h-6 w-6 text-accent" />
          </div>
          <h2 className="text-lg font-semibold text-white">Copia de tus datos</h2>
          <p className="mt-2 text-sm text-gray-400">
            Descarga un archivo JSON con empresas, lotes, zafras y tareas. Queda en tu computadora.
          </p>
          <button
            type="button"
            onClick={handleExportar}
            disabled={exportando}
            className="btn-primary mt-4 flex items-center gap-2 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {exportando ? 'Armando copia...' : 'Descargar mis datos'}
          </button>
        </div>

        {plantillaCount === 0 && (
          <div className="rounded-xl border border-gray-850 bg-surface p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10">
              <Download className="h-6 w-6 text-accent" />
            </div>
            <h2 className="text-lg font-semibold text-white">Plantillas de ejemplo</h2>
            <p className="mt-2 text-sm text-gray-400">
              Cargá 8 plantillas predefinidas para comenzar rápidamente.
            </p>
            <button
              onClick={handleSeed}
              disabled={seeding}
              className="btn-primary mt-4 flex items-center gap-2 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {seeding ? 'Cargando...' : 'Cargar plantillas de ejemplo'}
            </button>
          </div>
        )}
      </div>

      {message && <p className="mt-4 text-sm text-success">{message}</p>}
    </div>
  );
};