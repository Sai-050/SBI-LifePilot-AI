import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyADxI3nD3lG44N7ZpBXSDsA4rQLPsD_CZY',
  authDomain: 'sbi-lifepilot.firebaseapp.com',
  projectId: 'sbi-lifepilot',
  storageBucket: 'sbi-lifepilot.firebasestorage.app',
  messagingSenderId: '796457310528',
  appId: '1:796457310528:web:ea57dd2ccd526ac598c2a5'
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app);

