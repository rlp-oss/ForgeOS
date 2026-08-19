import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
  Firestore,
} from "firebase/firestore";
import { getAuth } from "firebase/auth";
import firebaseConfigRaw from "../../firebase-applet-config.json";
import { Tester, FeedbackItem, BroadcastMessage, WorkflowMemoryRecord, MaintainerRoyalty } from "../types";

// Firebase Project Config
export const firebaseConfig = {
  apiKey: firebaseConfigRaw.apiKey,
  authDomain: firebaseConfigRaw.authDomain,
  projectId: firebaseConfigRaw.projectId,
  storageBucket: firebaseConfigRaw.storageBucket,
  messagingSenderId: firebaseConfigRaw.messagingSenderId,
  appId: firebaseConfigRaw.appId,
};

export const FIREBASE_DB_NAME = "ai-studio-forgeosappbuilde-477e41cb-2545-435d-ba46-de5d79ea684f";
export const OAUTH_CLIENT_ID = (firebaseConfigRaw as any).oAuthClientId || "";

// Initialize Firebase App instance

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Initialize Firestore (with named database fallback to default)
let firestoreDb: Firestore;
try {
  firestoreDb = getFirestore(app, FIREBASE_DB_NAME);
} catch {
  firestoreDb = getFirestore(app);
}

export const db = firestoreDb;
export const auth = getAuth(app);

// Connectivity state tracker
export interface FirebaseStatus {
  connected: boolean;
  projectId: string;
  databaseId: string;
  authDomain: string;
  lastChecked: string;
  error?: string;
}

export async function checkFirebaseHealth(): Promise<FirebaseStatus> {
  try {
    const testCol = collection(db, "health_ping");
    const testDoc = doc(testCol, "status");
    await setDoc(testDoc, {
      ping: true,
      timestamp: new Date().toISOString(),
    }, { merge: true });

    return {
      connected: true,
      projectId: firebaseConfig.projectId,
      databaseId: FIREBASE_DB_NAME,
      authDomain: firebaseConfig.authDomain,
      lastChecked: new Date().toISOString(),
    };
  } catch (err: any) {
    // If named db fails, attempt with default db
    try {
      const defaultDb = getFirestore(app);
      const testCol = collection(defaultDb, "health_ping");
      await setDoc(doc(testCol, "status"), { ping: true, timestamp: new Date().toISOString() });
      return {
        connected: true,
        projectId: firebaseConfig.projectId,
        databaseId: "(default)",
        authDomain: firebaseConfig.authDomain,
        lastChecked: new Date().toISOString(),
      };
    } catch (e: any) {
      return {
        connected: false,
        projectId: firebaseConfig.projectId,
        databaseId: FIREBASE_DB_NAME,
        authDomain: firebaseConfig.authDomain,
        lastChecked: new Date().toISOString(),
        error: err?.message || String(err),
      };
    }
  }
}

// ====================================================
// FIRESTORE COLLECTIONS & LIVE SYNCHRONIZATION HELPERS
// ====================================================

// 1. Testers
export async function syncTestersToFirestore(testers: Tester[]): Promise<void> {
  for (const t of testers) {
    await setDoc(doc(db, "testers", t.id), {
      ...t,
      updated_at: new Date().toISOString(),
    }, { merge: true });
  }
}

export async function fetchTestersFromFirestore(): Promise<Tester[]> {
  try {
    const snap = await getDocs(collection(db, "testers"));
    if (snap.empty) return [];
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as Tester[];
  } catch (err) {
    console.warn("Firestore fetchTesters error:", err);
    return [];
  }
}

export async function saveTesterToFirestore(tester: Tester): Promise<void> {
  await setDoc(doc(db, "testers", tester.id), {
    ...tester,
    updated_at: new Date().toISOString(),
  }, { merge: true });
}

export async function deleteTesterFromFirestore(id: string): Promise<void> {
  await deleteDoc(doc(db, "testers", id));
}

// 2. Feedback Tickets
export async function syncFeedbackToFirestore(items: FeedbackItem[]): Promise<void> {
  for (const f of items) {
    await setDoc(doc(db, "feedback", f.id), {
      ...f,
      updated_at: new Date().toISOString(),
    }, { merge: true });
  }
}

export async function fetchFeedbackFromFirestore(): Promise<FeedbackItem[]> {
  try {
    const snap = await getDocs(collection(db, "feedback"));
    if (snap.empty) return [];
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as FeedbackItem[];
  } catch (err) {
    console.warn("Firestore fetchFeedback error:", err);
    return [];
  }
}

export async function saveFeedbackToFirestore(feedback: FeedbackItem): Promise<void> {
  await setDoc(doc(db, "feedback", feedback.id), {
    ...feedback,
    updated_at: new Date().toISOString(),
  }, { merge: true });
}

// 3. Broadcasts
export async function saveBroadcastToFirestore(broadcast: BroadcastMessage): Promise<void> {
  await setDoc(doc(db, "broadcasts", broadcast.id), {
    ...broadcast,
    created_at: new Date().toISOString(),
  });
}

export async function fetchBroadcastsFromFirestore(): Promise<BroadcastMessage[]> {
  try {
    const snap = await getDocs(collection(db, "broadcasts"));
    if (snap.empty) return [];
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as BroadcastMessage[];
  } catch (err) {
    console.warn("Firestore fetchBroadcasts error:", err);
    return [];
  }
}

// 4. Workflow Memory Snapshots & Database Rollbacks
export async function saveWorkflowToFirestore(workflow: WorkflowMemoryRecord): Promise<void> {
  await setDoc(doc(db, "workflows", workflow.id), {
    ...workflow,
    synced_to_firestore: true,
    cloud_synced_at: new Date().toISOString(),
  }, { merge: true });
}

export async function fetchWorkflowsFromFirestore(): Promise<WorkflowMemoryRecord[]> {
  try {
    const snap = await getDocs(collection(db, "workflows"));
    if (snap.empty) return [];
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as WorkflowMemoryRecord[];
  } catch (err) {
    console.warn("Firestore fetchWorkflows error:", err);
    return [];
  }
}

export async function deleteWorkflowFromFirestore(id: string): Promise<void> {
  await deleteDoc(doc(db, "workflows", id));
}

// 5. Open Source Royalties
export async function saveRoyaltyMaintainerToFirestore(m: MaintainerRoyalty): Promise<void> {
  await setDoc(doc(db, "royalties", m.id), {
    ...m,
    updated_at: new Date().toISOString(),
  }, { merge: true });
}

export async function fetchRoyaltiesFromFirestore(): Promise<MaintainerRoyalty[]> {
  try {
    const snap = await getDocs(collection(db, "royalties"));
    if (snap.empty) return [];
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as MaintainerRoyalty[];
  } catch (err) {
    console.warn("Firestore fetchRoyalties error:", err);
    return [];
  }
}
