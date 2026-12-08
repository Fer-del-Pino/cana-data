import { collection, doc, getDoc, getDocs, Timestamp } from 'firebase/firestore';
import { paths } from '../lib/firestorePaths';
import { db } from './firebase';

type Json = null | string | number | boolean | Json[] | { [key: string]: Json };

function serializar(value: unknown): Json {
  if (value == null) return null;
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (Array.isArray(value)) return value.map((item) => serializar(item));
  if (typeof value === 'object') {
    const out: { [key: string]: Json } = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      out[key] = serializar(nested);
    }
    return out;
  }
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  return String(value);
}

async function leerColeccion(path: string): Promise<{ [key: string]: Json }> {
  const snapshot = await getDocs(collection(db, path));
  const out: { [key: string]: Json } = {};
  snapshot.docs.forEach((item) => {
    out[item.id] = serializar(item.data());
  });
  return out;
}

async function leerDoc(path: string): Promise<Json | null> {
  const snapshot = await getDoc(doc(db, path));
  if (!snapshot.exists()) return null;
  return serializar(snapshot.data());
}

/** Copia local de toda la cuenta. No sube nada a Firebase. */
export async function exportarCuenta(uid: string): Promise<Record<string, Json>> {
  const cuenta = await leerDoc(paths.cuenta(uid));
  const plantillas = await leerColeccion(paths.plantillasTareas(uid));
  const productoresSnap = await getDocs(collection(db, paths.productores(uid)));

  const productores: { [key: string]: Json } = {};

  for (const productorDoc of productoresSnap.docs) {
    const prodId = productorDoc.id;
    const establecimientosSnap = await getDocs(
      collection(db, paths.establecimientos(uid, prodId))
    );
    const establecimientos: { [key: string]: Json } = {};

    for (const estDoc of establecimientosSnap.docs) {
      const estId = estDoc.id;
      const lotesSnap = await getDocs(collection(db, paths.lotes(uid, prodId, estId)));
      const lotes: { [key: string]: Json } = {};

      for (const loteDoc of lotesSnap.docs) {
        const loteId = loteDoc.id;
        const canasSnap = await getDocs(
          collection(db, paths.cañaverales(uid, prodId, estId, loteId))
        );
        const cañaverales: { [key: string]: Json } = {};

        for (const canaDoc of canasSnap.docs) {
          const canaId = canaDoc.id;
          const zafriasSnap = await getDocs(
            collection(db, paths.zafrias(uid, prodId, estId, loteId, canaId))
          );
          const zafrias: { [key: string]: Json } = {};

          for (const zafraDoc of zafriasSnap.docs) {
            const zafraId = zafraDoc.id;
            zafrias[zafraId] = {
              ...(serializar(zafraDoc.data()) as { [key: string]: Json }),
              tareas: await leerColeccion(
                paths.tareas(uid, prodId, estId, loteId, canaId, zafraId)
              ),
            };
          }

          cañaverales[canaId] = {
            ...(serializar(canaDoc.data()) as { [key: string]: Json }),
            tareasCañaveral: await leerColeccion(
              paths.tareasCañaveral(uid, prodId, estId, loteId, canaId)
            ),
            zafrias,
          };
        }

        lotes[loteId] = {
          ...(serializar(loteDoc.data()) as { [key: string]: Json }),
          cañaverales,
        };
      }

      establecimientos[estId] = {
        ...(serializar(estDoc.data()) as { [key: string]: Json }),
        lotes,
      };
    }

    const ordenesSnap = await getDocs(collection(db, paths.ordenesTrabajo(uid, prodId)));
    const ordenes: { [key: string]: Json } = {};
    for (const otDoc of ordenesSnap.docs) {
      ordenes[otDoc.id] = {
        ...(serializar(otDoc.data()) as { [key: string]: Json }),
        lineas: await leerColeccion(paths.ordenTrabajoLineas(uid, prodId, otDoc.id)),
      };
    }

    productores[prodId] = {
      ...(serializar(productorDoc.data()) as { [key: string]: Json }),
      establecimientos,
      ordenesTrabajo: ordenes,
      auditoria: await leerColeccion(paths.auditoria(uid, prodId)),
      simulacionesCanaroi: await leerColeccion(paths.simulacionesCanaroi(uid, prodId)),
    };
  }

  return {
    exportadoEn: new Date().toISOString(),
    cuenta,
    plantillasTareas: plantillas,
    productores,
  };
}

export function descargarJson(nombre: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nombre;
  link.click();
  URL.revokeObjectURL(url);
}
