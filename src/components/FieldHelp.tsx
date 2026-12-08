import React from 'react';
import { HelpCircle } from 'lucide-react';

/** Tooltip de ayuda al estilo CanaROI (ícono i + panel al hover/focus). */
export const FieldHelp: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => (
  <span className="group relative ml-1.5 inline-flex align-middle">
    <button
      type="button"
      className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-gray-600 text-[10px] text-gray-400 hover:border-accent hover:text-accent focus:outline-none focus:ring-1 focus:ring-accent"
      aria-label={`Ayuda: ${title}`}
    >
      <HelpCircle className="h-3 w-3" />
    </button>
    <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-2 hidden w-64 -translate-x-1/2 rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-left text-xs leading-relaxed text-gray-300 shadow-xl group-hover:block group-focus-within:block">
      <strong className="mb-1 block text-white">{title}</strong>
      {children}
    </span>
  </span>
);
