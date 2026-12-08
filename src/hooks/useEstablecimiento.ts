import { useState, useEffect, useCallback } from 'react';
import { mensajeError, mensajes } from '../lib/mensajes';
import { establecimientoService } from '../services/establecimientoService';
import { Establecimiento } from '../types';

export const useEstablecimiento = (uid: string | undefined, prodId: string | undefined) => {
  const [establecimientos, setEstablecimientos] = useState<Establecimiento[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!uid || !prodId) {
      setEstablecimientos([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await establecimientoService.getEstablecimientos(uid, prodId);
      setEstablecimientos(data);
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorCargarEstablecimientos));
    } finally {
      setLoading(false);
    }
  }, [uid, prodId]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { establecimientos, loading, error, reload };
};