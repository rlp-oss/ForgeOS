import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  getDocFromServer,
  setDoc,
  deleteDoc,
  serverTimestamp,
  Firestore,
  query,
  where,
} from "firebase/firestore";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User,
} from "firebase/auth";
import firebaseConfigRaw from "../../firebase-applet-config.json";
import {
  Tester,
  FeedbackItem,
  BroadcastMessage,
  WorkflowMemoryRecord,
  MaintainerRoyalty,
  AstScanResult,
  ForgeSignoffRecord,
} from "../types";

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export const firebaseConfig = {
  apiKey: firebaseConfigRaw.apiKey,
  authDomain: firebaseConfigRaw.authDomain,
  projectId: firebaseConfigRaw.projectId,
  storageBucket: firebaseConfigRaw.storageBucket,
  messagingSenderId: firebaseConfigRaw.messagingSenderId,
  appId: firebaseConfigRaw.appId,
};

export const FIREBASE_DB_NAME =
  (firebaseConfigRaw as { firestoreDatabaseId?: string }).firestoreDatabaseId || "(default)";
export const OAUTH_CLIENT_ID = (firebaseConfigRaw as { oAuthClientId?: string }).oAuthClientId || "";

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const db: Firestore = (firebaseConfigRaw as { firestoreDatabaseId?: string }).firestoreDatabaseId
  ? getFirestore(app, (firebaseConfigRaw as { firestoreDatabaseId?: string }).firestoreDatabaseId!)
  : getFirestore(app);
export const auth = getAuth(app);

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error:", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<{
  online: boolean;
  databaseId: string;
  projectId: string;
  error?: string;
}> {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
    return {
      online: true,
      databaseId: FIREBASE_DB_NAME,
      projectId: firebaseConfig.projectId,
    };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
      return {
        online: false,
        databaseId: FIREBASE_DB_NAME,
        projectId: firebaseConfig.projectId,
        error: "Client is offline or Firestore configuration unreachable.",
      };
    }
    // Permission denied when unauthenticated still proves live server reachability
    return {
      online: true,
      databaseId: FIREBASE_DB_NAME,
      projectId: firebaseConfig.projectId,
    };
  }
}

// Run connection test on initial boot
testFirestoreConnection().catch(() => undefined);

export async function signInWithGooglePopup(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutFirebaseUser(): Promise<void> {
  await signOut(auth);
}

export interface FirebaseStatus {
  connected: boolean;
  projectId: string;
  databaseId: string;
  authDomain: string;
  lastChecked: string;
  error?: string;
}

export async function checkFirebaseHealth(): Promise<FirebaseStatus> {
  const probe = await testFirestoreConnection();
  return {
    connected: probe.online,
    projectId: probe.projectId,
    databaseId: probe.databaseId,
    authDomain: firebaseConfig.authDomain,
    lastChecked: new Date().toISOString(),
    error: probe.error,
  };
}

function sanitizeDocId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 128);
  return cleaned || `doc_${Date.now()}`;
}

function requireVerifiedUid(): string | null {
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    return null;
  }
  return auth.currentUser.uid;
}

// ====================================================
// FIRESTORE COLLECTIONS & LIVE SYNCHRONIZATION HELPERS
// ====================================================

