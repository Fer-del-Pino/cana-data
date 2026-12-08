import React from 'react';
import {
  Building2,
  ChevronDown,
  FolderTree,
  Layers,
  MapPin,
  Sprout,
  User,
} from 'lucide-react';

const Nivel: React.FC<{
  icon: React.ReactNode;
  titulo: string;
  descripcion: string;
  regla?: string;
  ultimo?: boolean;
}> = ({ icon, titulo, descripcion, regla, ultimo }) => (
  <div className="flex gap-3">
    <div className="flex flex-col items-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent/30 bg-accent/10 text-accent">
        {icon}
      </div>
      {!ultimo && <ChevronDown className="my-1 h-4 w-4 text-gray-600" />}
    </div>
    <div className={`pb-4 ${ultimo ? '' : 'border-b border-gray-850/50'}`}>
      <p className="font-semibold text-white">{titulo}</p>
      <p className="mt-0.5 text-sm text-gray-400">{descripcion}</p>
      {regla && (
        <p className="mt-1 rounded-md bg-warning/10 px-2 py-1 text-xs text-warning">{regla}</p>
      )}
    </div>
  </div>
);

export const EsquemaJerarquia: React.FC = () => (
  <div className="rounded-xl border border-gray-850 bg-surface p-6">
    <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
      <FolderTree className="h-5 w-5 text-accent" />
      Cómo se organizan tus datos
    </h3>
    <p className="mb-6 text-sm text-gray-400">
      Pensalo como carpetas dentro de carpetas. Cada nivel contiene al siguiente.
    </p>
    <div className="space-y-0">
      <Nivel
        icon={<User className="h-5 w-5" />}
        titulo="Tu cuenta"
        descripcion="Es tu acceso a Cana Data. Podés tener varias empresas."
      />
      <Nivel
        icon={<Building2 className="h-5 w-5" />}
        titulo="Empresas"
        descripcion="Cada empresa agrupa sus campos y establecimientos."
      />
      <Nivel
        icon={<Layers className="h-5 w-5" />}
        titulo="Establecimientos"
        descripcion="Campos o fincas: zona agroecológica, departamento y provincia."
      />
      <Nivel
        icon={<MapPin className="h-5 w-5" />}
        titulo="Lotes"
        descripcion="Parcelas con superficie legal o catastral (ha del padrón/título)."
        regla="Definí bien las ha legales del lote: después el sistema controla que la caña no las supere."
      />
      <Nivel
        icon={<Sprout className="h-5 w-5" />}
        titulo="Cañaverales"
        descripcion="Bloques de cultivo dentro del lote (superficie de caña, no la catastral)."
        regla="La suma de ha de cañaverales nunca puede superar la superficie legal del lote."
        ultimo
      />
    </div>
    <p className="mt-4 rounded-lg border border-gray-850 bg-background/50 px-3 py-2 text-xs text-gray-500">
      Mapas y polígonos (KMZ/GeoJSON) de lotes y cañaverales se cargan después en la app, al editar
      cada uno. No van en las plantillas Excel de estructura o cañaverales.
    </p>
  </div>
);