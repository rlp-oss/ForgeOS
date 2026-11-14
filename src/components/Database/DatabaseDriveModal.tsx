import React, { useState, useEffect } from "react";
import {
  Database,
  Cloud,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  FolderDown,
  Upload,
  ExternalLink,
  ShieldCheck,
  FileJson,
  Layers,
  HardDrive,
  Check,
  X,
  Lock,
  LogOut,
  FolderOpen,
} from "lucide-react";
import {
  checkFirebaseHealth,
  FirebaseStatus,
  FIREBASE_DB_NAME,
  firebaseConfig,
  fetchTestersFromFirestore,
  fetchFeedbackFromFirestore,
  fetchBroadcastsFromFirestore,
  fetchWorkflowsFromFirestore,
  syncTestersToFirestore,
  syncFeedbackToFirestore,
  saveWorkflowToFirestore,
} from "../../services/firebase";
import {
  authorizeGoogleDrive,
  disconnectGoogleDrive,
  getDriveAuthStatus,
  listForgeOSDriveBackups,
  uploadWorkflowSnapshotToDrive,
  downloadDriveBackupFile,
  DriveFileInfo,
  DriveAuthStatus,
} from "../../services/googleDrive";
import {
  getTesters,
  getFeedback,
  getBroadcasts,
  getWorkflowHistory,
} from "../../services/api";
import { Tester, FeedbackItem, BroadcastMessage, WorkflowMemoryRecord } from "../../types";

interface DatabaseDriveModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRestoreWorkflow?: (snapshot: WorkflowMemoryRecord) => void;
}

