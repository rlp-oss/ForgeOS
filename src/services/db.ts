import { useCallback, useMemo } from "react";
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
  type Unsubscribe,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { auth, db, handleFirestoreError, OperationType } from "./firebase";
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
  if (typeof ts === "object" && ts !== null && "toMillis" in ts && typeof (ts as { toMillis: () => number }).toMillis === "function") {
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

// ============================================================================
// APP DEVELOPMENT PROJECTS CRUD (collection: app_projects)
// ============================================================================

export async function addAppProject(
  input: CreateAppProjectInput,
  actorUser?: User | null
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
    targetPlatform: clampString(input.targetPlatform ?? "Web React 19 + TypeScript", 80, "Web React 19 + TypeScript"),
    stage: input.stage ?? "prompt",
    status: input.status ?? "draft",
    ossPackages: sanitizeOssPackages(input.ossPackages),
    performanceScore: clampNumber(input.performanceScore, 0, 100, 95),
    astStatus: input.astStatus ?? "CLEANROOM_VERIFIED",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, APP_PROJECTS_COLLECTION, id), payload);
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
  actorUser?: User | null
): Promise<AppProjectRecord | null> {
  const path = `${APP_PROJECTS_COLLECTION}/${projectId}`;
  const cleanId = validateExplicitDocId(projectId, OperationType.GET, path);
  requireVerifiedUser(actorUser, OperationType.GET, path);

  try {
    const snap = await getDoc(doc(db, APP_PROJECTS_COLLECTION, cleanId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<AppProjectRecord, "id">) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${APP_PROJECTS_COLLECTION}/${cleanId}`);
  }
}

export async function listAppProjects(actorUser?: User | null): Promise<AppProjectRecord[]> {
  const user = requireVerifiedUser(actorUser, OperationType.LIST, APP_PROJECTS_COLLECTION);

  try {
    const q =
      user.email === ADMIN_BOOTSTRAP_EMAIL
        ? collection(db, APP_PROJECTS_COLLECTION)
        : query(collection(db, APP_PROJECTS_COLLECTION), where("ownerUid", "==", user.uid));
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
  actorUser?: User | null
): Promise<void> {
  const path = `${APP_PROJECTS_COLLECTION}/${projectId}`;
  const cleanId = validateExplicitDocId(projectId, OperationType.UPDATE, path);
  requireVerifiedUser(actorUser, OperationType.UPDATE, `${APP_PROJECTS_COLLECTION}/${cleanId}`);

  const patch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.name !== undefined) patch.name = clampString(updates.name, 120, "Untitled Cleanroom App");
  if (updates.description !== undefined) patch.description = clampString(updates.description, 2000);
  if (updates.prompt !== undefined) patch.prompt = clampString(updates.prompt, 8000, "Build a cleanroom application.");
  if (updates.targetPlatform !== undefined) patch.targetPlatform = clampString(updates.targetPlatform, 80, "Web React 19 + TypeScript");
  if (updates.stage !== undefined) patch.stage = updates.stage;
  if (updates.status !== undefined) patch.status = updates.status;
  if (updates.ossPackages !== undefined) patch.ossPackages = sanitizeOssPackages(updates.ossPackages);
  if (updates.performanceScore !== undefined) patch.performanceScore = clampNumber(updates.performanceScore, 0, 100, 95);
  if (updates.astStatus !== undefined) patch.astStatus = updates.astStatus;

  try {
    await updateDoc(doc(db, APP_PROJECTS_COLLECTION, cleanId), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${APP_PROJECTS_COLLECTION}/${cleanId}`);
  }
}

