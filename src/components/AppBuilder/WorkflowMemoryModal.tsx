import React, { useState, useEffect } from "react";
import {
  WorkflowMemoryRecord,
  WorkflowBackupPayload,
  RollbackAuditResult,
  GeneratedApp,
  AppConsultationPlan,
} from "../../types";
import {
  getWorkflowHistory,
  backupWorkflowSnapshot,
  rollbackWorkflow,
  toggleWorkflowPin,
  deleteWorkflowSnapshot,
  exportWorkflowLedger,
} from "../../services/api";
import { saveWorkflowToFirestore } from "../../services/firebase";
import {
  uploadWorkflowSnapshotToDrive,
  getDriveAuthStatus,
  authorizeGoogleDrive,
} from "../../services/googleDrive";
import {
  History,
  RotateCcw,
  Save,
  CheckCircle2,
  Database,
  Cloud,
  Clock,
  Shield,
  Layers,
  Sparkles,
  Music,
  Code2,
  Cpu,
  Pin,
  Trash2,
  Download,
  Search,
  ChevronRight,
  ChevronDown,
  X,
  AlertTriangle,
  FileCode,
  Sliders,
  Check,
  Copy,
  RefreshCw,
  Upload,
} from "lucide-react";

interface WorkflowMemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPrompt: string;
  currentStage: "prompt" | "consultation" | "built";
  currentPlan: AppConsultationPlan | null;
  currentApp: GeneratedApp;
  currentSoundProfile?: any;
  onRestoreState: (snapshot: WorkflowMemoryRecord) => void;
}

