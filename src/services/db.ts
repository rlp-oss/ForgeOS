import { useCallback, useMemo, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Firestore,
  type Unsubscribe,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import {
  auth,
  db as defaultDb,
  handleFirestoreError,
  OperationType,
} from "./firebase";
import { useFirebase } from "../context/FirebaseContext";

export const APP_PROJECTS_COLLECTION = "app_projects" as const;
export const COMPLIANCE_LOGS_COLLECTION = "compliance_logs" as const;

const ADMIN_BOOTSTRAP_EMAIL = "codygermain032@gmail.com";
const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export type ProjectStage = "prompt" | "consultation" | "built";
export type ProjectStatus = "draft" | "consultation" | "building" | "verified" | "archived";
export type ProjectAstStatus = "CLEANROOM_VERIFIED" | "QUARANTINED" | "REMEDIATED";

export type ComplianceAuditType =
  | "AST_QUARANTINE"
  | "C2PA_MANIFEST"
  | "OSPO_LICENSE"
  | "COVENANT_SIGNOFF";
export type ComplianceLogStatus =
  | "OPEN"
  | "QUARANTINED"
  | "REMEDIATED"
  | "VERIFIED"
  | "ARCHIVED";
export type ComplianceSeverity = "low" | "medium" | "high" | "critical";

export interface AppProjectRecord {
  id: string;
  ownerUid: string;
  name: string;
  description?: string;
  prompt: string;
  targetPlatform: string;
  stage: ProjectStage;
  status: ProjectStatus;
  ossPackages?: string[];
  performanceScore?: number;
  astStatus: ProjectAstStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CreateAppProjectInput {
  id?: string;
  name: string;
  description?: string;
  prompt: string;
  targetPlatform?: string;
  stage?: ProjectStage;
  status?: ProjectStatus;
  ossPackages?: string[];
  performanceScore?: number;
  astStatus?: ProjectAstStatus;
}

export interface UpdateAppProjectInput {
  name?: string;
  description?: string;
  prompt?: string;
  targetPlatform?: string;
  stage?: ProjectStage;
  status?: ProjectStatus;
  ossPackages?: string[];
  performanceScore?: number;
  astStatus?: ProjectAstStatus;
}

export interface ComplianceLogRecord {
  id: string;
  ownerUid: string;
  projectId?: string;
  auditType: ComplianceAuditType;
  subject: string;
  status: ComplianceLogStatus;
  severity: ComplianceSeverity;
  violationCount: number;
  summary: string;
  remediatedByModel?: string;
  sha256?: string;
  c2paStandard?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CreateComplianceLogInput {
  id?: string;
  projectId?: string;
  auditType: ComplianceAuditType;
  subject: string;
  status?: ComplianceLogStatus;
  severity?: ComplianceSeverity;
  violationCount?: number;
  summary: string;
  remediatedByModel?: string;
  sha256?: string;
  c2paStandard?: string;
}

export interface UpdateComplianceLogInput {
  status?: ComplianceLogStatus;
  severity?: ComplianceSeverity;
  violationCount?: number;
  summary?: string;
  remediatedByModel?: string;
  sha256?: string;
  c2paStandard?: string;
}

function sanitizeDocId(rawId: string | undefined, prefix: string): string {
  if (rawId && rawId.trim().length > 0) {
    const cleaned = rawId.trim().replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 128);
    if (cleaned.length > 0 && VALID_ID_REGEX.test(cleaned)) {
      return cleaned;
    }
  }
  const entropy = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${entropy}`.slice(0, 128);
}

function validateExplicitDocId(id: string, operation: OperationType, path: string): string {
  const trimmed = id.trim();
  if (!trimmed || trimmed.length > 128 || !VALID_ID_REGEX.test(trimmed)) {
    handleFirestoreError(
      new Error(`Invalid Firestore document ID "${id}". Must match ^[a-zA-Z0-9_-]+$ (1..128 chars).`),
      operation,
      path
    );
  }
  return trimmed;
}

function requireVerifiedUser(
  explicitUser: User | null | undefined,
  operation: OperationType,
  path: string
): User {
  const candidate = explicitUser ?? auth.currentUser;
  if (!candidate) {
    handleFirestoreError(
      new Error("Authentication required: sign in with Firebase before accessing Firestore."),
      operation,
      path
    );
  }
  if (!candidate.emailVerified) {
    handleFirestoreError(
      new Error("Verified email required: Firestore security rules mandate email_verified == true."),
      operation,
      path
    );
  }
  return candidate;
}

function clampString(value: string, maxLength: number, fallback = ""): string {
  const trimmed = String(value ?? "").trim();
  const resolved = trimmed.length > 0 ? trimmed : fallback;
  return resolved.slice(0, maxLength);
}

function clampNumber(value: number | undefined, min: number, max: number, fallback: number): number {
  const num = typeof value === "number" && Number.isFinite(value) ? value : fallback;
  return Math.min(max, Math.max(min, num));
}

function sanitizeOssPackages(packages?: string[]): string[] {
  if (!Array.isArray(packages)) return [];
  return packages
    .map((pkg) => String(pkg ?? "").trim().slice(0, 100))
    .filter((pkg) => pkg.length > 0)
    .slice(0, 10);
}

function extractSortableMs(ts: unknown): number {
  if (!ts) return 0;
  if (
    typeof ts === "object" &&
    ts !== null &&
    "toMillis" in ts &&
    typeof (ts as { toMillis: () => number }).toMillis === "function"
  ) {
    return (ts as { toMillis: () => number }).toMillis();
  }
  if (typeof ts === "string") {
    const parsed = Date.parse(ts);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

function sortByTimestampDesc<T extends { updatedAt?: unknown; createdAt?: unknown }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const tA = extractSortableMs(a.updatedAt) || extractSortableMs(a.createdAt);
    const tB = extractSortableMs(b.updatedAt) || extractSortableMs(b.createdAt);
    return tB - tA;
  });
}

function extractReadableError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed && typeof parsed.error === "string" && parsed.error.trim().length > 0) {
      return parsed.error;
    }
  } catch {
    // non-JSON error message
  }
  return raw || "Unexpected Firestore error.";
}

// ============================================================================
// APP DEVELOPMENT PROJECTS CRUD (collection: app_projects)
// ============================================================================

export async function addAppProject(
  input: CreateAppProjectInput,
  actorUser?: User | null,
  firestoreDb: Firestore = defaultDb
): Promise<AppProjectRecord> {
  const id = sanitizeDocId(input.id, "proj");
  const path = `${APP_PROJECTS_COLLECTION}/${id}`;
  const user = requireVerifiedUser(actorUser, OperationType.CREATE, path);

  const payload = {
    id,
    ownerUid: user.uid,
    name: clampString(input.name, 120, "Untitled Cleanroom App"),
    description: clampString(input.description ?? "", 2000),
    prompt: clampString(input.prompt, 8000, "Build a cleanroom application."),
    targetPlatform: clampString(
      input.targetPlatform ?? "Web React 19 + TypeScript",
      80,
      "Web React 19 + TypeScript"
    ),
    stage: input.stage ?? "prompt",
    status: input.status ?? "draft",
    ossPackages: sanitizeOssPackages(input.ossPackages),
    performanceScore: clampNumber(input.performanceScore, 0, 100, 95),
    astStatus: input.astStatus ?? "CLEANROOM_VERIFIED",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(firestoreDb, APP_PROJECTS_COLLECTION, id), payload);
    return {
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getAppProject(
  projectId: string,
  actorUser?: User | null,
  firestoreDb: Firestore = defaultDb
): Promise<AppProjectRecord | null> {
  const path = `${APP_PROJECTS_COLLECTION}/${projectId}`;
  const cleanId = validateExplicitDocId(projectId, OperationType.GET, path);
  requireVerifiedUser(actorUser, OperationType.GET, `${APP_PROJECTS_COLLECTION}/${cleanId}`);

  try {
    const snap = await getDoc(doc(firestoreDb, APP_PROJECTS_COLLECTION, cleanId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<AppProjectRecord, "id">) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${APP_PROJECTS_COLLECTION}/${cleanId}`);
  }
}

