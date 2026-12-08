import { collection, doc, getDoc, getDocs, setDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { paths } from '../lib/firestorePaths';
import { PlantillaTarea } from '../types';
import { db } from './firebase';

export const plantillaTareaService = {
  createPlantilla: async (
    uid: string,
    data: Omit<PlantillaTarea, 'id' | 'createdAt'>
  ): Promise<PlantillaTarea> => {
    const id = uuidv4();
    const plantilla: PlantillaTarea = {
      ...data,
      id,
      createdAt: Timestamp.now(),
    };
    await setDoc(doc(db, paths.plantillaTarea(uid, id)), plantilla);
    return plantilla;
  },

  getPlantillas: async (uid: string, soloActivas?: boolean): Promise<PlantillaTarea[]> => {
    const snapshot = await getDocs(collection(db, paths.plantillasTareas(uid)));
    let plantillas = snapshot.docs.map((d) => d.data() as PlantillaTarea);
    if (soloActivas) {
      plantillas = plantillas.filter((p) => p.activa);
    }
    return plantillas.sort((a, b) => a.nombre.localeCompare(b.nombre));
  },

  getPlantilla: async (uid: string, id: string): Promise<PlantillaTarea | null> => {
    const docSnap = await getDoc(doc(db, paths.plantillaTarea(uid, id)));
    if (!docSnap.exists()) return null;
    return docSnap.data() as PlantillaTarea;
  },

  updatePlantilla: async (
    uid: string,
    id: string,
    partial: Partial<PlantillaTarea>
  ): Promise<void> => {
    await updateDoc(doc(db, paths.plantillaTarea(uid, id)), partial as Record<string, unknown>);
  },

  deletePlantilla: async (uid: string, id: string): Promise<void> => {
    await updateDoc(doc(db, paths.plantillaTarea(uid, id)), { activa: false });
  },
};