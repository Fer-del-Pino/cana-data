import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteField,
  Timestamp,
} from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { paths } from '../lib/firestorePaths';
import { ProductorNegocio } from '../types';
import { db } from './firebase';

export const productorService = {
  createProductor: async (
    uid: string,
    data: Omit<ProductorNegocio, 'id' | 'activo' | 'createdAt'>
  ): Promise<ProductorNegocio> => {
    const prodId = uuidv4();
    const productor: ProductorNegocio = {
      nombre: data.nombre,
      id: prodId,
      activo: true,
      createdAt: Timestamp.now(),
      ...(data.empresa?.trim() ? { empresa: data.empresa.trim() } : {}),
    };

    await setDoc(doc(db, paths.productor(uid, prodId)), productor);
    return productor;
  },

  getProductores: async (uid: string): Promise<ProductorNegocio[]> => {
    const snapshot = await getDocs(collection(db, paths.productores(uid)));
    return snapshot.docs.map((d) => d.data() as ProductorNegocio);
  },

  getProductor: async (uid: string, prodId: string): Promise<ProductorNegocio | null> => {
    const docSnap = await getDoc(doc(db, paths.productor(uid, prodId)));
    if (!docSnap.exists()) return null;
    return docSnap.data() as ProductorNegocio;
  },

  updateProductor: async (
    uid: string,
    prodId: string,
    data: Partial<
      Pick<
        ProductorNegocio,
        'nombre' | 'empresa' | 'activo' | 'onboardingCompleto' | 'gestionZafra' | 'gestionEconomica'
      >
    >
  ): Promise<void> => {
    const updates: Record<string, unknown> = {};
    if (data.nombre !== undefined) updates.nombre = data.nombre.trim();
    if (data.activo !== undefined) updates.activo = data.activo;
    if (data.onboardingCompleto !== undefined) updates.onboardingCompleto = data.onboardingCompleto;
    if (data.gestionZafra !== undefined) updates.gestionZafra = data.gestionZafra;
    if (data.gestionEconomica !== undefined) updates.gestionEconomica = data.gestionEconomica;
    if (data.empresa !== undefined) {
      const empresa = data.empresa.trim();
      updates.empresa = empresa ? empresa : deleteField();
    }
    await updateDoc(doc(db, paths.productor(uid, prodId)), updates);
  },
};