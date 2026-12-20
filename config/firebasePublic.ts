import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: (import.meta as any).env?.VITE_FIREBASE_API_KEY || 'AIzaSyAlQCzvqYRwaRcuJu1LelE2fAfak6dNjDA',
  authDomain: (import.meta as any).env?.VITE_FIREBASE_AUTH_DOMAIN || 'cubic-9dfb1.firebaseapp.com',
  projectId: (import.meta as any).env?.VITE_FIREBASE_PROJECT_ID || 'cubic-9dfb1',
};

const app = getApps()[0] || initializeApp(firebaseConfig);

export const publicDb = getFirestore(app);
