import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import type { Firestore } from "firebase/firestore";
import {
  auth,
  db,
  FIREBASE_DB_NAME,
  firebaseConfig,
  signInWithGooglePopup,
  signOutFirebaseUser,
  testFirestoreConnection,
} from "../services/firebase";

interface FirebaseContextValue {
  db: Firestore;
  firebaseUser: User | null;
  authReady: boolean;
  firestoreOnline: boolean;
  firestoreError: string | null;
  projectId: string;
  databaseId: string;
  signInWithGoogle: () => Promise<User>;
  signOutFirebase: () => Promise<void>;
  recheckFirestore: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [firestoreOnline, setFirestoreOnline] = useState(false);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  const recheckFirestore = async () => {
    const res = await testFirestoreConnection();
    setFirestoreOnline(res.online);
    setFirestoreError(res.error || null);
  };

  useEffect(() => {
    recheckFirestore();
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const signInWithGoogle = async () => {
    const user = await signInWithGooglePopup();
    await recheckFirestore();
    return user;
  };

  const signOutFirebase = async () => {
    await signOutFirebaseUser();
  };

  return (
    <FirebaseContext.Provider
      value={{
        db,
        firebaseUser,
        authReady,
        firestoreOnline,
        firestoreError,
        projectId: firebaseConfig.projectId,
        databaseId: FIREBASE_DB_NAME,
        signInWithGoogle,
        signOutFirebase,
        recheckFirestore,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error("useFirebase must be used inside FirebaseProvider");
  }
  return ctx;
}
