import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Plus, ChevronRight, Pencil } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { productorService } from '../services/productorService';
import { ProductorNegocio } from '../types';
import { rutas } from '../lib/rutas';
import { mensajes } from '../lib/mensajes';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EstructuraPageHeader } from '../components/EstructuraPageHeader';

export const Productores: React.FC = () => {
  const { user } = useAuth();
  const [productores, setProductores] = useState<ProductorNegocio[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      try {
        setLoading(true);
        const lista = await productorService.getProductores(user.uid);
        setProductores(lista);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  if (loading) {
    return <LoadingSpinner className="py-20" />;
  }

  return (
    <div className="animate-fade-in">
      <EstructuraPageHeader
        titulo={mensajes.empresa.titulo}
        subtitulo={mensajes.empresa.subtitulo}
        icono={Building2}
        crearTo={rutas.productorNuevo()}
        crearLabel={mensajes.empresa.crear}
      />

      {productores.length === 0 ? (
        <div className="py-20 text-center">
          <Building2 className="mx-auto mb-4 h-16 w-16 text-gray-600" />
          <h3 className="mb-2 text-xl font-semibold text-white">{mensajes.empresa.sinEmpresas}</h3>
          <p className="mb-6 text-gray-400">{mensajes.empresa.sinEmpresasDesc}</p>
          <Link to={rutas.productorNuevo()} className="btn-primary inline-flex items-center gap-2">
            <Plus className="h-5 w-5" />
            {mensajes.empresa.crear}
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {productores.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-xl border border-gray-850 bg-surface p-5"
            >
              <Link
                to={
                  p.onboardingCompleto
                    ? rutas.productorEstructura(p.id)
                    : rutas.configurarEmpresa(p.id)
                }
                className="flex flex-1 items-center gap-4 transition-colors hover:opacity-90"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/20">
                  <Building2 className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <p className="font-semibold text-white">{p.nombre}</p>
                  {p.empresa && <p className="text-sm text-gray-400">{p.empresa}</p>}
                </div>
              </Link>
              <div className="flex items-center gap-2">
                <Link
                  to={rutas.productorEditar(p.id)}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-850 px-3 py-2 text-sm text-gray-300 transition-colors hover:border-accent/50 hover:text-white"
                  title="Editar"
                >
                  <Pencil className="h-4 w-4" />
                  Editar
                </Link>
                <Link
                  to={rutas.productorEstructura(p.id)}
                  className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-accent hover:underline"
                >
                  Gestionar
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};