export async function deleteAppProject(
  projectId: string,
  actorUser?: User | null
): Promise<void> {
  const path = `${APP_PROJECTS_COLLECTION}/${projectId}`;
  const cleanId = validateExplicitDocId(projectId, OperationType.DELETE, path);
  requireVerifiedUser(actorUser, OperationType.DELETE, `${APP_PROJECTS_COLLECTION}/${cleanId}`);

  try {
    await deleteDoc(doc(db, APP_PROJECTS_COLLECTION, cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${APP_PROJECTS_COLLECTION}/${cleanId}`);
  }
}

export function subscribeAppProjects(
  onData: (projects: AppProjectRecord[]) => void,
  options: { authReady: boolean; user: User | null }
): Unsubscribe {
  if (!options.authReady || !options.user || !options.user.emailVerified) {
    return () => {};
  }

  const q =
    options.user.email === ADMIN_BOOTSTRAP_EMAIL
      ? collection(db, APP_PROJECTS_COLLECTION)
      : query(collection(db, APP_PROJECTS_COLLECTION), where("ownerUid", "==", options.user.uid));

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
      handleFirestoreError(error, OperationType.GET, APP_PROJECTS_COLLECTION);
    }
  );
}

// ============================================================================
// COMPLIANCE & AUDIT LOGS CRUD (collection: compliance_logs)
// ============================================================================

export async function addComplianceLog(
  input: CreateComplianceLogInput,
  actorUser?: User | null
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
    await setDoc(doc(db, COMPLIANCE_LOGS_COLLECTION, id), payload);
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
  actorUser?: User | null
): Promise<ComplianceLogRecord | null> {
  const path = `${COMPLIANCE_LOGS_COLLECTION}/${logId}`;
  const cleanId = validateExplicitDocId(logId, OperationType.GET, path);
  requireVerifiedUser(actorUser, OperationType.GET, `${COMPLIANCE_LOGS_COLLECTION}/${cleanId}`);

  try {
    const snap = await getDoc(doc(db, COMPLIANCE_LOGS_COLLECTION, cleanId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<ComplianceLogRecord, "id">) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${COMPLIANCE_LOGS_COLLECTION}/${cleanId}`);
  }
}

export async function listComplianceLogs(
  projectId?: string,
  actorUser?: User | null
): Promise<ComplianceLogRecord[]> {
  const user = requireVerifiedUser(actorUser, OperationType.LIST, COMPLIANCE_LOGS_COLLECTION);

  try {
    const q =
      user.email === ADMIN_BOOTSTRAP_EMAIL
        ? collection(db, COMPLIANCE_LOGS_COLLECTION)
        : query(collection(db, COMPLIANCE_LOGS_COLLECTION), where("ownerUid", "==", user.uid));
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
  actorUser?: User | null
): Promise<void> {
  const path = `${COMPLIANCE_LOGS_COLLECTION}/${logId}`;
  const cleanId = validateExplicitDocId(logId, OperationType.UPDATE, path);
  requireVerifiedUser(actorUser, OperationType.UPDATE, `${COMPLIANCE_LOGS_COLLECTION}/${cleanId}`);

  const patch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.status !== undefined) patch.status = updates.status;
  if (updates.severity !== undefined) patch.severity = updates.severity;
  if (updates.violationCount !== undefined) patch.violationCount = clampNumber(updates.violationCount, 0, 1000, 0);
  if (updates.summary !== undefined) patch.summary = clampString(updates.summary, 2000, "Compliance log updated.");
  if (updates.remediatedByModel !== undefined) patch.remediatedByModel = clampString(updates.remediatedByModel, 64);
  if (updates.sha256 !== undefined) patch.sha256 = clampString(updates.sha256, 128);
  if (updates.c2paStandard !== undefined) patch.c2paStandard = clampString(updates.c2paStandard, 64);

  try {
    await updateDoc(doc(db, COMPLIANCE_LOGS_COLLECTION, cleanId), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COMPLIANCE_LOGS_COLLECTION}/${cleanId}`);
  }
}

export async function deleteComplianceLog(
  logId: string,
  actorUser?: User | null
): Promise<void> {
  const path = `${COMPLIANCE_LOGS_COLLECTION}/${logId}`;
  const cleanId = validateExplicitDocId(logId, OperationType.DELETE, path);
  requireVerifiedUser(actorUser, OperationType.DELETE, `${COMPLIANCE_LOGS_COLLECTION}/${cleanId}`);

  try {
    await deleteDoc(doc(db, COMPLIANCE_LOGS_COLLECTION, cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COMPLIANCE_LOGS_COLLECTION}/${cleanId}`);
  }
}

