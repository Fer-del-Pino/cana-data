import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { productorService } from '../services/productorService';
import { zafraAutomationService } from '../services/zafraAutomationService';
import { ProductorNegocio } from '../types';
import { rutas } from '../lib/rutas';

const STORAGE_KEY = 'cana-data-prodId';

interface ProductorContextValue {
  prodId: string | null;
  productor: ProductorNegocio | null;
  productores: ProductorNegocio[];
  loading: boolean;
  setProductor: (prodId: string) => void;
  reload: () => Promise<void>;
}

const ProductorContext = createContext<ProductorContextValue | null>(null);

export const ProductorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { prodId: prodIdParam } = useParams<{ prodId?: string }>();
  const navigate = useNavigate();
  const [productores, setProductores] = useState<ProductorNegocio[]>([]);
  const [productor, setProductorState] = useState<ProductorNegocio | null>(null);
  const [loading, setLoading] = useState(true);
  const aperturaEjecutadaRef = useRef<string | null>(null);

  const prodId = prodIdParam ?? null;

  const reload = useCallback(async () => {
    if (!user) {
      setProductores([]);
      setProductorState(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const lista = await productorService.getProductores(user.uid);
      setProductores(lista);

      if (prodId) {
        const actual = lista.find((p) => p.id === prodId) ?? null;
        setProductorState(actual);
        if (actual) localStorage.setItem(STORAGE_KEY, prodId);
      } else {
        setProductorState(null);
      }
    } finally {
      setLoading(false);
    }
  }, [user, prodId]);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    if (!user || !prodId || loading) return;
    if (aperturaEjecutadaRef.current === prodId) return;
    aperturaEjecutadaRef.current = prodId;

    const ejecutar = async () => {
      try {
        const resultado = await zafraAutomationService.ejecutarAperturaPorFecha(user.uid, prodId);
        if (resultado && resultado.abiertas > 0) await reload();
      } catch {
        // Apertura automática es best-effort; no bloquea la carga de la empresa
      }
    };
    ejecutar();
  }, [user?.uid, prodId, loading, reload]);

  const setProductor = useCallback(
    (id: string) => {
      localStorage.setItem(STORAGE_KEY, id);
      navigate(rutas.inicio(id));
    },
    [navigate]
  );

  return (
    <ProductorContext.Provider
      value={{ prodId, productor, productores, loading, setProductor, reload }}
    >
      {children}
    </ProductorContext.Provider>
  );
};

export const useProductor = (): ProductorContextValue => {
  const ctx = useContext(ProductorContext);
  if (!ctx) throw new Error('useProductor debe usarse dentro de ProductorProvider');
  return ctx;
};

/** Safe outside ProductorProvider (ej. AppShell en rutas globales). */
export const useProductorOptional = (): ProductorContextValue | null => {
  return useContext(ProductorContext);
};

export const getStoredProdId = (): string | null => {
  const actual = localStorage.getItem(STORAGE_KEY);
  if (actual) return actual;
  const legacy = localStorage.getItem('canaguard-prodId');
  if (legacy) {
    localStorage.setItem(STORAGE_KEY, legacy);
    localStorage.removeItem('canaguard-prodId');
    return legacy;
  }
  return null;
};