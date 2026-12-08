import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronDown, ChevronRight, ClipboardList, FileStack, Sprout } from 'lucide-react';
import { mensajes } from '../../lib/mensajes';
import { rutas } from '../../lib/rutas';

const STORAGE_KEY = 'cana-data-esquema-tareas-oculto';

interface EsquemaTareasProps {
  mostrarLinkPlantillas?: boolean;
}

export const EsquemaTareas: React.FC<EsquemaTareasProps> = ({ mostrarLinkPlantillas = true }) => {
  const [oculto, setOculto] = useState(() => localStorage.getItem(STORAGE_KEY) === '1');

  const toggle = () => {
    const next = !oculto;
    setOculto(next);
    if (next) localStorage.setItem(STORAGE_KEY, '1');
    else localStorage.removeItem(STORAGE_KEY);
  };

  if (oculto) {
    return (
      <button
        type="button"
        onClick={toggle}
        className="mb-6 flex w-full items-center gap-2 rounded-lg border border-gray-850 bg-surface px-4 py-3 text-left text-sm text-gray-400 transition-colors hover:text-white"
      >
        <ClipboardList className="h-4 w-4 text-accent" />
        {mensajes.tareas.mostrarGuia}
        <ChevronRight className="ml-auto h-4 w-4" />
      </button>
    );
  }

  return (
    <div className="mb-6 rounded-xl border border-primary/20 bg-primary/5 p-5">
      <button
        type="button"
        onClick={toggle}
        className="mb-4 flex w-full items-center gap-2 text-left text-sm font-medium text-white"
      >
        <ClipboardList className="h-4 w-4 text-accent" />
        {mensajes.tareas.guiaTitulo}
        <ChevronDown className="ml-auto h-4 w-4 text-gray-500" />
      </button>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-gray-850 bg-background p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-white">
            <Calendar className="h-4 w-4 text-accent" />
            {mensajes.tareas.zafraTitulo}
          </div>
          <p className="text-xs text-gray-400">{mensajes.tareas.zafraDesc}</p>
        </div>
        <div className="rounded-lg border border-gray-850 bg-background p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-white">
            <Sprout className="h-4 w-4 text-success" />
            {mensajes.tareas.cañaveralTitulo}
          </div>
          <p className="text-xs text-gray-400">{mensajes.tareas.cañaveralDesc}</p>
        </div>
        <div className="rounded-lg border border-gray-850 bg-background p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-white">
            <FileStack className="h-4 w-4 text-accent" />
            {mensajes.tareas.ordenesTitulo}
          </div>
          <p className="text-xs text-gray-400">{mensajes.tareas.ordenesDesc}</p>
        </div>
      </div>

      <p className="mt-4 text-xs text-gray-500">{mensajes.tareas.plantillasNota}</p>

      {mostrarLinkPlantillas && (
        <Link
          to={rutas.plantillas()}
          className="mt-3 inline-flex text-sm text-accent hover:underline"
        >
          {mensajes.tareas.irPlantillas}
        </Link>
      )}
    </div>
  );
};