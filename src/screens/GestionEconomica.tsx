import React from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Wallet } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useProductor } from '../contexts/ProductorContext';
import { productorService } from '../services/productorService';
import { GestionEconomicaForm } from '../components/GestionEconomicaForm';
import { notifyEconomiaChanged } from '../hooks/useEconomia';
import { rutas } from '../lib/rutas';
import { mensajes } from '../lib/mensajes';
import { getGestionEconomica } from '../lib/gestionEconomica';
import { GestionEconomicaConfig } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const GestionEconomica: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading, reload } = useProductor();
  const navigate = useNavigate();

  if (loading) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  const handleSave = async (config: GestionEconomicaConfig) => {
    if (!user) return;
    const antes = getGestionEconomica(productor).habilitada;
    await productorService.updateProductor(user.uid, prodId, { gestionEconomica: config });
    notifyEconomiaChanged(prodId, config.habilitada);
    await reload();
    // Primera activación → CanaROI; desactivar → config; solo editar params → quedarse
    if (config.habilitada && !antes) {
      navigate(rutas.canaroi(prodId), { replace: true });
    } else if (!config.habilitada) {
      navigate(rutas.configuracion(), { replace: true });
    }
  };

  return (
    <div className="animate-fade-in">
      <Link
        to={rutas.configuracion()}
        className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        {mensajes.gestionEconomica.volverConfig}
      </Link>

      <div className="mb-8">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary">
          <Wallet className="h-7 w-7 text-accent" />
        </div>
        <h1 className="text-2xl font-bold text-white">{mensajes.gestionEconomica.titulo}</h1>
        <p className="mt-2 text-gray-400">{mensajes.gestionEconomica.subtitulo}</p>
        {productor && (
          <p className="mt-2 text-sm text-gray-500">
            Empresa: <span className="text-gray-300">{productor.nombre}</span>
          </p>
        )}
      </div>

      <GestionEconomicaForm productor={productor} onSave={handleSave} />
    </div>
  );
};
