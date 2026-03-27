import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signOut, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, getDoc, getDocs, query, where, orderBy, limit, onSnapshot, addDoc, updateDoc, deleteDoc, getDocFromServer, Timestamp, enableIndexedDbPersistence } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// Enable offline persistence for better experience in slow networks
if (typeof window !== 'undefined') {
  enableIndexedDbPersistence(db).catch((err) => {
    if (err.code === 'failed-precondition') {
      console.warn('Persistence failed: Multiple tabs open');
    } else if (err.code === 'unimplemented') {
      console.warn('Persistence failed: Browser not supported');
    }
  });
}

export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export const loginWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Google Sign-In Error:", error);
    throw error;
  }
};

export const loginWithKey = async (key: string) => {
  console.log("Attempting login with key via API proxy:", key);
  
  try {
    const response = await fetch('/api/auth/login-key', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || '登录失败');
    }

    const { uid } = await response.json();
    return uid;
  } catch (error: any) {
    console.error("Login Error:", error);
    throw error;
  }
};

// --- API-based Data Operations for China Compatibility ---

export const getProfile = async (uid: string) => {
  const response = await fetch(`/api/users/${uid}`);
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to fetch profile: ${response.status}`);
  }
  return await response.json();
};

export const saveProfile = async (uid: string, profile: any) => {
  const response = await fetch(`/api/users/${uid}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile)
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to save profile: ${response.status}`);
  }
  return await response.json();
};

export const getWeightLogs = async (uid: string, limitVal: number = 30) => {
  const response = await fetch(`/api/weightLogs?uid=${uid}&limit=${limitVal}`);
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to fetch weight logs: ${response.status}`);
  }
  return await response.json();
};

export const addWeightLog = async (log: any) => {
  const response = await fetch('/api/weightLogs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(log)
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to add weight log: ${response.status}`);
  }
  return await response.json();
};

export const getFoodLogs = async (uid: string, date?: string, limitVal: number = 100) => {
  let url = `/api/foodLogs?uid=${uid}&limit=${limitVal}`;
  if (date) url += `&date=${date}`;
  const response = await fetch(url);
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to fetch food logs: ${response.status}`);
  }
  return await response.json();
};

export const addFoodLog = async (log: any) => {
  const response = await fetch('/api/foodLogs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(log)
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to add food log: ${response.status}`);
  }
  return await response.json();
};

export const deleteLog = async (collection: string, id: string) => {
  const response = await fetch(`/api/${collection}/${id}`, {
    method: 'DELETE'
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to delete log: ${response.status}`);
  }
  return await response.json();
};

export const logout = () => {
  localStorage.removeItem('weight_app_uid');
  window.location.reload();
};

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}
// ... rest of the file ...

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const getExerciseLogs = async (uid: string, date?: string, limitVal: number = 100) => {
  let url = `/api/exerciseLogs?uid=${uid}&limit=${limitVal}`;
  if (date) url += `&date=${date}`;
  const response = await fetch(url);
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to fetch exercise logs: ${response.status}`);
  }
  return await response.json();
};

export const addExerciseLog = async (log: any) => {
  const response = await fetch('/api/exerciseLogs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(log)
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to add exercise log: ${response.status}`);
  }
  return await response.json();
};