export async function saveTesterToFirestore(tester: Tester): Promise<void> {
  const ownerUid = requireVerifiedUid();
  if (!ownerUid) return;
  const id = sanitizeDocId(tester.id);
  const path = `testers/${id}`;
  try {
    await setDoc(doc(db, "testers", id), {
      id,
      ownerUid,
      name: tester.name.slice(0, 120),
      email: tester.email.slice(0, 200),
      contributor_role: tester.contributor_role || "Developer",
      corridor: (tester.corridor || "Global Pool C ($FOOD / $MED)").slice(0, 120),
      app_access_list: (tester.app_access_list || []).slice(0, 10),
      current_subscription_status: tester.current_subscription_status,
      omega_contributor_id: (tester.omega_contributor_id || id).slice(0, 128),
      welcome_email_sent: Boolean(tester.welcome_email_sent),
      joined_date: (tester.joined_date || new Date().toISOString()).slice(0, 64),
      last_active: (tester.last_active || new Date().toISOString()).slice(0, 64),
      notes: (tester.notes || "").slice(0, 1000),
      consent_logged: Boolean(tester.consent_logged),
      unsubscribed: Boolean(tester.unsubscribed),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncTestersToFirestore(testers: Tester[]): Promise<void> {
  for (const t of testers) {
    await saveTesterToFirestore(t);
  }
}

export async function fetchTestersFromFirestore(): Promise<Tester[]> {
  const uid = requireVerifiedUid();
  if (!uid) return [];
  const path = "testers";
  try {
    const q =
      auth.currentUser?.email === "codygermain032@gmail.com"
        ? collection(db, "testers")
        : query(collection(db, "testers"), where("ownerUid", "==", uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) })) as Tester[];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveContributorToFirestore(tester: Tester): Promise<void> {
  const ownerUid = requireVerifiedUid();
  if (!ownerUid) return;
  const docId = sanitizeDocId(tester.omega_contributor_id || tester.id);
  const path = `contributors/${docId}`;
  try {
    await setDoc(doc(db, "contributors", docId), {
      id: docId,
      ownerUid,
      name: tester.name.slice(0, 120),
      email: tester.email.slice(0, 200),
      role: tester.contributor_role || "Developer",
      app_id: "forge-os",
      corridor: (tester.corridor || "Global Pool C ($FOOD / $MED)").slice(0, 120),
      apps: (tester.app_access_list || []).slice(0, 10),
      status: tester.current_subscription_status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTesterFromFirestore(id: string): Promise<void> {
  const uid = requireVerifiedUid();
  if (!uid) return;
  const cleanId = sanitizeDocId(id);
  const path = `testers/${cleanId}`;
  try {
    await deleteDoc(doc(db, "testers", cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveFeedbackToFirestore(feedback: FeedbackItem): Promise<void> {
  const ownerUid = requireVerifiedUid();
  if (!ownerUid) return;
  const id = sanitizeDocId(feedback.id);
  const path = `feedback/${id}`;
  try {
    await setDoc(doc(db, "feedback", id), {
      id,
      ownerUid,
      tester_id: (feedback.tester_id || "").slice(0, 128),
      tester_name: (feedback.tester_name || "Contributor").slice(0, 120),
      tester_email: (feedback.tester_email || "").slice(0, 200),
      app_name: feedback.app_name.slice(0, 120),
      category: feedback.category,
      rating: Math.min(5, Math.max(1, Number(feedback.rating) || 5)),
      message: feedback.message.slice(0, 4000),
      status: feedback.status,
      created_at: (feedback.created_at || new Date().toISOString()).slice(0, 64),
      admin_reply: (feedback.admin_reply || "").slice(0, 2000),
      auto_fix_applied: Boolean(feedback.auto_fix_applied),
      auto_fix_summary: (feedback.auto_fix_summary || "").slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncFeedbackToFirestore(items: FeedbackItem[]): Promise<void> {
  for (const f of items) {
    await saveFeedbackToFirestore(f);
  }
}

export async function fetchFeedbackFromFirestore(): Promise<FeedbackItem[]> {
  const uid = requireVerifiedUid();
  if (!uid) return [];
  const path = "feedback";
  try {
    const q =
      auth.currentUser?.email === "codygermain032@gmail.com"
        ? collection(db, "feedback")
        : query(collection(db, "feedback"), where("ownerUid", "==", uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) })) as FeedbackItem[];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveBroadcastToFirestore(broadcast: BroadcastMessage): Promise<void> {
  const ownerUid = requireVerifiedUid();
  if (!ownerUid) return;
  const id = sanitizeDocId(broadcast.id);
  const path = `broadcasts/${id}`;
  try {
    await setDoc(doc(db, "broadcasts", id), {
      id,
      ownerUid,
      target_app: broadcast.target_app.slice(0, 120),
      subject: broadcast.subject.slice(0, 240),
      content: broadcast.content.slice(0, 8000),
      priority: broadcast.priority,
      sent_at: (broadcast.sent_at || new Date().toISOString()).slice(0, 64),
      recipients_count: Number(broadcast.recipients_count) || 0,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchBroadcastsFromFirestore(): Promise<BroadcastMessage[]> {
  const uid = requireVerifiedUid();
  if (!uid) return [];
  const path = "broadcasts";
  try {
    const q =
      auth.currentUser?.email === "codygermain032@gmail.com"
        ? collection(db, "broadcasts")
        : query(collection(db, "broadcasts"), where("ownerUid", "==", uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) })) as BroadcastMessage[];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveWorkflowToFirestore(workflow: WorkflowMemoryRecord): Promise<void> {
  const ownerUid = requireVerifiedUid();
  if (!ownerUid) return;
  const id = sanitizeDocId(workflow.id);
  const path = `workflows/${id}`;
  try {
    await setDoc(doc(db, "workflows", id), {
      id,
      ownerUid,
      version_tag: workflow.version_tag.slice(0, 64),
      timestamp: (workflow.timestamp || new Date().toISOString()).slice(0, 64),
      milestone_name: workflow.milestone_name.slice(0, 200),
      category: (workflow.category || "Manual Checkpoint").slice(0, 120),
      prompt: workflow.prompt.slice(0, 8000),
      change_summary: (workflow.change_summary || "").slice(0, 2000),
      stage: workflow.stage,
      author: (workflow.author || "ReForgeOS Builder").slice(0, 120),
      backup_hash: (workflow.backup_hash || "").slice(0, 128),
      is_pinned: Boolean(workflow.is_pinned),
      synced_to_cloud: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchWorkflowsFromFirestore(): Promise<WorkflowMemoryRecord[]> {
  const uid = requireVerifiedUid();
  if (!uid) return [];
  const path = "workflows";
  try {
    const q =
      auth.currentUser?.email === "codygermain032@gmail.com"
        ? collection(db, "workflows")
        : query(collection(db, "workflows"), where("ownerUid", "==", uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) })) as WorkflowMemoryRecord[];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteWorkflowFromFirestore(id: string): Promise<void> {
  const uid = requireVerifiedUid();
  if (!uid) return;
  const cleanId = sanitizeDocId(id);
  const path = `workflows/${cleanId}`;
  try {
    await deleteDoc(doc(db, "workflows", cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveRoyaltyMaintainerToFirestore(m: MaintainerRoyalty): Promise<void> {
  const ownerUid = requireVerifiedUid();
  if (!ownerUid) return;
  const id = sanitizeDocId(m.id);
  const path = `royalties/${id}`;
  try {
    await setDoc(doc(db, "royalties", id), {
      id,
      ownerUid,
      package_name: m.package_name.slice(0, 160),
      repo_url: (m.repo_url || "").slice(0, 300),
      repo_owner: (m.repo_owner || "").slice(0, 120),
      author_name: m.author_name.slice(0, 120),
      weight_pct: Math.min(100, Math.max(0, Number(m.weight_pct) || 0)),
      license: m.license.slice(0, 64),
      accrued_amount_usd: Number(m.accrued_amount_usd) || 0,
      paid_amount_usd: Number(m.paid_amount_usd) || 0,
      payout_threshold_usd: Number(m.payout_threshold_usd) || 10,
      status: m.status,
      rail_account_id: (m.rail_account_id || "").slice(0, 128),
      payout_country: (m.payout_country || "CA").slice(0, 16),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchRoyaltiesFromFirestore(): Promise<MaintainerRoyalty[]> {
  const uid = requireVerifiedUid();
  if (!uid) return [];
  const path = "royalties";
  try {
    const q =
      auth.currentUser?.email === "codygermain032@gmail.com"
        ? collection(db, "royalties")
        : query(collection(db, "royalties"), where("ownerUid", "==", uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) })) as MaintainerRoyalty[];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveForgeSignoffToFirestore(record: ForgeSignoffRecord): Promise<void> {
  const ownerUid = requireVerifiedUid();
  if (!ownerUid) return;
  const id = sanitizeDocId(record.id);
  const path = `forge_signoffs/${id}`;
  try {
    await setDoc(doc(db, "forge_signoffs", id), {
      id,
      ownerUid,
      developerName: record.developerName.slice(0, 120),
      developerEmail: record.developerEmail.slice(0, 200),
      appId: record.appId.slice(0, 64),
      railAccountId: record.railAccountId.slice(0, 128),
      srkKeyId: record.srkKeyId.slice(0, 128),
      srkPublicKeyJwk: record.srkPublicKeyJwk.slice(0, 2000),
      covenantAccepted: true,
      covenantVersion: record.covenantVersion.slice(0, 64),
      c2paAssertion: record.c2paAssertion.slice(0, 128),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveAstQuarantineToFirestore(scan: AstScanResult): Promise<void> {
  const ownerUid = requireVerifiedUid();
  if (!ownerUid) return;
  const id = sanitizeDocId(scan.id);
  const path = `ast_quarantines/${id}`;
  try {
    await setDoc(doc(db, "ast_quarantines", id), {
      id,
      ownerUid,
      filename: scan.filename.slice(0, 200),
      status: scan.status,
      violationCount: Math.min(1000, Math.max(0, scan.violations.length)),
      summary: scan.summary.slice(0, 2000),
      remediatedByModel: (scan.remediatedByModel || "deepseek-r1:7b").slice(0, 64),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveC2PAManifestToFirestore(manifest: {
  id: string;
  title: string;
  deliverableType: string;
  sha256: string;
  signatureHex: string;
  standard: string;
  compliance: string;
  corridor: string;
}): Promise<void> {
  const ownerUid = requireVerifiedUid();
  if (!ownerUid) return;
  const id = sanitizeDocId(manifest.id);
  const path = `c2pa_manifests/${id}`;
  try {
    await setDoc(doc(db, "c2pa_manifests", id), {
      id,
      ownerUid,
      title: manifest.title.slice(0, 200),
      deliverableType: manifest.deliverableType.slice(0, 100),
      sha256: manifest.sha256.slice(0, 128),
      signatureHex: manifest.signatureHex.slice(0, 512),
      standard: manifest.standard.slice(0, 64),
      compliance: manifest.compliance.slice(0, 64),
      corridor: manifest.corridor.slice(0, 120),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
