import {
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, setDoc, getDoc, Timestamp } from 'firebase/firestore';
import { paths } from '../lib/firestorePaths';
import { getAuthErrorMessage, mensajes } from '../lib/mensajes';
import { auth, db } from './firebase';
import { User } from '../types';

const googleProvider = new GoogleAuthProvider();

export const authService = {
  getErrorMessage: getAuthErrorMessage,

  ensureCuentaDoc: async (firebaseUser: FirebaseUser): Promise<User> => {
    const userDoc = await getDoc(doc(db, paths.cuenta(firebaseUser.uid)));

    if (userDoc.exists()) {
      return userDoc.data() as User;
    }

    const newUser: User = {
      uid: firebaseUser.uid,
      email: firebaseUser.email || '',
      nombre: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Usuario',
      rol: 'PRODUCTOR',
      createdAt: Timestamp.now(),
    };

    await setDoc(doc(db, paths.cuenta(firebaseUser.uid)), newUser);
    return newUser;
  },

  signInWithEmail: async (email: string, password: string): Promise<User> => {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return authService.ensureCuentaDoc(userCredential.user);
  },

  signInWithGoogle: async (): Promise<User> => {
    const userCredential = await signInWithPopup(auth, googleProvider);
    return authService.ensureCuentaDoc(userCredential.user);
  },

  registerWithEmail: async (email: string, password: string, nombre: string): Promise<User> => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);

    const newUser: User = {
      uid: userCredential.user.uid,
      email,
      nombre,
      rol: 'PRODUCTOR',
      createdAt: Timestamp.now(),
    };

    await setDoc(doc(db, paths.cuenta(userCredential.user.uid)), newUser);
    return newUser;
  },

  signOut: async (): Promise<void> => {
    await firebaseSignOut(auth);
  },

  getUserData: async (uid: string): Promise<User> => {
    const userDoc = await getDoc(doc(db, paths.cuenta(uid)));
    if (!userDoc.exists()) {
      throw new Error(mensajes.auth.usuarioNoEncontrado);
    }
    return userDoc.data() as User;
  },

  onAuthChange: (callback: (user: User | null) => void) => {
    return onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        try {
          const userData = await authService.ensureCuentaDoc(firebaseUser);
          callback(userData);
        } catch (error) {
          console.error('Error obteniendo datos de usuario:', error);
          callback(null);
        }
      } else {
        callback(null);
      }
    });
  },

  getCurrentUser: (): FirebaseUser | null => {
    return auth.currentUser;
  },
};