export async function listAppProjects(
  actorUser?: User | null,
  firestoreDb: Firestore = defaultDb
): Promise<AppProjectRecord[]> {
  const user = requireVerifiedUser(actorUser, OperationType.LIST, APP_PROJECTS_COLLECTION);

  try {
    const q =
      user.email === ADMIN_BOOTSTRAP_EMAIL
        ? collection(firestoreDb, APP_PROJECTS_COLLECTION)
        : query(collection(firestoreDb, APP_PROJECTS_COLLECTION), where("ownerUid", "==", user.uid));
    const snap = await getDocs(q);
    const records = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AppProjectRecord, "id">),
    }));
    return sortByTimestampDesc(records);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, APP_PROJECTS_COLLECTION);
  }
}

export async function updateAppProject(
  projectId: string,
  updates: UpdateAppProjectInput,
  actorUser?: User | null,
  firestoreDb: Firestore = defaultDb
): Promise<void> {
  const path = `${APP_PROJECTS_COLLECTION}/${projectId}`;
  const cleanId = validateExplicitDocId(projectId, OperationType.UPDATE, path);
  requireVerifiedUser(actorUser, OperationType.UPDATE, `${APP_PROJECTS_COLLECTION}/${cleanId}`);

  const patch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.name !== undefined) patch.name = clampString(updates.name, 120, "Untitled Cleanroom App");
  if (updates.description !== undefined) patch.description = clampString(updates.description, 2000);
  if (updates.prompt !== undefined) {
    patch.prompt = clampString(updates.prompt, 8000, "Build a cleanroom application.");
  }
  if (updates.targetPlatform !== undefined) {
    patch.targetPlatform = clampString(updates.targetPlatform, 80, "Web React 19 + TypeScript");
  }
  if (updates.stage !== undefined) patch.stage = updates.stage;
  if (updates.status !== undefined) patch.status = updates.status;
  if (updates.ossPackages !== undefined) patch.ossPackages = sanitizeOssPackages(updates.ossPackages);
  if (updates.performanceScore !== undefined) {
    patch.performanceScore = clampNumber(updates.performanceScore, 0, 100, 95);
  }
  if (updates.astStatus !== undefined) patch.astStatus = updates.astStatus;

  try {
    await updateDoc(doc(firestoreDb, APP_PROJECTS_COLLECTION, cleanId), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${APP_PROJECTS_COLLECTION}/${cleanId}`);
  }
}

export async function deleteAppProject(
  projectId: string,
  actorUser?: User | null,
  firestoreDb: Firestore = defaultDb
): Promise<void> {
  const path = `${APP_PROJECTS_COLLECTION}/${projectId}`;
  const cleanId = validateExplicitDocId(projectId, OperationType.DELETE, path);
  requireVerifiedUser(actorUser, OperationType.DELETE, `${APP_PROJECTS_COLLECTION}/${cleanId}`);

  try {
    await deleteDoc(doc(firestoreDb, APP_PROJECTS_COLLECTION, cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${APP_PROJECTS_COLLECTION}/${cleanId}`);
  }
}

