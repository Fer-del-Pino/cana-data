import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { rutas } from '../lib/rutas';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({ items }) => (
  <nav className="mb-6 flex flex-wrap items-center gap-1 text-sm text-gray-400">
    {items.map((item, idx) => (
      <React.Fragment key={idx}>
        {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
        {item.to ? (
          <Link to={item.to} className="transition-colors hover:text-accent">
            {item.label}
          </Link>
        ) : (
          <span className="text-gray-300">{item.label}</span>
        )}
      </React.Fragment>
    ))}
  </nav>
);

export const breadcrumbProductor = (
  prodId: string,
  productorNombre: string
): BreadcrumbItem[] => [{ label: productorNombre, to: rutas.inicio(prodId) }];