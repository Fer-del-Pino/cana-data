import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  Timestamp,
  limit as fsLimit,
} from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { paths } from '../lib/firestorePaths';
import { SimulacionCanaroi } from '../types';
import { db } from './firebase';

export const simulacionCanaroiService = {
  create: async (
    uid: string,
    prodId: string,
    data: Omit<SimulacionCanaroi, 'id' | 'createdAt'>
  ): Promise<SimulacionCanaroi> => {
    const id = uuidv4();
    const sim: SimulacionCanaroi = {
      ...data,
      id,
      createdAt: Timestamp.now(),
    };
    await setDoc(doc(db, paths.simulacionCanaroi(uid, prodId, id)), sim);
    return sim;
  },

  get: async (
    uid: string,
    prodId: string,
    simId: string
  ): Promise<SimulacionCanaroi | null> => {
    const snap = await getDoc(doc(db, paths.simulacionCanaroi(uid, prodId, simId)));
    if (!snap.exists()) return null;
    return snap.data() as SimulacionCanaroi;
  },

  listar: async (
    uid: string,
    prodId: string,
    max = 50
  ): Promise<SimulacionCanaroi[]> => {
    const q = query(
      collection(db, paths.simulacionesCanaroi(uid, prodId)),
      orderBy('createdAt', 'desc'),
      fsLimit(max)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SimulacionCanaroi);
  },
};
