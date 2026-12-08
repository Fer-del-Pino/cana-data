import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getStoredProdId, useProductorOptional } from '../contexts/ProductorContext';
import { economiaHabilitada } from '../lib/gestionEconomica';
import { useAuth } from './useAuth';
import { productorService } from '../services/productorService';

/** Evento local para refrescar el menú tras guardar config económica. */
export const ECONOMIA_CHANGED_EVENT = 'cana-data-economia-changed';

export function notifyEconomiaChanged(prodId: string, habilitada: boolean): void {
  try {
    localStorage.setItem(`cana-data-economia-${prodId}`, habilitada ? '1' : '0');
  } catch {
    /* ignore */
  }
  window.dispatchEvent(
    new CustomEvent(ECONOMIA_CHANGED_EVENT, { detail: { prodId, habilitada } })
  );
}

/**
 * Flag de gestión económica para la empresa activa.
 * Funciona dentro y fuera de ProductorProvider (AppShell está fuera).
 */
export function useEconomiaHabilitada(): boolean {
  const { user } = useAuth();
  const { prodId: prodIdParam } = useParams<{ prodId?: string }>();
  const activeProdId = prodIdParam ?? getStoredProdId();
  const ctx = useProductorOptional();

  const cached =
    activeProdId && typeof window !== 'undefined'
      ? localStorage.getItem(`cana-data-economia-${activeProdId}`)
      : null;

  const [habilitada, setHabilitada] = useState(() => {
    if (ctx?.productor && ctx.prodId === activeProdId) {
      return economiaHabilitada(ctx.productor);
    }
    return cached === '1';
  });

  useEffect(() => {
    let cancelled = false;

    const apply = (value: boolean) => {
      if (!cancelled) setHabilitada(value);
      if (activeProdId) {
        try {
          localStorage.setItem(`cana-data-economia-${activeProdId}`, value ? '1' : '0');
        } catch {
          /* ignore */
        }
      }
    };

    // 1) Context si coincide con la empresa activa
    if (ctx?.productor && ctx.prodId === activeProdId && !ctx.loading) {
      apply(economiaHabilitada(ctx.productor));
      return () => {
        cancelled = true;
      };
    }

    // 2) Fetch directo (AppShell no está bajo ProductorProvider)
    if (!user || !activeProdId) {
      apply(false);
      return () => {
        cancelled = true;
      };
    }

    productorService
      .getProductor(user.uid, activeProdId)
      .then((p) => {
        if (!cancelled) apply(economiaHabilitada(p));
      })
      .catch(() => {
        if (!cancelled && cached === '1') apply(true);
      });

    return () => {
      cancelled = true;
    };
  }, [user?.uid, activeProdId, ctx?.productor, ctx?.prodId, ctx?.loading, cached]);

  useEffect(() => {
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<{ prodId: string; habilitada: boolean }>).detail;
      if (!detail || detail.prodId !== activeProdId) return;
      setHabilitada(detail.habilitada);
    };
    window.addEventListener(ECONOMIA_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(ECONOMIA_CHANGED_EVENT, onChange);
  }, [activeProdId]);

  return habilitada;
}
