import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { productorService } from '../services/productorService';
import { establecimientoService } from '../services/establecimientoService';
import { cañaveralService } from '../services/cañaveralService';
import { loteService } from '../services/loteService';
import { rutas } from '../lib/rutas';
import { LoadingSpinner } from './LoadingSpinner';

interface OnboardingGuardProps {
  children: React.ReactNode;
}

/**
 * Solo redirige al wizard de configuración si:
 * - la empresa no completó onboarding y no tiene cañaverales
 * - y el usuario está en la ruta de resumen (inicio)
 *
 * Nunca bloquea detalle/edición de lotes, cañaverales, zafras ni estructura.
 */
async function empresaTieneCañaverales(uid: string, prodId: string): Promise<boolean> {
  const ests = await establecimientoService.getEstablecimientos(uid, prodId);
  for (const est of ests) {
    const lotes = await loteService.getLotesByEstablecimiento(uid, prodId, est.id);
    for (const lote of lotes) {
      const canas = await cañaveralService.getCañaverales(uid, prodId, est.id, lote.id);
      if (canas.length > 0) return true;
    }
  }
  return false;
}

export const OnboardingGuard: React.FC<OnboardingGuardProps> = ({ children }) => {
  const { user } = useAuth();
  const { prodId } = useParams<{ prodId?: string }>();
  const location = useLocation();
  const [checking, setChecking] = useState(true);
  const [onboardingCompleto, setOnboardingCompleto] = useState(true);

  useEffect(() => {
    const check = async () => {
      if (!user || !prodId) {
        setChecking(false);
        return;
      }

      try {
        const productor = await productorService.getProductor(user.uid, prodId);
        if (productor?.onboardingCompleto === true) {
          setOnboardingCompleto(true);
          return;
        }

        const tieneCañaverales = await empresaTieneCañaverales(user.uid, prodId);
        if (tieneCañaverales) {
          if (!productor?.onboardingCompleto) {
            await productorService.updateProductor(user.uid, prodId, {
              onboardingCompleto: true,
            });
          }
          setOnboardingCompleto(true);
          return;
        }

        setOnboardingCompleto(false);
      } catch (err) {
        console.error('Error verificando onboarding:', err);
        // Ante error de red, no bloquear la app
        setOnboardingCompleto(true);
      } finally {
        setChecking(false);
      }
    };

    check();
  }, [user, prodId]);

  if (!prodId) {
    return <>{children}</>;
  }

  if (checking) {
    return <LoadingSpinner className="py-20" />;
  }

  if (onboardingCompleto) {
    return <>{children}</>;
  }

  // Solo forzar wizard en la pantalla de resumen
  const esSoloResumen =
    location.pathname === `/productor/${prodId}` ||
    location.pathname === `/productor/${prodId}/`;

  if (esSoloResumen) {
    return <Navigate to={rutas.configurarEmpresa(prodId)} replace />;
  }

  return <>{children}</>;
};
