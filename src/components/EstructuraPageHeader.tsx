import React from 'react';
import { Link } from 'react-router-dom';
import { Plus, ArrowLeft, LucideIcon } from 'lucide-react';

interface EstructuraPageHeaderProps {
  titulo: string;
  subtitulo?: string;
  icono?: LucideIcon;
  volverTo?: string;
  volverLabel?: string;
  crearTo?: string;
  crearLabel?: string;
  accionExtra?: React.ReactNode;
}

export const EstructuraPageHeader: React.FC<EstructuraPageHeaderProps> = ({
  titulo,
  subtitulo,
  icono: Icono,
  volverTo,
  volverLabel = 'Volver',
  crearTo,
  crearLabel,
  accionExtra,
}) => (
  <div className="mb-8">
    {volverTo && (
      <Link
        to={volverTo}
        className="mb-4 inline-flex items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        {volverLabel}
      </Link>
    )}
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex items-start gap-3">
        {Icono && (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/20">
            <Icono className="h-5 w-5 text-accent" />
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold text-white">{titulo}</h1>
          {subtitulo && <p className="mt-1 text-gray-400">{subtitulo}</p>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {accionExtra}
        {crearTo && crearLabel && (
          <Link to={crearTo} className="btn-primary inline-flex items-center gap-2">
            <Plus className="h-4 w-4" />
            {crearLabel}
          </Link>
        )}
      </div>
    </div>
  </div>
);