export const WorkflowMemoryModal: React.FC<WorkflowMemoryModalProps> = ({
  isOpen,
  onClose,
  currentPrompt,
  currentStage,
  currentPlan,
  currentApp,
  currentSoundProfile,
  onRestoreState,
}) => {
  const [workflows, setWorkflows] = useState<WorkflowMemoryRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Backup modal state
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [backupMilestoneName, setBackupMilestoneName] = useState("");
  const [backupCategory, setBackupCategory] = useState<WorkflowMemoryRecord["category"]>("Manual Checkpoint");
  const [backupNotes, setBackupNotes] = useState("");
  const [isSubmittingBackup, setIsSubmittingBackup] = useState(false);

  // Rollback confirmation modal state
  const [rollbackTarget, setRollbackTarget] = useState<WorkflowMemoryRecord | null>(null);
  const [rollbackReason, setRollbackReason] = useState("");
  const [isSubmittingRollback, setIsSubmittingRollback] = useState(false);

  // Notification / Feedback banner
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  const fetchHistory = async () => {
    try {
      setIsLoading(true);
      const list = await getWorkflowHistory({
        category: selectedCategory !== "All" ? selectedCategory : undefined,
        search: searchQuery || undefined,
      });
      setWorkflows(list);
    } catch (err: any) {
      console.error("Failed to load workflow history:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchHistory();
    }
  }, [isOpen, selectedCategory, searchQuery]);

  if (!isOpen) return null;

  const showToast = (type: "success" | "error", text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  // 1. Submit a new backup snapshot
  const handleCreateBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!backupMilestoneName.trim()) return;

    try {
      setIsSubmittingBackup(true);
      const payload: WorkflowBackupPayload = {
        milestone_name: backupMilestoneName.trim(),
        category: backupCategory,
        prompt: currentPrompt || "Workspace state checkpoint",
        change_summary: backupNotes.trim() || "Manual snapshot preserved to account database.",
        stage: currentStage,
        consultation_plan: currentPlan || undefined,
        generated_app: currentApp,
        sound_profile_snapshot: currentSoundProfile || undefined,
        author: "codygermain032@gmail.com",
      };

      const res = await backupWorkflowSnapshot(payload);
      if (res.success) {
        showToast("success", `Snapshot ${res.snapshot.version_tag} successfully backed up to database!`);
        setIsCreatingBackup(false);
        setBackupMilestoneName("");
        setBackupNotes("");
        fetchHistory();
      }
    } catch (err: any) {
      showToast("error", err.message || "Failed to create workflow backup");
    } finally {
      setIsSubmittingBackup(false);
    }
  };

  // 2. Perform Rollback
  const handleExecuteRollback = async () => {
    if (!rollbackTarget) return;

    try {
      setIsSubmittingRollback(true);
      const res = await rollbackWorkflow(rollbackTarget.id, rollbackReason);
      if (res.success) {
        // Restore UI state
        onRestoreState(res.restored_snapshot);
        showToast("success", res.message);
        setRollbackTarget(null);
        setRollbackReason("");
        fetchHistory();
      }
    } catch (err: any) {
      showToast("error", err.message || "Rollback failed");
    } finally {
      setIsSubmittingRollback(false);
    }
  };

  // 3. Toggle Pin
  const handleTogglePin = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await toggleWorkflowPin(id);
      fetchHistory();
    } catch (err: any) {
      showToast("error", "Failed to update pin status");
    }
  };

  // 4. Delete Snapshot
  const handleDeleteSnapshot = async (id: string, version: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Delete workflow snapshot ${version} from account database?`)) return;

    try {
      const res = await deleteWorkflowSnapshot(id);
      if (res.success) {
        showToast("success", res.message);
        fetchHistory();
      }
    } catch (err: any) {
      showToast("error", err.message || "Failed to delete snapshot");
    }
  };

  const handleExportSnapshotToDrive = async (item: WorkflowMemoryRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      showToast("success", `Uploading ${item.version_tag} to Google Drive...`);
      const authSt = getDriveAuthStatus();
      if (!authSt.authorized) {
        await authorizeGoogleDrive();
      }
      const uploaded = await uploadWorkflowSnapshotToDrive(item);
      showToast("success", `Exported "${uploaded.name}" to Google Drive folder!`);
    } catch (err: any) {
      showToast("error", "Google Drive export failed: " + (err.message || String(err)));
    }
  };

  const handleSyncSnapshotToFirestore = async (item: WorkflowMemoryRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await saveWorkflowToFirestore(item);
      showToast("success", `Synchronized ${item.version_tag} directly to Firestore!`);
    } catch (err: any) {
      showToast("error", "Firestore sync failed: " + (err.message || String(err)));
    }
  };

  // 5. Export Ledger
  const handleExportLedger = async () => {
    try {
      const data = await exportWorkflowLedger();
      const blob = new Blob([data.ledger_json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `forgeos_workflow_database_backup_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("success", `Exported ${data.total_snapshots} workflow memory snapshots to JSON.`);
    } catch (err: any) {
      showToast("error", "Failed to export workflow ledger");
    }
  };

  const handleCopyHash = (hash: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(hash);
    setCopiedHash(hash);
    setTimeout(() => setCopiedHash(null), 2000);
  };

  const categories = [
    "All",
    "Sound Synth",
    "App Architecture",
    "Code Generation",
    "Consultation",
    "Optimizer",
    "System Rollback",
    "Manual Checkpoint",
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#0C0C0E] border border-white/10 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden font-sans">
        {/* ======================================================== */}
        {/* MODAL HEADER: Title, Cloud Sync Status, Actions */}
        {/* ======================================================== */}
        <div className="p-5 border-b border-white/10 bg-[#121215] flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-400">
              <History className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-tight">
                  Workflow Memory & Database Backup Ledger
                </h2>
                <span className="text-[10px] font-mono font-bold bg-teal-500/10 text-teal-300 border border-teal-500/20 px-2 py-0.5 rounded-full">
                  {workflows.length} Snapshots
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
                <span>Detailed chronological memory of app creation workflows with 1-click rollback.</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  Database Backed Up
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsCreatingBackup(true)}
              className="bg-teal-500 hover:bg-teal-400 text-black px-3.5 py-2 rounded-xl text-xs font-mono font-bold tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
            >
              <Save className="w-3.5 h-3.5" />
              <span>BACKUP SNAPSHOT NOW</span>
            </button>

            <button
              onClick={handleExportLedger}
              title="Export database ledger as JSON"
              className="bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 px-3 py-2 rounded-xl text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>EXPORT JSON</span>
            </button>

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Feedback Alert Banner */}
        {statusMessage && (
          <div
            className={`px-5 py-2.5 text-xs font-mono flex items-center gap-2 border-b ${
              statusMessage.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"
                : "bg-rose-500/10 border-rose-500/20 text-rose-300"
            }`}
          >
            {statusMessage.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* ======================================================== */}
        {/* FILTER & SEARCH BAR */}
        {/* ======================================================== */}
        <div className="p-4 border-b border-white/5 bg-[#0e0e11] flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-teal-500/10 border-teal-500/40 text-teal-300 font-bold"
                    : "bg-white/5 border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search prompts, versions, milestones..."
              className="w-full bg-[#16161a] border border-white/10 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-500"
            />
          </div>
        </div>

        {/* ======================================================== */}
        {/* WORKFLOW TIMELINE LIST */}
        {/* ======================================================== */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {isLoading ? (
            <div className="py-16 text-center text-slate-500 font-mono text-xs flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-teal-400" />
              <span>Querying account database memory records...</span>
            </div>
          ) : workflows.length === 0 ? (
            <div className="py-16 text-center text-slate-500 font-mono text-xs space-y-2">
              <p>No workflow snapshots found matching filter criteria.</p>
              <button
                onClick={() => {
                  setSelectedCategory("All");
                  setSearchQuery("");
                }}
                className="text-teal-400 hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            workflows.map((item, idx) => {
              const isExpanded = expandedId === item.id;
              const isCurrent = idx === 0;

              return (
                <div
                  key={item.id}
                  className={`border rounded-xl transition-all ${
                    item.is_pinned
                      ? "bg-[#111115] border-teal-500/30"
                      : "bg-[#0f0f12] border-white/5 hover:border-white/10"
                  }`}
                >
                  {/* Card Header Bar */}
                  <div
                    onClick={() => setExpandedId(isExpanded ? null : item.id)}
                    className="p-4 flex items-center justify-between flex-wrap gap-3 cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Category Icon */}
                      <div
                        className={`p-2 rounded-lg shrink-0 ${
                          item.category === "Sound Synth"
                            ? "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                            : item.category === "Optimizer"
                            ? "bg-teal-500/10 text-teal-400 border border-teal-500/20"
                            : item.category === "Consultation"
                            ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                            : item.category === "System Rollback"
                            ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                            : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                        }`}
                      >
                        {item.category === "Sound Synth" ? (
                          <Music className="w-4 h-4" />
                        ) : item.category === "Optimizer" ? (
                          <Cpu className="w-4 h-4" />
                        ) : item.category === "Consultation" ? (
                          <Layers className="w-4 h-4" />
                        ) : item.category === "System Rollback" ? (
                          <RotateCcw className="w-4 h-4" />
                        ) : (
                          <Code2 className="w-4 h-4" />
                        )}
                      </div>

                      {/* Main Title & Version Info */}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono font-bold text-white tracking-tight">
                            {item.milestone_name}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-teal-300 font-bold border border-white/10">
                            {item.version_tag}
                          </span>
                          {isCurrent && (
                            <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                              CURRENT LIVE ACTIVE
                            </span>
                          )}
                          {item.is_pinned && (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 flex items-center gap-1">
                              <Pin className="w-2.5 h-2.5" /> PINNED
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-400 mt-1 line-clamp-1">
                          {item.change_summary}
                        </p>
                      </div>
                    </div>

                    {/* Right-side metadata & Rollback Trigger */}
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right hidden sm:block">
                        <span className="text-[11px] font-mono text-slate-400 block">
                          {item.timestamp}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 block">
                          by {item.author.split("@")[0]}
                        </span>
                      </div>

                      {/* Rollback Action Button */}
                      {!isCurrent && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setRollbackTarget(item);
                          }}
                          className="bg-white/5 hover:bg-teal-500 hover:text-black text-teal-300 border border-teal-500/30 px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>ROLLBACK</span>
                        </button>
                      )}

                      {/* Pin Toggle */}
                      <button
                        onClick={(e) => handleTogglePin(item.id, e)}
                        title={item.is_pinned ? "Unpin milestone" : "Pin milestone"}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          item.is_pinned
                            ? "text-teal-400 bg-teal-500/10"
                            : "text-slate-500 hover:text-slate-300 hover:bg-white/5"
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete */}
                      {workflows.length > 1 && (
                        <button
                          onClick={(e) => handleDeleteSnapshot(item.id, item.version_tag, e)}
                          title="Delete snapshot from ledger"
                          className="p-1.5 text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {/* Expand Chevron */}
                      <div className="text-slate-500">
                        {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </div>
                    </div>
                  </div>

                  {/* ======================================================== */}
                  {/* EXPANDED SNAPSHOT DETAILS */}
                  {/* ======================================================== */}
                  {isExpanded && (
                    <div className="px-5 pb-5 pt-2 border-t border-white/5 space-y-4 bg-[#0a0a0c]">
                      {/* Prompt & Change Diff */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-3 bg-[#121216] border border-white/5 rounded-xl space-y-1.5">
                          <span className="text-[10px] font-mono text-teal-400 uppercase tracking-wider block font-bold">
                            Ingested Creation Prompt:
                          </span>
                          <p className="text-xs text-slate-200 font-sans leading-relaxed italic">
                            "{item.prompt}"
                          </p>
                        </div>

                        <div className="p-3 bg-[#121216] border border-white/5 rounded-xl space-y-1.5">
                          <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider block font-bold">
                            Workflow State & Modifications:
                          </span>
                          <p className="text-xs text-slate-300 font-sans leading-relaxed">
                            {item.change_summary}
                          </p>
                        </div>
                      </div>

                      {/* DSP Sound Profile Details (if attached) */}
                      {item.sound_profile_snapshot && (
                        <div className="p-3.5 bg-purple-950/20 border border-purple-500/30 rounded-xl space-y-2">
                          <div className="flex items-center justify-between text-xs font-mono text-purple-300 font-bold">
                            <span className="flex items-center gap-1.5">
                              <Music className="w-3.5 h-3.5" />
                              <span>Preserved WebAudio DSP Profile: {item.sound_profile_snapshot.name}</span>
                            </span>
                            <span className="text-[10px] text-purple-400">
                              Waveform: {item.sound_profile_snapshot.waveform}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono text-slate-400 pt-1">
                            <div>Filter: <span className="text-purple-300 font-bold">{item.sound_profile_snapshot.filterFreq}Hz</span></div>
                            <div>Drive/Distortion: <span className="text-purple-300 font-bold">{Math.round((item.sound_profile_snapshot.distortion || 0) * 100)}%</span></div>
                            <div>Harmonic Ratios: <span className="text-purple-300 font-bold">{(item.sound_profile_snapshot.harmonicRatios || []).join(", ")}</span></div>
                            <div>Tempo / BPM: <span className="text-purple-300 font-bold">{item.dsp_tuning?.tempo || 120} BPM</span></div>
                          </div>
                        </div>
                      )}

                      {/* Snapshot Metrics & SHA-256 Provenance */}
                      <div className="p-3 bg-[#121216] border border-white/5 rounded-xl flex items-center justify-between flex-wrap gap-3 text-[11px] font-mono text-slate-400">
                        <div className="flex items-center gap-4 flex-wrap">
                          <span>Files: <strong className="text-slate-200">{item.metrics?.files_count || 5}</strong></span>
                          <span>LOC: <strong className="text-slate-200">{item.metrics?.lines_of_code || 750}</strong></span>
                          <span>OSS Packages: <strong className="text-slate-200">{item.metrics?.oss_packages_count || 4}</strong></span>
                          <span>Perf Score: <strong className="text-emerald-400">{item.metrics?.performance_score || 95}/100</strong></span>
                        </div>

                        <div className="flex items-center gap-2 text-[10px]">
                          <span>Hash:</span>
                          <button
                            onClick={(e) => handleCopyHash(item.backup_hash, e)}
                            className="bg-white/5 hover:bg-white/10 px-2 py-0.5 rounded text-teal-300 flex items-center gap-1 font-mono cursor-pointer"
                          >
                            <span>{item.backup_hash.slice(0, 16)}...</span>
                            {copiedHash === item.backup_hash ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Actions & Rollback */}
                      <div className="pt-2 flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={(e) => handleExportSnapshotToDrive(item, e)}
                            className="bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 px-3 py-1.5 rounded-lg text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
                            title="Export snapshot JSON directly to Google Drive"
                          >
                            <Cloud className="w-3.5 h-3.5 text-teal-400" />
                            <span>Save to Google Drive</span>
                          </button>

                          <button
                            onClick={(e) => handleSyncSnapshotToFirestore(item, e)}
                            className="bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 px-3 py-1.5 rounded-lg text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
                            title="Push directly to Firebase Firestore"
                          >
                            <Database className="w-3.5 h-3.5 text-teal-400" />
                            <span>Sync to Firestore</span>
                          </button>
                        </div>

                        {!isCurrent && (
                          <button
                            onClick={() => setRollbackTarget(item)}
                            className="bg-teal-500 hover:bg-teal-400 text-black px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>ROLLBACK APP & STATE TO {item.version_tag}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* ======================================================== */}
        {/* MODAL FOOTER */}
        {/* ======================================================== */}
        <div className="p-4 border-t border-white/10 bg-[#121215] flex items-center justify-between flex-wrap gap-3 text-xs font-mono text-slate-400">
          <div className="flex items-center gap-2">
            <Database className="w-3.5 h-3.5 text-teal-400" />
            <span>Account Database Ledger: <strong>codygermain032@gmail.com</strong></span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-500">Auto-Snapshot on every build & code modification</span>
            <button
              onClick={onClose}
              className="bg-white/10 hover:bg-white/20 text-white px-4 py-1.5 rounded-lg transition-colors cursor-pointer font-bold"
            >
              CLOSE
            </button>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 2. SUB-MODAL: CREATE NEW WORKFLOW BACKUP */}
      {/* ======================================================== */}
      {isCreatingBackup && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#121216] border border-teal-500/40 rounded-2xl w-full max-w-lg p-5 space-y-4 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Save className="w-4 h-4 text-teal-400" />
                <h3 className="text-sm font-bold text-white">Create Workflow Memory Snapshot</h3>
              </div>
              <button
                onClick={() => setIsCreatingBackup(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateBackup} className="space-y-3.5">
              <div>
                <label className="text-[11px] font-mono text-slate-300 block mb-1">
                  Milestone Name *
                </label>
                <input
                  type="text"
                  required
                  value={backupMilestoneName}
                  onChange={(e) => setBackupMilestoneName(e.target.value)}
                  placeholder="e.g., Preset Acoustical Timbre Tuning, Omega Direct-Rail Webhook Refactor"
                  className="w-full bg-[#18181d] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-slate-300 block mb-1">
                  Category
                </label>
                <select
                  value={backupCategory}
                  onChange={(e) => setBackupCategory(e.target.value as any)}
                  className="w-full bg-[#18181d] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-teal-400"
                >
                  <option value="Sound Synth">Sound Synth</option>
                  <option value="App Architecture">App Architecture</option>
                  <option value="Code Generation">Code Generation</option>
                  <option value="Consultation">Consultation</option>
                  <option value="Optimizer">Optimizer</option>
                  <option value="Manual Checkpoint">Manual Checkpoint</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-mono text-slate-300 block mb-1">
                  Notes & Change Summary
                </label>
                <textarea
                  rows={2}
                  value={backupNotes}
                  onChange={(e) => setBackupNotes(e.target.value)}
                  placeholder="Describe key adjustments made in this milestone..."
                  className="w-full bg-[#18181d] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
                />
              </div>

              <div className="p-3 bg-[#0d0d10] border border-white/5 rounded-xl text-[10px] font-mono text-slate-400 space-y-1">
                <span className="text-teal-400 font-bold block">Current State Included in Snapshot:</span>
                <div>• Prompt: "{currentPrompt.slice(0, 45)}..."</div>
                <div>• Stage: {currentStage.toUpperCase()}</div>
                <div>• Code Files: {currentApp.files.length} modules</div>
                {currentSoundProfile && <div>• DSP Instrument: {currentSoundProfile.name}</div>}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingBackup(false)}
                  className="px-4 py-2 rounded-xl text-xs font-mono text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingBackup}
                  className="bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-black px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {isSubmittingBackup ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  <span>SAVE SNAPSHOT</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. SUB-MODAL: ROLLBACK CONFIRMATION */}
      {/* ======================================================== */}
      {rollbackTarget && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-[#121216] border border-amber-500/40 rounded-2xl w-full max-w-lg p-5 space-y-4 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-2 text-amber-400">
              <RotateCcw className="w-5 h-5" />
              <h3 className="text-sm font-bold text-white">Confirm Workflow Rollback</h3>
            </div>

            <div className="space-y-2 text-xs text-slate-300 leading-relaxed font-sans">
              <p>
                Are you sure you want to roll back the entire application creation workflow to:
              </p>
              <div className="p-3 bg-[#18181d] border border-amber-500/20 rounded-xl space-y-1 font-mono text-xs">
                <div className="text-amber-300 font-bold">{rollbackTarget.version_tag}: {rollbackTarget.milestone_name}</div>
                <div className="text-slate-400 text-[11px]">{rollbackTarget.timestamp} • Category: {rollbackTarget.category}</div>
              </div>
              <p className="text-slate-400 text-[11px]">
                This will restore all prompts, code modules, consultation plans, and DSP synthesizer profiles from this exact timestamp. A new rollback audit entry will be logged into the database.
              </p>
            </div>

            <div>
              <label className="text-[11px] font-mono text-slate-300 block mb-1">
                Rollback Reason (Optional Audit Log):
              </label>
              <input
                type="text"
                value={rollbackReason}
                onChange={(e) => setRollbackReason(e.target.value)}
                placeholder="e.g., Reverting experimental sound parameter changes"
                className="w-full bg-[#18181d] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRollbackTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-mono text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteRollback}
                disabled={isSubmittingRollback}
                className="bg-amber-500 hover:bg-amber-400 text-black px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {isSubmittingRollback ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="w-3.5 h-3.5" />
                )}
                <span>CONFIRM & EXECUTE ROLLBACK</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
