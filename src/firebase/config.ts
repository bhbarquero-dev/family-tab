import { USE_EMULATORS } from './env'

// Configuración web de Firebase. No es secreta: identifica el proyecto y termina en el
// JS publicado. La seguridad de los datos está en firestore.rules; la de la llave, en sus
// restricciones de Google Cloud (ver README).
// La apiKey no se guarda en el repo: viene de VITE_FIREBASE_API_KEY (en GitHub, del
// secret GOOGLE_API_KEY; en local, de .env.local). Los emuladores aceptan cualquier llave.
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || (USE_EMULATORS ? 'demo-api-key' : ''),
  authDomain: 'family-tab-5970b.firebaseapp.com',
  projectId: 'family-tab-5970b',
  storageBucket: 'family-tab-5970b.firebasestorage.app',
  messagingSenderId: '417938076930',
  appId: '1:417938076930:web:c5c4ab263fe905a08d7e1b',
}
