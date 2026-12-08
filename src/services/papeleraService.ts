import { MetaUsuarioAccion } from '../lib/softDelete';
import { TipoEntidadEstructura } from '../types';
import { cañaveralService } from './cañaveralService';
import { establecimientoService } from './establecimientoService';
import { loteService } from './loteService';

export interface ItemPapelera {
  tipo: TipoEntidadEstructura;
  id: string;
  nombre: string;
  estId: string;
  estNombre: string;
  loteId?: string;
  loteNombre?: string;
  cañaveralId?: string;
  eliminadoAt?: { toDate: () => Date };
  eliminadoPorNombre?: string;
  detalle?: string;
}

export const papeleraService = {
  listar: async (uid: string, prodId: string): Promise<ItemPapelera[]> => {
    const items: ItemPapelera[] = [];
    const establecimientos = await establecimientoService.getEstablecimientos(uid, prodId, {
      incluirEliminados: true,
    });

    for (const est of establecimientos) {
      if (est.eliminado) {
        items.push({
          tipo: 'ESTABLECIMIENTO',
          id: est.id,
          nombre: est.nombre,
          estId: est.id,
          estNombre: est.nombre,
          eliminadoAt: est.eliminadoAt,
          eliminadoPorNombre: est.eliminadoPorNombre,
          detalle: est.zona,
        });
      }

      const lotes = await loteService.getLotesByEstablecimiento(uid, prodId, est.id, {
        incluirEliminados: true,
      });

      for (const lote of lotes) {
        if (lote.eliminado) {
          items.push({
            tipo: 'LOTE',
            id: lote.id,
            nombre: lote.nombre,
            estId: est.id,
            estNombre: est.nombre,
            loteId: lote.id,
            loteNombre: lote.nombre,
            eliminadoAt: lote.eliminadoAt,
            eliminadoPorNombre: lote.eliminadoPorNombre,
            detalle: `${lote.superficieTotalHa} ha`,
          });
        }

        const cañaverales = await cañaveralService.getCañaverales(uid, prodId, est.id, lote.id, {
          incluirEliminados: true,
        });

        for (const c of cañaverales) {
          if (c.eliminado) {
            items.push({
              tipo: 'CAÑAVERAL',
              id: c.id,
              nombre: c.nombre,
              estId: est.id,
              estNombre: est.nombre,
              loteId: lote.id,
              loteNombre: lote.nombre,
              cañaveralId: c.id,
              eliminadoAt: c.eliminadoAt,
              eliminadoPorNombre: c.eliminadoPorNombre,
              detalle: `${c.superficieHa} ha · ${c.variedad}`,
            });
          }
        }
      }
    }

    return items.sort((a, b) => {
      const ta = a.eliminadoAt?.toDate?.()?.getTime?.() ?? 0;
      const tb = b.eliminadoAt?.toDate?.()?.getTime?.() ?? 0;
      return tb - ta;
    });
  },

  /** Baja con cascada: est → lotes → cañaverales */
  eliminarEstablecimiento: async (
    uid: string,
    prodId: string,
    estId: string,
    usuario: MetaUsuarioAccion
  ): Promise<void> => {
    const lotes = await loteService.getLotesByEstablecimiento(uid, prodId, estId, {
      incluirEliminados: true,
    });
    for (const lote of lotes) {
      if (!lote.eliminado) {
        await papeleraService.eliminarLote(uid, prodId, estId, lote.id, usuario, true);
      }
    }
    await establecimientoService.softDelete(uid, prodId, estId, usuario);
  },

  eliminarLote: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    usuario: MetaUsuarioAccion,
    skipLoteAuditoria = false
  ): Promise<void> => {
    const cañaverales = await cañaveralService.getCañaverales(uid, prodId, estId, loteId, {
      incluirEliminados: true,
    });
    for (const c of cañaverales) {
      if (!c.eliminado) {
        await cañaveralService.softDelete(uid, prodId, estId, loteId, c.id, usuario, {
          skipAuditoria: true,
        });
      }
    }
    await loteService.softDelete(uid, prodId, estId, loteId, usuario, {
      skipAuditoria: skipLoteAuditoria,
    });
  },

  eliminarCañaveral: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    usuario: MetaUsuarioAccion
  ): Promise<void> => {
    await cañaveralService.softDelete(uid, prodId, estId, loteId, cañaveralId, usuario);
  },

  restaurar: async (
    uid: string,
    prodId: string,
    item: ItemPapelera,
    usuario: MetaUsuarioAccion
  ): Promise<void> => {
    if (item.tipo === 'ESTABLECIMIENTO') {
      await establecimientoService.restaurar(uid, prodId, item.estId, usuario);
      const lotes = await loteService.getLotesByEstablecimiento(uid, prodId, item.estId, {
        incluirEliminados: true,
      });
      for (const lote of lotes) {
        if (lote.eliminado) {
          await loteService.restaurar(uid, prodId, item.estId, lote.id, usuario, {
            skipAuditoria: true,
          });
          const cans = await cañaveralService.getCañaverales(
            uid,
            prodId,
            item.estId,
            lote.id,
            { incluirEliminados: true }
          );
          for (const c of cans) {
            if (c.eliminado) {
              await cañaveralService.restaurar(uid, prodId, item.estId, lote.id, c.id, usuario, {
                skipAuditoria: true,
              });
            }
          }
        }
      }
      return;
    }

    if (item.tipo === 'LOTE' && item.loteId) {
      // Si el establecimiento padre está eliminado, restaurarlo primero
      const est = await establecimientoService.getEstablecimiento(uid, prodId, item.estId, {
        incluirEliminados: true,
      });
      if (est?.eliminado) {
        await establecimientoService.restaurar(uid, prodId, item.estId, usuario, {
          skipAuditoria: true,
        });
      }
      await loteService.restaurar(uid, prodId, item.estId, item.loteId, usuario);
      const cans = await cañaveralService.getCañaverales(uid, prodId, item.estId, item.loteId, {
        incluirEliminados: true,
      });
      for (const c of cans) {
        if (c.eliminado) {
          await cañaveralService.restaurar(uid, prodId, item.estId, item.loteId, c.id, usuario, {
            skipAuditoria: true,
          });
        }
      }
      return;
    }

    if (item.tipo === 'CAÑAVERAL' && item.loteId && item.cañaveralId) {
      const est = await establecimientoService.getEstablecimiento(uid, prodId, item.estId, {
        incluirEliminados: true,
      });
      if (est?.eliminado) {
        await establecimientoService.restaurar(uid, prodId, item.estId, usuario, {
          skipAuditoria: true,
        });
      }
      const lote = await loteService.getLote(uid, prodId, item.estId, item.loteId, {
        incluirEliminados: true,
      });
      if (lote?.eliminado) {
        await loteService.restaurar(uid, prodId, item.estId, item.loteId, usuario, {
          skipAuditoria: true,
        });
      }
      await cañaveralService.restaurar(
        uid,
        prodId,
        item.estId,
        item.loteId,
        item.cañaveralId,
        usuario
      );
    }
  },
};
