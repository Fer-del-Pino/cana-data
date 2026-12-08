import React from 'react';

interface ErrorAvisoProps {
  mensaje: string;
  onRetry?: () => void;
}

export const ErrorAviso: React.FC<ErrorAvisoProps> = ({ mensaje, onRetry }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3">
    <p className="text-sm text-white">{mensaje}</p>
    {onRetry && (
      <button type="button" onClick={onRetry} className="btn-primary">
        Reintentar
      </button>
    )}
  </div>
);
