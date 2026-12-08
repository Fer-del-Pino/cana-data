import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowLeft, CalendarClock } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useProductor } from '../contexts/ProductorContext';
import { productorService } from '../services/productorService';
import { GestionZafraForm } from '../components/GestionZafraForm';
import { rutas } from '../lib/rutas';
import { mensajes } from '../lib/mensajes';
import { GestionZafraConfig } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const GestionZafra: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading, reload } = useProductor();

  if (loading) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  const handleSave = async (config: GestionZafraConfig) => {
    if (!user) return;
    await productorService.updateProductor(user.uid, prodId, { gestionZafra: config });
    await reload();
  };

  return (
    <div className="animate-fade-in">
      <Link
        to={rutas.configuracion()}
        className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a configuración
      </Link>

      <div className="mb-8">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary">
          <CalendarClock className="h-7 w-7 text-accent" />
        </div>
        <h1 className="text-2xl font-bold text-white">{mensajes.gestionZafra.titulo}</h1>
        <p className="mt-2 text-gray-400">{mensajes.gestionZafra.subtitulo}</p>
        {productor && (
          <p className="mt-2 text-sm text-gray-500">
            Empresa: <span className="text-gray-300">{productor.nombre}</span>
          </p>
        )}
      </div>

      <GestionZafraForm productor={productor} onSave={handleSave} />
    </div>
  );
};