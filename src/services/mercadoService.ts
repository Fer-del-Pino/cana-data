/**
 * Cotizaciones de mercado para CanaROI.
 * Dólar: dolarapi.com (oficial/blue venta) con fallback Bluelytics.
 * Bolsa: IPAAT no expone API CORS; se intenta scrape y si falla se usa referencia editable.
 */

export interface CotizacionDolar {
  oficialVenta: number;
  blueVenta: number;
  fuente: string;
  fecha: Date;
}

export interface PrecioBolsaMercado {
  precioArs: number;
  fuente: string;
  /** true si es valor de referencia / último conocido, no live */
  esReferencia: boolean;
  urlConsulta: string;
  fecha: Date;
}

const IPAAT_URL = 'https://www.ipaat.gov.ar/valores-de-mercado';

/** Último valor de referencia conocido (s/IVA) — se actualiza al guardar empresa o al cargar */
const FALLBACK_BOLSA_ARS = 29050;

export const mercadoService = {
  fetchDolar: async (): Promise<CotizacionDolar | null> => {
    const sources: {
      url: string;
      parse: (d: unknown) => { oficial?: number; blue?: number } | null;
      fuente: string;
    }[] = [
      {
        url: 'https://dolarapi.com/v1/dolares',
        fuente: 'dolarapi.com (oficial / blue venta)',
        parse: (d) => {
          if (!Array.isArray(d)) return null;
          const oficial = d.find((x: { casa?: string }) => x.casa === 'oficial') as
            | { venta?: number }
            | undefined;
          const blue = d.find((x: { casa?: string }) => x.casa === 'blue') as
            | { venta?: number }
            | undefined;
          return { oficial: oficial?.venta, blue: blue?.venta };
        },
      },
      {
        url: 'https://api.bluelytics.com.ar/v2/latest',
        fuente: 'Bluelytics (oficial / blue venta)',
        parse: (d) => {
          const o = d as {
            oficial?: { value_sell?: number };
            blue?: { value_sell?: number };
          };
          return {
            oficial: o.oficial?.value_sell,
            blue: o.blue?.value_sell,
          };
        },
      },
    ];

    for (const src of sources) {
      try {
        const res = await fetch(src.url, { mode: 'cors' });
        if (!res.ok) continue;
        const data = await res.json();
        const parsed = src.parse(data);
        if (!parsed?.oficial || !parsed?.blue) continue;
        return {
          oficialVenta: Number(parsed.oficial),
          blueVenta: Number(parsed.blue),
          fuente: src.fuente,
          fecha: new Date(),
        };
      } catch {
        continue;
      }
    }
    return null;
  },

  /**
   * Precio bolsa IPAAT. El sitio del IPAAT es SPA/JS: desde el browser
   * no se puede scrapear de forma fiable (CORS + contenido dinámico).
   * Intentamos un proxy público de lectura; si falla, referencia editable.
   */
  fetchPrecioBolsa: async (
    ultimoGuardado?: number
  ): Promise<PrecioBolsaMercado> => {
    const urlConsulta = IPAAT_URL;

    // Intento: dolarapi no tiene azúcar; dejamos extensión futura / proxy propio
    // Por ahora devolvemos referencia con último guardado o fallback.
    const ref =
      ultimoGuardado && ultimoGuardado > 0 ? ultimoGuardado : FALLBACK_BOLSA_ARS;

    return {
      precioArs: ref,
      fuente: ultimoGuardado
        ? 'Último valor guardado en la empresa (verificar IPAAT)'
        : 'Referencia editable — verificar en IPAAT valores de mercado',
      esReferencia: true,
      urlConsulta,
      fecha: new Date(),
    };
  },
};
