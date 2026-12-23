// Conexión con Firebase: sesión (correo y contraseña) y datos de la casa (Firestore).
import {
  initializeApp, getAuth, onAuthStateChanged, signInWithEmailAndPassword, sendPasswordResetEmail, signOut, connectAuthEmulator,
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, connectFirestoreEmulator,
  collection, doc, setDoc, deleteDoc, onSnapshot, writeBatch,
} from './vendor/firebase.js';
import { firebaseConfig } from './config.js';

export const COLS = ['mercado', 'viajes', 'items', 'casa', 'fechas'];
export let datos = null;
export let sesion = null;

// Sin señal, Firestore guarda en el teléfono y envía después, pero su promesa
// no termina hasta que el servidor responde. No hacemos esperar a la pantalla.
function pronto(promesa, alFallar) {
  let respondido = false;
  const espera = new Promise(r => setTimeout(r, navigator.onLine ? 1500 : 0));
  promesa.catch(e => { if (respondido) alFallar(e); });
  return Promise.race([promesa, espera]).finally(() => { respondido = true; });
}

if (firebaseConfig) {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  auth.languageCode = 'es';
  const fs = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  if (firebaseConfig.emulador) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(fs, '127.0.0.1', 8080);
  }

  sesion = {
    alCambiar: f => onAuthStateChanged(auth, f),
    entrar: (correo, clave) => signInWithEmailAndPassword(auth, correo, clave),
    olvido: correo => sendPasswordResetEmail(auth, correo),
    salir: () => signOut(auth),
  };

  datos = {
    set: (col, id, data, alFallar) => pronto(setDoc(doc(fs, col, id), data), alFallar),
    del: (col, id, alFallar) => pronto(deleteDoc(doc(fs, col, id)), alFallar),
    escuchar: (col, f, alFallar) => onSnapshot(collection(fs, col), { includeMetadataChanges: true },
      s => f(s.docs.map(d => ({ ...d.data(), id: d.id })), s.metadata.fromCache), alFallar),
    // Copia inicial: { mercado: { id: {...} }, viajes: {...}, ... }
    async importar(todo) {
      const filas = COLS.flatMap(c => Object.entries(todo[c] || {}).map(([id, d]) => [c, id, d]));
      if (!filas.length) throw new Error('vacío');
      for (let i = 0; i < filas.length; i += 400) {
        const lote = writeBatch(fs);
        for (const [c, id, d] of filas.slice(i, i + 400)) lote.set(doc(fs, c, id), d);
        await lote.commit();
      }
      return filas.length;
    },
  };
}
