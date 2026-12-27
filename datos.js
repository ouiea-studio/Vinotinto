// Conexión con Firebase: sesión (correo y contraseña) y datos de la casa (Firestore).
import {
  initializeApp, initializeAuth, browserLocalPersistence, indexedDBLocalPersistence, onAuthStateChanged, signInWithEmailAndPassword, sendPasswordResetEmail, signOut, connectAuthEmulator,
  initializeFirestore, persistentLocalCache, memoryLocalCache, persistentMultipleTabManager, connectFirestoreEmulator,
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

// ¿Responde IndexedDB ahora mismo? Si no, Firestore se quedaría esperando sin mostrar nada.
function hayIndexedDB() {
  return new Promise(r => {
    setTimeout(() => r(false), 1500);
    try {
      const q = indexedDB.open('vinotinto-prueba');
      q.onsuccess = () => { q.result.close(); r(true); };
      q.onerror = () => r(false);
    } catch (e) { r(false); }
  });
}

if (firebaseConfig) {
  const app = initializeApp(firebaseConfig);
  // La sesión va en localStorage. En iPhone, IndexedDB (lo que Firebase usa por defecto)
  // a veces no responde al abrir la app, y Firebase lo toma como "nadie ha entrado".
  // IndexedDB queda de segunda para recoger las sesiones que ya estaban guardadas ahí.
  const idb = await hayIndexedDB();
  const auth = initializeAuth(app, {
    persistence: idb ? [browserLocalPersistence, indexedDBLocalPersistence] : [browserLocalPersistence],
  });
  auth.languageCode = 'es';
  const fs = initializeFirestore(app, {
    localCache: idb
      ? persistentLocalCache({ tabManager: persistentMultipleTabManager() })
      : memoryLocalCache(),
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
    token: () => auth.currentUser.getIdToken(),
  };

  datos = {
    set: (col, id, data, alFallar) => pronto(setDoc(doc(fs, col, id), data), alFallar),
    del: (col, id, alFallar) => pronto(deleteDoc(doc(fs, col, id)), alFallar),
    escuchar: (col, f, alFallar) => onSnapshot(collection(fs, col), { includeMetadataChanges: true },
      s => f(s.docs.map(d => ({ ...d.data(), id: d.id })), s.metadata.fromCache, s.metadata.hasPendingWrites), alFallar),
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
