import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, FolderOpen, Hand, Sprout, TrendingUp, Wheat } from 'lucide-react';
import { mensajes } from '../../lib/mensajes';
import { rutas } from '../../lib/rutas';

interface EsquemaZafrasProps {
  prodId?: string;
  mostrarLinkGestion?: boolean;
}

export const EsquemaZafras: React.FC<EsquemaZafrasProps> = ({
  prodId,
  mostrarLinkGestion = false,
}) => (
  <div className="rounded-xl border border-gray-850 bg-surface p-6">
    <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
      <Calendar className="h-5 w-5 text-accent" />
      Zafras, tareas y edad
    </h3>

    <div className="mb-6 grid gap-4 sm:grid-cols-2">
      <div className="rounded-lg border border-gray-850 bg-background p-4">
        <div className="mb-2 flex items-center gap-2 text-sm font-medium text-white">
          <FolderOpen className="h-4 w-4 text-accent" />
          Zafras = carpetas anuales
        </div>
        <p className="text-xs text-gray-400">
          Cada año de trabajo se gestiona en una zafra. Ahí cargás tareas y gastos de campaña.
        </p>
      </div>
      <div className="rounded-lg border border-gray-850 bg-background p-4">
        <div className="mb-2 flex items-center gap-2 text-sm font-medium text-white">
          <TrendingUp className="h-4 w-4 text-success" />
          La edad avanza sola
        </div>
        <p className="text-xs text-gray-400">
          La edad se calcula desde la fecha de plantación (podés cargar cañaverales ya en soca) y
          avanza al cerrar cada zafra. No hace falta editarla a mano.
        </p>
      </div>
    </div>

    <div className="mb-6 space-y-3">
      <div className="flex items-start gap-3 rounded-lg border border-primary/20 bg-primary/5 p-4">
        <Sprout className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <div>
          <p className="text-sm font-medium text-white">Caña planta</p>
          <p className="text-xs text-gray-400">
            Período desde la <strong className="text-gray-300">plantación</strong> hasta la{' '}
            <strong className="text-gray-300">primera cosecha</strong>.
          </p>
        </div>
      </div>
      <div className="flex items-start gap-3 rounded-lg border border-success/20 bg-success/5 p-4">
        <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-success" />
        <div>
          <p className="text-sm font-medium text-white">Caña soca</p>
          <p className="text-xs text-gray-400">
            Período desde la <strong className="text-gray-300">última cosecha</strong> hasta la{' '}
            <strong className="text-gray-300">próxima cosecha</strong>.
          </p>
        </div>
      </div>
    </div>

    <div className="rounded-lg border border-gray-850 bg-background p-4">
      <p className="mb-3 text-sm font-medium text-white">Formas de gestionar las zafras</p>
      <div className="space-y-2 text-xs text-gray-400">
        <p className="flex items-start gap-2">
          <Hand className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-500" />
          <span>
            <strong className="text-gray-300">{mensajes.gestionZafra.manualTitulo}:</strong>{' '}
            {mensajes.gestionZafra.manualDesc}
          </span>
        </p>
        <p className="flex items-start gap-2">
          <Wheat className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-500" />
          <span>
            <strong className="text-gray-300">{mensajes.gestionZafra.cosechaTitulo}:</strong>{' '}
            {mensajes.gestionZafra.cosechaDesc}
          </span>
        </p>
        <p className="flex items-start gap-2">
          <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-500" />
          <span>
            <strong className="text-gray-300">{mensajes.gestionZafra.fechaTitulo}:</strong>{' '}
            {mensajes.gestionZafra.fechaDesc}
          </span>
        </p>
      </div>
      {mostrarLinkGestion && prodId && (
        <Link
          to={rutas.gestionZafra(prodId)}
          className="mt-4 inline-flex text-sm text-accent hover:underline"
        >
          Configurar gestión de zafra →
        </Link>
      )}
    </div>
  </div>
);