export const DatabaseDriveModal: React.FC<DatabaseDriveModalProps> = ({
  isOpen,
  onClose,
  onRestoreWorkflow,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<"firebase" | "gdrive" | "audit">("firebase");

  // Firebase status
  const [firebaseStatus, setFirebaseStatus] = useState<FirebaseStatus | null>(null);
  const [isPingingFirebase, setIsPingingFirebase] = useState(false);
  const [isSyncingToCloud, setIsSyncingToCloud] = useState(false);
  const [firestoreCounts, setFirestoreCounts] = useState<{
    testers: number;
    feedback: number;
    broadcasts: number;
    workflows: number;
  }>({ testers: 0, feedback: 0, broadcasts: 0, workflows: 0 });

  // Google Drive status
  const [driveStatus, setDriveStatus] = useState<DriveAuthStatus>(getDriveAuthStatus());
  const [isAuthorizingDrive, setIsAuthorizingDrive] = useState(false);
  const [driveFiles, setDriveFiles] = useState<DriveFileInfo[]>([]);
  const [isLoadingDriveFiles, setIsLoadingDriveFiles] = useState(false);
  const [isUploadingToDrive, setIsUploadingToDrive] = useState(false);

  // Status & Notification banner
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showBanner = (type: "success" | "error", text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4500);
  };

  // Test Firebase Firestore Connection
  const runFirebaseCheck = async () => {
    try {
      setIsPingingFirebase(true);
      const status = await checkFirebaseHealth();
      setFirebaseStatus(status);

      // Fetch collection counts
      const [tList, fbList, bcList, wfList] = await Promise.allSettled([
        fetchTestersFromFirestore(),
        fetchFeedbackFromFirestore(),
        fetchBroadcastsFromFirestore(),
        fetchWorkflowsFromFirestore(),
      ]);

      setFirestoreCounts({
        testers: tList.status === "fulfilled" ? tList.value.length : 0,
        feedback: fbList.status === "fulfilled" ? fbList.value.length : 0,
        broadcasts: bcList.status === "fulfilled" ? bcList.value.length : 0,
        workflows: wfList.status === "fulfilled" ? wfList.value.length : 0,
      });

      if (status.connected) {
        showBanner("success", `Connected to Firebase Firestore (${FIREBASE_DB_NAME})`);
      } else {
        showBanner("error", `Firestore connection issue: ${status.error || "Check permissions"}`);
      }
    } catch (err: any) {
      console.error("Firebase ping error:", err);
      showBanner("error", "Firebase ping failed: " + (err.message || String(err)));
    } finally {
      setIsPingingFirebase(false);
    }
  };

  // Sync all local data to Firestore
  const handleSyncAllToFirestore = async () => {
    try {
      setIsSyncingToCloud(true);
      const [testers, feedbackList, workflows] = await Promise.all([
        getTesters(),
        getFeedback(),
        getWorkflowHistory(),
      ]);

      await Promise.all([
        syncTestersToFirestore(testers),
        syncFeedbackToFirestore(feedbackList),
        ...workflows.map((w) => saveWorkflowToFirestore(w)),
      ]);

      showBanner(
        "success",
        `Synchronized ${testers.length} testers, ${feedbackList.length} feedback tickets, and ${workflows.length} workflow snapshots to Firestore!`
      );
      await runFirebaseCheck();
    } catch (err: any) {
      showBanner("error", "Failed to sync to Firestore: " + (err.message || String(err)));
    } finally {
      setIsSyncingToCloud(false);
    }
  };

  // Google Drive Authorization
  const handleAuthorizeDrive = async () => {
    try {
      setIsAuthorizingDrive(true);
      await authorizeGoogleDrive();
      const updated = getDriveAuthStatus();
      setDriveStatus(updated);
      showBanner("success", "Google Drive authorized! You can now sync backups directly to Drive.");
      loadDriveFiles();
    } catch (err: any) {
      console.error("Drive Auth error:", err);
      showBanner("error", "Google Drive auth failed: " + (err.message || String(err)));
    } finally {
      setIsAuthorizingDrive(false);
    }
  };

  const handleDisconnectDrive = async () => {
    await disconnectGoogleDrive();
    setDriveStatus(getDriveAuthStatus());
    setDriveFiles([]);
    showBanner("success", "Disconnected from Google Drive.");
  };

  const loadDriveFiles = async () => {
    try {
      setIsLoadingDriveFiles(true);
      const files = await listForgeOSDriveBackups();
      setDriveFiles(files);
    } catch (err: any) {
      console.warn("Failed to list Drive files:", err);
    } finally {
      setIsLoadingDriveFiles(false);
    }
  };

  // Export current latest workflow snapshot to Google Drive
  const handleExportLatestWorkflowToDrive = async () => {
    try {
      setIsUploadingToDrive(true);
      const workflows = await getWorkflowHistory();
      if (workflows.length === 0) {
        showBanner("error", "No workflow memory records found to export.");
        return;
      }

      const latest = workflows[0];
      const uploaded = await uploadWorkflowSnapshotToDrive(latest);
      showBanner("success", `Uploaded "${uploaded.name}" to Google Drive folder!`);
      await loadDriveFiles();
    } catch (err: any) {
      showBanner("error", "Drive export error: " + (err.message || String(err)));
    } finally {
      setIsUploadingToDrive(false);
    }
  };

  // Download & restore a snapshot from Google Drive
  const handleRestoreFromDriveFile = async (fileId: string) => {
    try {
      showBanner("success", "Downloading workflow snapshot from Google Drive...");
      const fileData = await downloadDriveBackupFile(fileId);
      if (fileData && fileData.workflow && onRestoreWorkflow) {
        onRestoreWorkflow(fileData.workflow);
        showBanner("success", `Restored workflow milestone "${fileData.workflow.milestone_name}"!`);
        onClose();
      } else {
        showBanner("error", "Downloaded file does not contain a valid ForgeOS workflow snapshot.");
      }
    } catch (err: any) {
      showBanner("error", "Failed to restore from Drive: " + (err.message || String(err)));
    }
  };

  useEffect(() => {
    if (isOpen) {
      runFirebaseCheck();
      const st = getDriveAuthStatus();
      setDriveStatus(st);
      if (st.authorized) {
        loadDriveFiles();
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md">
      <div className="bg-[#0F0F12] border border-subtle rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="p-5 border-b border-subtle bg-[#141418] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center">
              <Database className="w-5 h-5 text-teal-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-wide">
                  Cloud Database & Google Drive Console
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                  REAL-TIME PERSISTENCE
                </span>
              </div>
              <p className="text-xs text-slate-400 font-sans">
                Firebase Firestore database synchronization & Google Drive workflow storage
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Feedback / Status Banner */}
        {banner && (
          <div
            className={`px-5 py-2.5 text-xs font-mono flex items-center gap-2 border-b ${
              banner.type === "success"
                ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                : "bg-rose-500/15 text-rose-300 border-rose-500/30"
            }`}
          >
            {banner.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
        )}

        {/* Sub-tab Navigation */}
        <div className="flex items-center gap-2 px-5 py-3 border-b border-subtle bg-[#111115]">
          <button
            onClick={() => setActiveSubTab("firebase")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
              activeSubTab === "firebase"
                ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Firebase Firestore</span>
            {firebaseStatus?.connected && (
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            )}
          </button>

          <button
            onClick={() => setActiveSubTab("gdrive")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
              activeSubTab === "gdrive"
                ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>Google Drive Vault</span>
            {driveStatus.authorized ? (
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            ) : (
              <span className="w-2 h-2 rounded-full bg-amber-400"></span>
            )}
          </button>

          <button
            onClick={() => setActiveSubTab("audit")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
              activeSubTab === "audit"
                ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Security & Blueprint</span>
          </button>
        </div>

        {/* Modal Body Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* ======================================================== */}
          {/* TAB 1: FIREBASE FIRESTORE */}
          {/* ======================================================== */}
          {activeSubTab === "firebase" && (
            <div className="space-y-6">
              {/* Firestore Connection Card */}
              <div className="p-4 rounded-xl bg-[#141418] border border-subtle flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-400">Database Status:</span>
                    {firebaseStatus?.connected ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>ONLINE & CONNECTED</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono bg-amber-500/10 text-amber-400 border border-amber-500/30">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>INITIALIZING / OFFLINE FALLBACK</span>
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono text-slate-300 space-y-0.5">
                    <div>
                      <span className="text-slate-500">Database ID: </span>
                      <code className="text-teal-300 font-semibold">{FIREBASE_DB_NAME}</code>
                    </div>
                    <div>
                      <span className="text-slate-500">Project ID: </span>
                      <code className="text-slate-300">{firebaseConfig.projectId}</code>
                    </div>
                    <div>
                      <span className="text-slate-500">Auth Domain: </span>
                      <code className="text-slate-400">{firebaseConfig.authDomain}</code>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={runFirebaseCheck}
                    disabled={isPingingFirebase}
                    className="px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 border border-subtle text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-teal-400 ${isPingingFirebase ? "animate-spin" : ""}`} />
                    <span>Ping Database</span>
                  </button>

                  <button
                    onClick={handleSyncAllToFirestore}
                    disabled={isSyncingToCloud}
                    className="px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-black text-xs font-mono font-bold flex items-center gap-1.5 transition-colors shadow-[0_0_15px_rgba(45,212,191,0.25)] cursor-pointer"
                  >
                    {isSyncingToCloud ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>Sync All to Firestore</span>
                  </button>
                </div>
              </div>

              {/* Firestore Collections Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="p-4 rounded-xl bg-[#141418] border border-subtle space-y-1">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Testers Collection</div>
                  <div className="text-2xl font-bold font-mono text-teal-300">
                    {firestoreCounts.testers} <span className="text-xs font-normal text-slate-500">docs</span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Contributors ($FOOD/$MED/$CREW/Developer), access tiers &amp; Direct-Rail states
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#141418] border border-subtle space-y-1">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Feedback Collection</div>
                  <div className="text-2xl font-bold font-mono text-teal-300">
                    {firestoreCounts.feedback} <span className="text-xs font-normal text-slate-500">docs</span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Bug reports, UX evaluations & automated fixes
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#141418] border border-subtle space-y-1">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Workflows Collection</div>
                  <div className="text-2xl font-bold font-mono text-teal-300">
                    {firestoreCounts.workflows} <span className="text-xs font-normal text-slate-500">docs</span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-sans">
                    AST code checkpoints & DSP audio profiles
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#141418] border border-subtle space-y-1">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Broadcasts Collection</div>
                  <div className="text-2xl font-bold font-mono text-teal-300">
                    {firestoreCounts.broadcasts} <span className="text-xs font-normal text-slate-500">docs</span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Targeted announcements & push notifications
                  </p>
                </div>
              </div>

              {/* Automatic Dual-Sync Architecture Description */}
              <div className="p-4 rounded-xl bg-[#0b0b0e] border border-teal-500/20 text-xs font-mono text-slate-300 space-y-2">
                <div className="flex items-center gap-2 text-teal-400 font-bold">
                  <Check className="w-4 h-4" />
                  <span>Zero-Loss Dual-Write Architecture</span>
                </div>
                <p className="text-slate-400 font-sans text-xs leading-relaxed">
                  ForgeOS automatically writes all new beta testers, feedback submissions, and workflow state checkpoints directly to both your local Express server engine and your persistent Google Cloud Firestore database. Even if the dev server restarts or you change browsers, all created applications and tester cohorts remain permanently intact.
                </p>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 2: GOOGLE DRIVE VAULT */}
          {/* ======================================================== */}
          {activeSubTab === "gdrive" && (
            <div className="space-y-6">
              {/* Drive Connection Status Card */}
              <div className="p-4 rounded-xl bg-[#141418] border border-subtle flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-400">Google Drive Integration:</span>
                    {driveStatus.authorized ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>AUTHORIZED & ACTIVE</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono bg-amber-500/10 text-amber-400 border border-amber-500/30">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>NOT CONNECTED</span>
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono text-slate-300 space-y-0.5">
                    <div>
                      <span className="text-slate-500">OAuth Scope: </span>
                      <code className="text-teal-300 font-mono">https://www.googleapis.com/auth/drive.file</code>
                    </div>
                    <div>
                      <span className="text-slate-500">Drive Folder: </span>
                      <code className="text-slate-300">ForgeOS App Builder Workflows</code>
                    </div>
                    {driveStatus.expiresAt && (
                      <div>
                        <span className="text-slate-500">Token Expires: </span>
                        <span className="text-slate-400">{new Date(driveStatus.expiresAt).toLocaleTimeString()}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!driveStatus.authorized ? (
                    <button
                      onClick={handleAuthorizeDrive}
                      disabled={isAuthorizingDrive}
                      className="px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-black text-xs font-mono font-bold flex items-center gap-1.5 transition-colors shadow-[0_0_15px_rgba(45,212,191,0.25)] cursor-pointer"
                    >
                      {isAuthorizingDrive ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Cloud className="w-3.5 h-3.5" />
                      )}
                      <span>Authorize Google Drive</span>
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={handleExportLatestWorkflowToDrive}
                        disabled={isUploadingToDrive}
                        className="px-3.5 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-black text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-[0_0_12px_rgba(45,212,191,0.2)]"
                      >
                        {isUploadingToDrive ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>Backup Snapshot to Drive</span>
                      </button>

                      <button
                        onClick={loadDriveFiles}
                        disabled={isLoadingDriveFiles}
                        className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 border border-subtle text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Refresh Drive files"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 text-teal-400 ${isLoadingDriveFiles ? "animate-spin" : ""}`} />
                      </button>

                      <button
                        onClick={handleDisconnectDrive}
                        className="px-3 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Disconnect</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Saved Files in Google Drive */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FolderOpen className="w-4 h-4 text-teal-400" />
                    <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-bold">
                      Saved Backups in Google Drive ({driveFiles.length})
                    </h3>
                  </div>
                </div>

                {!driveStatus.authorized ? (
                  <div className="p-8 text-center bg-[#141418] border border-subtle rounded-xl space-y-3">
                    <Cloud className="w-10 h-10 text-slate-600 mx-auto" />
                    <div className="text-sm font-bold text-slate-300">Google Drive Not Connected</div>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      Click the "Authorize Google Drive" button above to permit ForgeOS to export application snapshots and restore code bundles directly to your personal Google Drive account.
                    </p>
                  </div>
                ) : driveFiles.length === 0 ? (
                  <div className="p-8 text-center bg-[#141418] border border-subtle rounded-xl space-y-2">
                    <FolderDown className="w-8 h-8 text-slate-600 mx-auto" />
                    <div className="text-xs font-mono text-slate-400">No backups in Google Drive folder yet.</div>
                    <p className="text-[11px] text-slate-500 font-sans">
                      Click "Backup Snapshot to Drive" above to store your first versioned workflow.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-subtle border border-subtle rounded-xl overflow-hidden bg-[#141418]">
                    {driveFiles.map((file) => (
                      <div
                        key={file.id}
                        className="p-3.5 flex items-center justify-between hover:bg-white/5 transition-colors gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center shrink-0">
                            <FileJson className="w-4 h-4 text-teal-400" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-mono font-semibold text-white truncate">
                              {file.name}
                            </div>
                            <div className="text-[10px] font-mono text-slate-500 flex items-center gap-2">
                              <span>Created: {file.createdTime ? new Date(file.createdTime).toLocaleString() : "Unknown"}</span>
                              {file.size && <span>• {(parseInt(file.size, 10) / 1024).toFixed(1)} KB</span>}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {file.webViewLink && (
                            <a
                              href={file.webViewLink}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded transition-colors"
                              title="Open in Google Drive"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                          <button
                            onClick={() => handleRestoreFromDriveFile(file.id)}
                            className="px-3 py-1 rounded bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <FolderDown className="w-3.5 h-3.5" />
                            <span>Restore to Workspace</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 3: AUDIT & BLUEPRINT */}
          {/* ======================================================== */}
          {activeSubTab === "audit" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#141418] border border-subtle space-y-3">
                <div className="flex items-center gap-2 text-teal-400 font-bold text-xs font-mono">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Hardened ABAC Security Rules (firestore.rules)</span>
                </div>
                <pre className="p-3 bg-[#0A0A0C] border border-subtle rounded-lg text-[11px] font-mono text-slate-300 overflow-x-auto">
{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Default-deny catch-all, email_verified == true, ownerUid == request.auth.uid
    // Bounded arrays (size() <= 10), hasAll/hasOnly schemas, request.time audit timestamps
    match /test/connection { allow get: if isSignedIn(); }
    match /{document=**} { allow read, write: if false; }
  }
}`}
                </pre>
              </div>

              <div className="p-4 rounded-xl bg-[#141418] border border-subtle space-y-2">
                <div className="flex items-center gap-2 text-teal-400 font-bold text-xs font-mono">
                  <FileJson className="w-4 h-4" />
                  <span>Firebase Blueprint (firebase-blueprint.json)</span>
                </div>
                <p className="text-xs text-slate-400 font-sans">
                  Entities registered: <code className="text-teal-300">testers</code>, <code className="text-teal-300">contributors</code>, <code className="text-teal-300">feedback</code>, <code className="text-teal-300">broadcasts</code>, <code className="text-teal-300">workflows</code>, <code className="text-teal-300">royalties</code>, <code className="text-teal-300">forge_signoffs</code>, <code className="text-teal-300">ast_quarantines</code>, <code className="text-teal-300">c2pa_manifests</code>.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-subtle bg-[#141418] flex items-center justify-between">
          <div className="text-[11px] font-mono text-slate-500">
            Database: <span className="text-teal-400">{FIREBASE_DB_NAME}</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-xs font-mono transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