export function subscribeAppProjects(
  onData: (projects: AppProjectRecord[]) => void,
  options: {
    authReady: boolean;
    user: User | null;
    firestoreDb?: Firestore;
    onError?: (error: unknown) => void;
  }
): Unsubscribe {
  if (!options.authReady || !options.user || !options.user.emailVerified) {
    return () => {};
  }

  const activeDb = options.firestoreDb ?? defaultDb;
  const q =
    options.user.email === ADMIN_BOOTSTRAP_EMAIL
      ? collection(activeDb, APP_PROJECTS_COLLECTION)
      : query(collection(activeDb, APP_PROJECTS_COLLECTION), where("ownerUid", "==", options.user.uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const records = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AppProjectRecord, "id">),
      }));
      onData(sortByTimestampDesc(records));
    },
    (error) => {
      options.onError?.(error);
      handleFirestoreError(error, OperationType.GET, APP_PROJECTS_COLLECTION);
    }
  );
}

// ============================================================================
// COMPLIANCE & AUDIT LOGS CRUD (collection: compliance_logs)
// ============================================================================

export async function addComplianceLog(
  input: CreateComplianceLogInput,
  actorUser?: User | null,
  firestoreDb: Firestore = defaultDb
): Promise<ComplianceLogRecord> {
  const id = sanitizeDocId(input.id, "clog");
  const path = `${COMPLIANCE_LOGS_COLLECTION}/${id}`;
  const user = requireVerifiedUser(actorUser, OperationType.CREATE, path);

  const cleanProjectId =
    input.projectId && input.projectId.trim().length > 0
      ? sanitizeDocId(input.projectId, "proj")
      : "";

  const payload: Record<string, unknown> = {
    id,
    ownerUid: user.uid,
    auditType: input.auditType,
    subject: clampString(input.subject, 200, "module.ts"),
    status: input.status ?? "OPEN",
    severity: input.severity ?? "low",
    violationCount: clampNumber(input.violationCount, 0, 1000, 0),
    summary: clampString(input.summary, 2000, "Cleanroom compliance check recorded."),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (cleanProjectId) payload.projectId = cleanProjectId;
  if (input.remediatedByModel !== undefined) {
    payload.remediatedByModel = clampString(input.remediatedByModel, 64);
  }
  if (input.sha256 !== undefined) {
    payload.sha256 = clampString(input.sha256, 128);
  }
  if (input.c2paStandard !== undefined) {
    payload.c2paStandard = clampString(input.c2paStandard, 64);
  }

  try {
    await setDoc(doc(firestoreDb, COMPLIANCE_LOGS_COLLECTION, id), payload);
    return {
      ...(payload as unknown as ComplianceLogRecord),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getComplianceLog(
  logId: string,
  actorUser?: User | null,
  firestoreDb: Firestore = defaultDb
): Promise<ComplianceLogRecord | null> {
  const path = `${COMPLIANCE_LOGS_COLLECTION}/${logId}`;
  const cleanId = validateExplicitDocId(logId, OperationType.GET, path);
  requireVerifiedUser(actorUser, OperationType.GET, `${COMPLIANCE_LOGS_COLLECTION}/${cleanId}`);

  try {
    const snap = await getDoc(doc(firestoreDb, COMPLIANCE_LOGS_COLLECTION, cleanId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<ComplianceLogRecord, "id">) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${COMPLIANCE_LOGS_COLLECTION}/${cleanId}`);
  }
}

export async function listComplianceLogs(
  projectId?: string,
  actorUser?: User | null,
  firestoreDb: Firestore = defaultDb
): Promise<ComplianceLogRecord[]> {
  const user = requireVerifiedUser(actorUser, OperationType.LIST, COMPLIANCE_LOGS_COLLECTION);

  try {
    const q =
      user.email === ADMIN_BOOTSTRAP_EMAIL
        ? collection(firestoreDb, COMPLIANCE_LOGS_COLLECTION)
        : query(collection(firestoreDb, COMPLIANCE_LOGS_COLLECTION), where("ownerUid", "==", user.uid));
    const snap = await getDocs(q);
    let records = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ComplianceLogRecord, "id">),
    }));
    if (projectId && projectId.trim().length > 0) {
      records = records.filter((r) => r.projectId === projectId.trim());
    }
    return sortByTimestampDesc(records);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COMPLIANCE_LOGS_COLLECTION);
  }
}

export async function updateComplianceLog(
  logId: string,
  updates: UpdateComplianceLogInput,
  actorUser?: User | null,
  firestoreDb: Firestore = defaultDb
): Promise<void> {
  const path = `${COMPLIANCE_LOGS_COLLECTION}/${logId}`;
  const cleanId = validateExplicitDocId(logId, OperationType.UPDATE, path);
  requireVerifiedUser(actorUser, OperationType.UPDATE, `${COMPLIANCE_LOGS_COLLECTION}/${cleanId}`);

  const patch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.status !== undefined) patch.status = updates.status;
  if (updates.severity !== undefined) patch.severity = updates.severity;
  if (updates.violationCount !== undefined) {
    patch.violationCount = clampNumber(updates.violationCount, 0, 1000, 0);
  }
  if (updates.summary !== undefined) {
    patch.summary = clampString(updates.summary, 2000, "Compliance log updated.");
  }
  if (updates.remediatedByModel !== undefined) {
    patch.remediatedByModel = clampString(updates.remediatedByModel, 64);
  }
  if (updates.sha256 !== undefined) patch.sha256 = clampString(updates.sha256, 128);
  if (updates.c2paStandard !== undefined) patch.c2paStandard = clampString(updates.c2paStandard, 64);

  try {
    await updateDoc(doc(firestoreDb, COMPLIANCE_LOGS_COLLECTION, cleanId), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COMPLIANCE_LOGS_COLLECTION}/${cleanId}`);
  }
}

export async function deleteComplianceLog(
  logId: string,
  actorUser?: User | null,
  firestoreDb: Firestore = defaultDb
): Promise<void> {
  const path = `${COMPLIANCE_LOGS_COLLECTION}/${logId}`;
  const cleanId = validateExplicitDocId(logId, OperationType.DELETE, path);
  requireVerifiedUser(actorUser, OperationType.DELETE, `${COMPLIANCE_LOGS_COLLECTION}/${cleanId}`);

  try {
    await deleteDoc(doc(firestoreDb, COMPLIANCE_LOGS_COLLECTION, cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COMPLIANCE_LOGS_COLLECTION}/${cleanId}`);
  }
}

export function subscribeComplianceLogs(
  onData: (logs: ComplianceLogRecord[]) => void,
  options: {
    authReady: boolean;
    user: User | null;
    projectId?: string;
    firestoreDb?: Firestore;
    onError?: (error: unknown) => void;
  }
): Unsubscribe {
  if (!options.authReady || !options.user || !options.user.emailVerified) {
    return () => {};
  }

  const activeDb = options.firestoreDb ?? defaultDb;
  const q =
    options.user.email === ADMIN_BOOTSTRAP_EMAIL
      ? collection(activeDb, COMPLIANCE_LOGS_COLLECTION)
      : query(collection(activeDb, COMPLIANCE_LOGS_COLLECTION), where("ownerUid", "==", options.user.uid));

  return onSnapshot(
    q,
    (snapshot) => {
      let records = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ComplianceLogRecord, "id">),
      }));
      if (options.projectId && options.projectId.trim().length > 0) {
        records = records.filter((r) => r.projectId === options.projectId!.trim());
      }
      onData(sortByTimestampDesc(records));
    },
    (error) => {
      options.onError?.(error);
      handleFirestoreError(error, OperationType.GET, COMPLIANCE_LOGS_COLLECTION);
    }
  );
}

// ============================================================================
// REACT HOOK BOUND TO FIREBASE CONTEXT (db, auth, loading & error states)
// ============================================================================

export function useFirestoreDb() {
  const {
    db,
    firebaseUser,
    authReady,
    firestoreOnline,
    firestoreError,
    projectId,
    databaseId,
    recheckFirestore,
  } = useFirebase();

  const [projects, setProjects] = useState<AppProjectRecord[]>([]);
  const [isFetchingProjects, setIsFetchingProjects] = useState(false);
  const [isAddingProject, setIsAddingProject] = useState(false);
  const [isUpdatingProject, setIsUpdatingProject] = useState(false);
  const [isDeletingProject, setIsDeletingProject] = useState(false);
  const [isComplianceBusy, setIsComplianceBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAuthenticated = Boolean(authReady && firebaseUser && firebaseUser.emailVerified);
  const loading =
    isFetchingProjects ||
    isAddingProject ||
    isUpdatingProject ||
    isDeletingProject ||
    isComplianceBusy;

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const addProject = useCallback(
    async (input: CreateAppProjectInput): Promise<AppProjectRecord> => {
      setIsAddingProject(true);
      setError(null);
      try {
        const created = await addAppProject(input, firebaseUser, db);
        setProjects((prev) => sortByTimestampDesc([created, ...prev.filter((p) => p.id !== created.id)]));
        return created;
      } catch (err) {
        setError(extractReadableError(err));
        throw err;
      } finally {
        setIsAddingProject(false);
      }
    },
    [db, firebaseUser]
  );

  const getProjects = useCallback(async (): Promise<AppProjectRecord[]> => {
    setIsFetchingProjects(true);
    setError(null);
    try {
      const records = await listAppProjects(firebaseUser, db);
      setProjects(records);
      return records;
    } catch (err) {
      setError(extractReadableError(err));
      throw err;
    } finally {
      setIsFetchingProjects(false);
    }
  }, [db, firebaseUser]);

  const getProject = useCallback(
    async (id: string): Promise<AppProjectRecord | null> => {
      setIsFetchingProjects(true);
      setError(null);
      try {
        return await getAppProject(id, firebaseUser, db);
      } catch (err) {
        setError(extractReadableError(err));
        throw err;
      } finally {
        setIsFetchingProjects(false);
      }
    },
    [db, firebaseUser]
  );

  const updateProject = useCallback(
    async (id: string, updates: UpdateAppProjectInput): Promise<void> => {
      setIsUpdatingProject(true);
      setError(null);
      try {
        await updateAppProject(id, updates, firebaseUser, db);
        const nowIso = new Date().toISOString();
        setProjects((prev) =>
          sortByTimestampDesc(
            prev.map((p) =>
              p.id === id
                ? {
                    ...p,
                    ...updates,
                    updatedAt: nowIso,
                  }
                : p
            )
          )
        );
      } catch (err) {
        setError(extractReadableError(err));
        throw err;
      } finally {
        setIsUpdatingProject(false);
      }
    },
    [db, firebaseUser]
  );

  const deleteProject = useCallback(
    async (id: string): Promise<void> => {
      setIsDeletingProject(true);
      setError(null);
      try {
        await deleteAppProject(id, firebaseUser, db);
        setProjects((prev) => prev.filter((p) => p.id !== id));
      } catch (err) {
        setError(extractReadableError(err));
        throw err;
      } finally {
        setIsDeletingProject(false);
      }
    },
    [db, firebaseUser]
  );

  const subscribeToProjects = useCallback(
    (onData: (records: AppProjectRecord[]) => void) =>
      subscribeAppProjects(
        (records) => {
          setProjects(records);
          setError(null);
          onData(records);
        },
        {
          authReady,
          user: firebaseUser,
          firestoreDb: db,
          onError: (err) => setError(extractReadableError(err)),
        }
      ),
    [authReady, db, firebaseUser]
  );

  const addLog = useCallback(
    async (input: CreateComplianceLogInput): Promise<ComplianceLogRecord> => {
      setIsComplianceBusy(true);
      setError(null);
      try {
        return await addComplianceLog(input, firebaseUser, db);
      } catch (err) {
        setError(extractReadableError(err));
        throw err;
      } finally {
        setIsComplianceBusy(false);
      }
    },
    [db, firebaseUser]
  );

  const getLog = useCallback(
    async (id: string): Promise<ComplianceLogRecord | null> => {
      setIsComplianceBusy(true);
      setError(null);
      try {
        return await getComplianceLog(id, firebaseUser, db);
      } catch (err) {
        setError(extractReadableError(err));
        throw err;
      } finally {
        setIsComplianceBusy(false);
      }
    },
    [db, firebaseUser]
  );

  const listLogs = useCallback(
    async (targetProjectId?: string): Promise<ComplianceLogRecord[]> => {
      setIsComplianceBusy(true);
      setError(null);
      try {
        return await listComplianceLogs(targetProjectId, firebaseUser, db);
      } catch (err) {
        setError(extractReadableError(err));
        throw err;
      } finally {
        setIsComplianceBusy(false);
      }
    },
    [db, firebaseUser]
  );

  const updateLog = useCallback(
    async (id: string, updates: UpdateComplianceLogInput): Promise<void> => {
      setIsComplianceBusy(true);
      setError(null);
      try {
        await updateComplianceLog(id, updates, firebaseUser, db);
      } catch (err) {
        setError(extractReadableError(err));
        throw err;
      } finally {
        setIsComplianceBusy(false);
      }
    },
    [db, firebaseUser]
  );

  const deleteLog = useCallback(
    async (id: string): Promise<void> => {
      setIsComplianceBusy(true);
      setError(null);
      try {
        await deleteComplianceLog(id, firebaseUser, db);
      } catch (err) {
        setError(extractReadableError(err));
        throw err;
      } finally {
        setIsComplianceBusy(false);
      }
    },
    [db, firebaseUser]
  );

  const subscribeToComplianceLogs = useCallback(
    (onData: (logs: ComplianceLogRecord[]) => void, targetProjectId?: string) =>
      subscribeComplianceLogs(onData, {
        authReady,
        user: firebaseUser,
        projectId: targetProjectId,
        firestoreDb: db,
        onError: (err) => setError(extractReadableError(err)),
      }),
    [authReady, db, firebaseUser]
  );

  return useMemo(
    () => ({
      db,
      firebaseUser,
      authReady,
      isAuthenticated,
      firestoreOnline,
      firestoreError,
      projectId,
      databaseId,
      recheckFirestore,
      // Reactive state & loading / error indicators
      projects,
      loading,
      isFetchingProjects,
      isAddingProject,
      isUpdatingProject,
      isDeletingProject,
      isComplianceBusy,
      error,
      clearError,
      // App development projects CRUD
      addProject,
      getProject,
      getProjects,
      listProjects: getProjects,
      updateProject,
      deleteProject,
      subscribeToProjects,
      // Compliance logs CRUD
      addComplianceLog: addLog,
      getComplianceLog: getLog,
      listComplianceLogs: listLogs,
      updateComplianceLog: updateLog,
      deleteComplianceLog: deleteLog,
      subscribeToComplianceLogs,
    }),
    [
      db,
      firebaseUser,
      authReady,
      isAuthenticated,
      firestoreOnline,
      firestoreError,
      projectId,
      databaseId,
      recheckFirestore,
      projects,
      loading,
      isFetchingProjects,
      isAddingProject,
      isUpdatingProject,
      isDeletingProject,
      isComplianceBusy,
      error,
      clearError,
      addProject,
      getProject,
      getProjects,
      updateProject,
      deleteProject,
      subscribeToProjects,
      addLog,
      getLog,
      listLogs,
      updateLog,
      deleteLog,
      subscribeToComplianceLogs,
    ]
  );
}

export const useProjectsDb = useFirestoreDb;

// Concise standalone exports
export {
  addAppProject as addProject,
  getAppProject as getProject,
  listAppProjects as getProjects,
  listAppProjects as listProjects,
  updateAppProject as updateProject,
  deleteAppProject as deleteProject,
};