export function subscribeComplianceLogs(
  onData: (logs: ComplianceLogRecord[]) => void,
  options: { authReady: boolean; user: User | null; projectId?: string }
): Unsubscribe {
  if (!options.authReady || !options.user || !options.user.emailVerified) {
    return () => {};
  }

  const q =
    options.user.email === ADMIN_BOOTSTRAP_EMAIL
      ? collection(db, COMPLIANCE_LOGS_COLLECTION)
      : query(collection(db, COMPLIANCE_LOGS_COLLECTION), where("ownerUid", "==", options.user.uid));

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
      handleFirestoreError(error, OperationType.GET, COMPLIANCE_LOGS_COLLECTION);
    }
  );
}

// ============================================================================
// REACT HOOK BOUND TO EXISTING FIREBASE CONTEXT
// ============================================================================

export function useFirestoreDb() {
  const {
    firebaseUser,
    authReady,
    firestoreOnline,
    firestoreError,
    projectId,
    databaseId,
    recheckFirestore,
  } = useFirebase();

  const isAuthenticated = Boolean(authReady && firebaseUser && firebaseUser.emailVerified);

  const addProject = useCallback(
    (input: CreateAppProjectInput) => addAppProject(input, firebaseUser),
    [firebaseUser]
  );
  const getProject = useCallback(
    (id: string) => getAppProject(id, firebaseUser),
    [firebaseUser]
  );
  const listProjects = useCallback(
    () => listAppProjects(firebaseUser),
    [firebaseUser]
  );
  const updateProject = useCallback(
    (id: string, updates: UpdateAppProjectInput) => updateAppProject(id, updates, firebaseUser),
    [firebaseUser]
  );
  const deleteProject = useCallback(
    (id: string) => deleteAppProject(id, firebaseUser),
    [firebaseUser]
  );
  const subscribeToProjects = useCallback(
    (onData: (projects: AppProjectRecord[]) => void) =>
      subscribeAppProjects(onData, { authReady, user: firebaseUser }),
    [authReady, firebaseUser]
  );

  const addLog = useCallback(
    (input: CreateComplianceLogInput) => addComplianceLog(input, firebaseUser),
    [firebaseUser]
  );
  const getLog = useCallback(
    (id: string) => getComplianceLog(id, firebaseUser),
    [firebaseUser]
  );
  const listLogs = useCallback(
    (targetProjectId?: string) => listComplianceLogs(targetProjectId, firebaseUser),
    [firebaseUser]
  );
  const updateLog = useCallback(
    (id: string, updates: UpdateComplianceLogInput) => updateComplianceLog(id, updates, firebaseUser),
    [firebaseUser]
  );
  const deleteLog = useCallback(
    (id: string) => deleteComplianceLog(id, firebaseUser),
    [firebaseUser]
  );
  const subscribeToComplianceLogs = useCallback(
    (onData: (logs: ComplianceLogRecord[]) => void, targetProjectId?: string) =>
      subscribeComplianceLogs(onData, { authReady, user: firebaseUser, projectId: targetProjectId }),
    [authReady, firebaseUser]
  );

  return useMemo(
    () => ({
      firebaseUser,
      authReady,
      isAuthenticated,
      firestoreOnline,
      firestoreError,
      projectId,
      databaseId,
      recheckFirestore,
      // App development projects CRUD
      addProject,
      getProject,
      listProjects,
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
      firebaseUser,
      authReady,
      isAuthenticated,
      firestoreOnline,
      firestoreError,
      projectId,
      databaseId,
      recheckFirestore,
      addProject,
      getProject,
      listProjects,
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

// Concise convenience aliases
export {
  addAppProject as addProject,
  getAppProject as getProject,
  listAppProjects as listProjects,
  updateAppProject as updateProject,
  deleteAppProject as deleteProject,
};
