import React, { useState, useEffect, useRef } from "react";
import {
  GeneratedApp,
  OssRecommendation,
  AppConsultationPlan,
  SavedIdeaRecord,
  WorkflowMemoryRecord,
  DeploymentGuardrailState,
  GlobalSearchProjectItem,
} from "../../types";
import { DEFAULT_OSS_CATALOG, INITIAL_PRESET_APPS, SAMPLE_GENERATED_APP } from "../../data/initialData";
import { INITIAL_GUARDRAIL_STATE } from "../../data/pipelineData";
import { AppConsultationView } from "./AppConsultationView";
import { CodeWorkspace } from "./CodeWorkspace";
import { AppPreview, FullscreenAppModal } from "./AppPreview";
import { WorkflowMemoryModal } from "./WorkflowMemoryModal";
import { MultiEngineModal } from "./MultiEngineModal";
import { VideoBugFixerModal } from "./VideoBugFixerModal";
import { VerificationAgentModal } from "./VerificationAgentModal";
import { SuggestionProblemSolverModal } from "./SuggestionProblemSolverModal";
import { WorkflowPipelineModal } from "./WorkflowPipelineModal";
import { SelfHealingRunnerModal } from "./SelfHealingRunnerModal";
import { GitHubExportModal } from "./GitHubExportModal";
import {
  buildApp,
  consultApp,
  backupWorkflowSnapshot,
  getLastOllamaNotice,
} from "../../services/api";
import {
  probeBrowserOllama,
  saveOllamaModel,
  getSavedOllamaModel,
  getCustomOllamaUrl,
  saveCustomOllamaUrl,
  type BrowserOllamaStatus,
} from "../../services/localOllama";
import { safeLocalStorage } from "../../utils/storage";

import {
  Sparkles,
  Wand2,
  Cpu,
  Layers,
  ArrowRight,
  Code2,
  CheckCircle2,
  Zap,
  Play,
  RotateCcw,
  ShoppingBag,
  Music,
  Activity,
  CalendarCheck,
  Search,
  MessageSquarePlus,
  Compass,
  History,
  Save,
  Trash2,
  X,
  ExternalLink,
  Clock,
  BookOpen,
  Maximize2,
  Smartphone,
  Check,
  Database,
  ShieldCheck,
  Users,
  Bot,
  GitPullRequest,
  Video,
  FileVideo,
  Lightbulb,
  Github,
  RefreshCw,
} from "lucide-react";




interface AppBuilderViewProps {
  onOpenCodeEnhancer: () => void;
  onOpenOnboardingModal: () => void;
  searchQuery?: string;
  selectedGlobalProject?: GlobalSearchProjectItem | null;
  onClearSelectedProject?: () => void;
}

type BuilderStage = "prompt" | "consultation" | "built";

const STORAGE_KEYS = {
  PROMPT: "forgeos_builder_prompt",
  STAGE: "forgeos_builder_stage",
  CONSULTATION: "forgeos_builder_consultation",
  APP: "forgeos_builder_app",
  VIEW_MODE: "forgeos_builder_view_mode",
  HISTORY: "forgeos_saved_ideas_history",
  LAST_SAVED: "forgeos_builder_last_saved",
};

export const AppBuilderView: React.FC<AppBuilderViewProps> = ({
  onOpenCodeEnhancer,
  onOpenOnboardingModal,
  searchQuery,
  selectedGlobalProject,
  onClearSelectedProject,
}) => {
  // Initialize state from safeLocalStorage if available
  const [stage, setStage] = useState<BuilderStage>(() => {
    const saved = safeLocalStorage.getItem(STORAGE_KEYS.STAGE);
    return (saved as BuilderStage) || "prompt";
  });

  const [prompt, setPrompt] = useState<string>(() => {
    return safeLocalStorage.getItem(STORAGE_KEYS.PROMPT) || "";
  });

  const [targetPlatform] = useState("React 19 + TypeScript + Tailwind CSS");

  const [consultationPlan, setConsultationPlan] = useState<AppConsultationPlan | null>(() => {
    try {
      const saved = safeLocalStorage.getItem(STORAGE_KEYS.CONSULTATION);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [currentApp, setCurrentApp] = useState<GeneratedApp>(() => {
    try {
      const saved = safeLocalStorage.getItem(STORAGE_KEYS.APP);
      return saved ? JSON.parse(saved) : SAMPLE_GENERATED_APP;
    } catch {
      return SAMPLE_GENERATED_APP;
    }
  });

  const [activeViewMode, setActiveViewMode] = useState<"preview" | "code">(() => {
    const saved = safeLocalStorage.getItem(STORAGE_KEYS.VIEW_MODE);
    return (saved as "preview" | "code") || "preview";
  });

  const [savedIdeasHistory, setSavedIdeasHistory] = useState<SavedIdeaRecord[]>(() => {
    try {
      const saved = safeLocalStorage.getItem(STORAGE_KEYS.HISTORY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isConsulting, setIsConsulting] = useState(false);
  const [isBuilding, setIsBuilding] = useState(false);
  const [builderError, setBuilderError] = useState<string | null>(null);
  const [ollamaNotice, setOllamaNotice] = useState<string | null>(null);
  const [ollamaStatus, setOllamaStatus] = useState<BrowserOllamaStatus | null>(null);
  const [isProbingOllama, setIsProbingOllama] = useState(false);
  const [selectedOllamaModel, setSelectedOllamaModel] = useState<string>(() => getSavedOllamaModel() || "");
  const [showOllamaConfig, setShowOllamaConfig] = useState(false);
  const [customOllamaEndpoint, setCustomOllamaEndpoint] = useState<string>(() => getCustomOllamaUrl());

  const checkBrowserOllama = async () => {
    setIsProbingOllama(true);
    try {
      const status = await probeBrowserOllama(2000);
      setOllamaStatus(status);
      if (status.selectedModel) {
        setSelectedOllamaModel(status.selectedModel);
        saveOllamaModel(status.selectedModel);
      }
    } finally {
      setIsProbingOllama(false);
    }
  };

  useEffect(() => {
    checkBrowserOllama();
  }, []);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isWorkflowMemoryModalOpen, setIsWorkflowMemoryModalOpen] = useState(false);
  const [isMultiEngineModalOpen, setIsMultiEngineModalOpen] = useState(false);
  const [isVideoBugFixerOpen, setIsVideoBugFixerOpen] = useState(false);
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
  const [isSuggestionModalOpen, setIsSuggestionModalOpen] = useState(false);
  const [isPipelineModalOpen, setIsPipelineModalOpen] = useState(false);
  const [isSelfHealingModalOpen, setIsSelfHealingModalOpen] = useState(false);
  const [isGitHubExportModalOpen, setIsGitHubExportModalOpen] = useState(false);
  const [isFullscreenPreviewOpen, setIsFullscreenPreviewOpen] = useState(false);

  const [guardrailState, setGuardrailState] = useState<DeploymentGuardrailState>(() => {
    try {
      const saved = safeLocalStorage.getItem("forgeos_guardrail_state");
      return saved ? JSON.parse(saved) : INITIAL_GUARDRAIL_STATE;
    } catch {
      return INITIAL_GUARDRAIL_STATE;
    }
  });

  const handleUpdateGuardrailState = (newState: DeploymentGuardrailState) => {
    setGuardrailState(newState);
    safeLocalStorage.setItem("forgeos_guardrail_state", JSON.stringify(newState));
    triggerAutoSavePing();
  };

  const [historySearchQuery, setHistorySearchQuery] = useState(searchQuery || "");

  useEffect(() => {
    if (searchQuery !== undefined) {
      setHistorySearchQuery(searchQuery);
    }
  }, [searchQuery]);

  useEffect(() => {
    if (!selectedGlobalProject) return;
    const nextPrompt = selectedGlobalProject.prompt || selectedGlobalProject.description || selectedGlobalProject.name;
    setPrompt(nextPrompt);
    safeLocalStorage.setItem(STORAGE_KEYS.PROMPT, nextPrompt);

    if (selectedGlobalProject.consultationPlan) {
      setConsultationPlan(selectedGlobalProject.consultationPlan);
      safeLocalStorage.setItem(STORAGE_KEYS.CONSULTATION, JSON.stringify(selectedGlobalProject.consultationPlan));
    }

    if (selectedGlobalProject.generatedApp) {
      setCurrentApp(selectedGlobalProject.generatedApp);
      safeLocalStorage.setItem(STORAGE_KEYS.APP, JSON.stringify(selectedGlobalProject.generatedApp));
      setStage("built");
      safeLocalStorage.setItem(STORAGE_KEYS.STAGE, "built");
    } else if (selectedGlobalProject.consultationPlan) {
      setStage("consultation");
      safeLocalStorage.setItem(STORAGE_KEYS.STAGE, "consultation");
    } else {
      setStage("prompt");
      safeLocalStorage.setItem(STORAGE_KEYS.STAGE, "prompt");
    }

    onClearSelectedProject?.();
  }, [selectedGlobalProject, onClearSelectedProject]);

  const [lastSavedTime, setLastSavedTime] = useState<string>(() => {
    return safeLocalStorage.getItem(STORAGE_KEYS.LAST_SAVED) || "just now";
  });
  const [justSavedNotification, setJustSavedNotification] = useState(false);

  // Handle application produced via Multi-AI consensus
  const handleAppCoProduced = (app: GeneratedApp, consensusInfo?: any) => {
    setCurrentApp(app);
    safeLocalStorage.setItem(STORAGE_KEYS.APP, JSON.stringify(app));
    setStage("built");
    safeLocalStorage.setItem(STORAGE_KEYS.STAGE, "built");
    triggerAutoSavePing();

    // Auto-backup to workflow memory ledger
    backupWorkflowSnapshot({
      milestone_name: `Co-Produced: ${app.appName} (Multi-AI Consensus)`,
      category: "Multi-AI Co-Production",
      prompt: prompt || app.summary,
      change_summary: `Synthesized via Multi-AI Engine Consensus. Packages: ${app.oss_integrated.join(", ")}`,
      stage: "built",
      generated_app: app,
    }).catch((err) => console.warn("Auto-backup failed:", err));
  };

  // Handle fix applied via Screen Recording Multimodal Vision AI
  const handleApplyVideoBugFix = (fixedApp: GeneratedApp, fixSummary: string) => {
    if (fixedApp) {
      setCurrentApp(fixedApp);
      safeLocalStorage.setItem(STORAGE_KEYS.APP, JSON.stringify(fixedApp));
    }
    triggerAutoSavePing();

    // Auto-backup to workflow memory ledger
    backupWorkflowSnapshot({
      milestone_name: `Video Bug Fix: ${currentApp.appName}`,
      category: "Code Generation",
      prompt: prompt || currentApp.summary,
      change_summary: fixSummary || "Master Developer visual bug fix applied via screen recording inspection.",
      stage: "built",
      generated_app: fixedApp || currentApp,
    }).catch((err) => console.warn("Auto-backup failed:", err));
  };

  // Restore snapshot from the Account Database Workflow Memory ledger
  const handleRestoreWorkflowSnapshot = (snapshot: WorkflowMemoryRecord) => {
    setPrompt(snapshot.prompt);
    safeLocalStorage.setItem(STORAGE_KEYS.PROMPT, snapshot.prompt);

    if (snapshot.consultation_plan) {
      setConsultationPlan(snapshot.consultation_plan);
      safeLocalStorage.setItem(STORAGE_KEYS.CONSULTATION, JSON.stringify(snapshot.consultation_plan));
    }

    if (snapshot.generated_app) {
      setCurrentApp(snapshot.generated_app);
      safeLocalStorage.setItem(STORAGE_KEYS.APP, JSON.stringify(snapshot.generated_app));
    }

    setStage(snapshot.stage);
    safeLocalStorage.setItem(STORAGE_KEYS.STAGE, snapshot.stage);
    triggerAutoSavePing();
  };

  // Helper to format current time
  const getFormattedTime = () => {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  // Trigger visual auto-save ping
  const triggerAutoSavePing = () => {
    const timeStr = getFormattedTime();
    setLastSavedTime(timeStr);
    safeLocalStorage.setItem(STORAGE_KEYS.LAST_SAVED, timeStr);
    setJustSavedNotification(true);
    setTimeout(() => setJustSavedNotification(false), 2000);
  };

  // 1. Auto-save prompt on change
  const handlePromptChange = (val: string) => {
    setPrompt(val);
    if (builderError) setBuilderError(null);
    safeLocalStorage.setItem(STORAGE_KEYS.PROMPT, val);
    triggerAutoSavePing();

    // Also update/record in ideas history if there's meaningful content
    if (val.trim().length > 10) {
      saveToHistoryLedger(val, stage, consultationPlan || undefined, currentApp);
    }
  };

  // 2. Helper to record ideas in the history ledger
  const saveToHistoryLedger = (
    promptText: string,
    currentStage: BuilderStage,
    plan?: AppConsultationPlan,
    app?: GeneratedApp
  ) => {
    if (!promptText.trim()) return;

    setSavedIdeasHistory((prev) => {
      const now = new Date().toISOString();
      const title = plan?.interpreted_title || app?.appName || promptText.slice(0, 45) + "...";
      const summary = plan?.vision_summary || app?.summary || promptText;

      // Find existing or create new
      const existingIdx = prev.findIndex(
        (item) => item.prompt.trim().toLowerCase() === promptText.trim().toLowerCase()
      );

      let updatedList: SavedIdeaRecord[];
      if (existingIdx >= 0) {
        const existing = prev[existingIdx];
        const updatedItem: SavedIdeaRecord = {
          ...existing,
          timestamp: now,
          stage: currentStage,
          title,
          summary,
          consultationPlan: plan || existing.consultationPlan,
          generatedApp: app || existing.generatedApp,
        };
        updatedList = [updatedItem, ...prev.filter((_, i) => i !== existingIdx)];
      } else {
        const newItem: SavedIdeaRecord = {
          id: `idea_${Date.now()}`,
          timestamp: now,
          prompt: promptText,
          stage: currentStage,
          title,
          summary,
          consultationPlan: plan,
          generatedApp: app,
        };
        updatedList = [newItem, ...prev.slice(0, 19)]; // Keep latest 20 ideas
      }

      safeLocalStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(updatedList));
      return updatedList;
    });
  };

  // 3. Auto-save stage changes
  useEffect(() => {
    safeLocalStorage.setItem(STORAGE_KEYS.STAGE, stage);
    triggerAutoSavePing();
  }, [stage]);

  // 4. Auto-save consultation plan changes
  const handleUpdateConsultation = (updated: AppConsultationPlan) => {
    setConsultationPlan(updated);
    safeLocalStorage.setItem(STORAGE_KEYS.CONSULTATION, JSON.stringify(updated));
    triggerAutoSavePing();
    saveToHistoryLedger(prompt, "consultation", updated, currentApp);
  };

  // 5. Auto-save view mode
  const handleViewModeChange = (mode: "preview" | "code") => {
    setActiveViewMode(mode);
    safeLocalStorage.setItem(STORAGE_KEYS.VIEW_MODE, mode);
  };

  // Quick Inspiration Starters
  const STARTER_IDEAS = [
    {
      title: "Kanban Task & Sprint Board",
      category: "Project Management",
      prompt: "Build a Kanban task board with To Do, In Progress, Review, and Done columns, priority badges, keyword search, and instant task creation.",
      icon: Layers,
      tag: "Kanban + Search",
    },
    {
      title: "Pomodoro Focus Timer & Task Queue",
      category: "Productivity",
      prompt: "Build a Pomodoro focus timer with a circular countdown ring, work/break cycle presets, WebAudio chime, and integrated session task checklist.",
      icon: Clock,
      tag: "Timer + WebAudio",
    },
    {
      title: "Personal Budget & Expense Tracker",
      category: "Finance & Ledger",
      prompt: "Build a budget and expense tracker with net balance KPIs, category spending breakdown bars, transaction filtering, and CSV ledger export.",
      icon: Activity,
      tag: "Budget + CSV",
    },
    {
      title: "Client Booking & Appointment Portal",
      category: "Scheduling & CRM",
      prompt: "Build a service booking portal for scheduling client appointments, reserving open time slots, and managing confirmation statuses.",
      icon: CalendarCheck,
      tag: "Slots + Scheduler",
    },
  ];

  // 1. Submit Initial Prompt -> Consult AI Agent
  const handleStartConsultation = async (customPrompt?: string) => {
    const textToUse = customPrompt || prompt;
    if (!textToUse.trim()) return;

    setBuilderError(null);
    setOllamaNotice(null);
    setIsConsulting(true);
    try {
      const plan = await consultApp(textToUse);
      setOllamaNotice(getLastOllamaNotice());
      setConsultationPlan(plan);
      setPrompt(textToUse);
      setStage("consultation");

      // Auto-save plan & prompt
      safeLocalStorage.setItem(STORAGE_KEYS.PROMPT, textToUse);
      safeLocalStorage.setItem(STORAGE_KEYS.CONSULTATION, JSON.stringify(plan));
      safeLocalStorage.setItem(STORAGE_KEYS.STAGE, "consultation");
      triggerAutoSavePing();
      saveToHistoryLedger(textToUse, "consultation", plan, currentApp);
    } catch (err: any) {
      console.error("Consultation failed", err);
      setBuilderError(err?.message || "Failed to analyze your prompt. Please try again.");
    } finally {
      setIsConsulting(false);
    }
  };

  // 1b. Direct 1-Click Build (Prompt -> Live App immediately)
  const handleDirectBuild = async (customPrompt?: string) => {
    const textToUse = customPrompt || prompt;
    if (!textToUse.trim()) return;

    setBuilderError(null);
    setOllamaNotice(null);
    setIsBuilding(true);
    try {
      const generated = await buildApp(textToUse.trim(), ["react@19", "lucide-react", "tailwindcss"], targetPlatform);
      setOllamaNotice(getLastOllamaNotice());
      setCurrentApp(generated);
      setPrompt(textToUse);
      setStage("built");
      setActiveViewMode("preview");

      safeLocalStorage.setItem(STORAGE_KEYS.PROMPT, textToUse);
      safeLocalStorage.setItem(STORAGE_KEYS.APP, JSON.stringify(generated));
      safeLocalStorage.setItem(STORAGE_KEYS.STAGE, "built");
      triggerAutoSavePing();
      saveToHistoryLedger(textToUse, "built", consultationPlan || undefined, generated);

      backupWorkflowSnapshot({
        milestone_name: `${generated.appName || "Application"} Built`,
        category: "Code Generation",
        prompt: textToUse,
        change_summary: `Direct synthesis generated ${generated.files.length} files (${generated.appCategory || "custom"}).`,
        stage: "built",
        generated_app: generated,
      }).catch(() => undefined);
    } catch (err: any) {
      console.error("Direct build failed", err);
      setBuilderError(err?.message || "Failed to build application from your prompt. Please try again.");
    } finally {
      setIsBuilding(false);
    }
  };

  // 2. Synthesize Application from Tailored Plan
  const handleSynthesizeApp = async () => {
    if (!consultationPlan) return;

    setBuilderError(null);
    setOllamaNotice(null);
    setIsBuilding(true);
    const selectedOss = consultationPlan.curated_oss_stack
      .filter((p) => p.is_selected !== false)
      .map((p) => p.package_name);

    // Build rich composite prompt including user's chosen probing answers
    const answersText = consultationPlan.probing_questions
      .map((q) => {
        const chosenOpt = q.options.find((o) => o.id === q.selected_option_id);
        return `- ${q.question}: ${chosenOpt ? chosenOpt.label : "Default setup"}`;
      })
      .join("\n");

    const enrichedPrompt = `${consultationPlan.user_initial_prompt}\n\nArchitecture & Preferences:\n${answersText}`;

    try {
      const generated = await buildApp(enrichedPrompt, selectedOss, targetPlatform);
      setOllamaNotice(getLastOllamaNotice());
      setCurrentApp(generated);
      setStage("built");
      setActiveViewMode("preview");

      // Auto-save built state
      safeLocalStorage.setItem(STORAGE_KEYS.APP, JSON.stringify(generated));
      safeLocalStorage.setItem(STORAGE_KEYS.STAGE, "built");
      triggerAutoSavePing();
      saveToHistoryLedger(prompt, "built", consultationPlan, generated);

      // Automatic Account Database Workflow Backup
      backupWorkflowSnapshot({
        milestone_name: `${generated.appName || "Application"} Synthesized`,
        category: "Code Generation",
        prompt: enrichedPrompt,
        change_summary: `Synthesized with ${selectedOss.length} OSS packages and ${generated.files.length} code files.`,
        stage: "built",
        consultation_plan: consultationPlan,
        generated_app: generated,
        author: "codygermain032@gmail.com",
      }).catch((e) => console.log("Workflow backup auto-synced:", e));
    } catch (err: any) {
      console.error("App build API error:", err);
      setBuilderError(err?.message || "Synthesis service is temporarily unreachable. Please retry.");
    } finally {
      setIsBuilding(false);
    }
  };

  // Reset back to clean prompt screen while preserving saved ledger
  const handleResetToPrompt = () => {
    // Keep in ledger before resetting active
    if (prompt.trim()) {
      saveToHistoryLedger(prompt, stage, consultationPlan || undefined, currentApp);
    }
    setStage("prompt");
    safeLocalStorage.setItem(STORAGE_KEYS.STAGE, "prompt");
    triggerAutoSavePing();
  };

  // Restore an idea from the saved ideas history
  const handleRestoreIdea = (record: SavedIdeaRecord) => {
    setPrompt(record.prompt);
    safeLocalStorage.setItem(STORAGE_KEYS.PROMPT, record.prompt);

    if (record.consultationPlan) {
      setConsultationPlan(record.consultationPlan);
      safeLocalStorage.setItem(STORAGE_KEYS.CONSULTATION, JSON.stringify(record.consultationPlan));
    }

    if (record.generatedApp) {
      setCurrentApp(record.generatedApp);
      safeLocalStorage.setItem(STORAGE_KEYS.APP, JSON.stringify(record.generatedApp));
    }

    setStage(record.stage);
    safeLocalStorage.setItem(STORAGE_KEYS.STAGE, record.stage);
    setIsHistoryOpen(false);
    triggerAutoSavePing();
  };

  // Delete an idea from history
  const handleDeleteHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedIdeasHistory((prev) => {
      const filtered = prev.filter((item) => item.id !== id);
      safeLocalStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(filtered));
      return filtered;
    });
  };

  // Filtered history list
  const filteredHistory = savedIdeasHistory.filter((item) => {
    const q = historySearchQuery.toLowerCase();
    return (
      item.prompt.toLowerCase().includes(q) ||
      (item.title && item.title.toLowerCase().includes(q)) ||
      (item.summary && item.summary.toLowerCase().includes(q))
    );
  });

  // ==========================================
  // STAGE 1: CLEAN INITIAL FOCUSED SCREEN
  // ==========================================
  if (stage === "prompt") {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center max-w-3xl mx-auto px-4 py-8 relative">
        {/* Saved Ideas Drawer / Modal */}
        {isHistoryOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-[#0D0D0F] border border-subtle rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
              {/* Header */}
              <div className="p-5 border-b border-subtle flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-teal-500/10 text-teal-400">
                    <History className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Auto-Saved Ideas & Progress Ledger</h3>
                    <p className="text-xs text-slate-400">
                      All your previous app ideas, consultation plans, and generated apps are safely preserved.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsHistoryOpen(false)}
                  className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Search */}
              <div className="p-4 border-b border-subtle bg-[#080809]">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={historySearchQuery}
                    onChange={(e) => setHistorySearchQuery(e.target.value)}
                    placeholder="Search saved ideas and architecture blueprints..."
                    className="w-full bg-[#121215] border border-subtle rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-teal-500/50 font-sans"
                  />
                </div>
              </div>

              {/* List */}
              <div className="p-4 overflow-y-auto space-y-3 flex-1">
                {filteredHistory.length === 0 ? (
                  <div className="text-center py-12 space-y-2">
                    <BookOpen className="w-8 h-8 text-slate-600 mx-auto" />
                    <p className="text-sm text-slate-400 font-medium">No saved ideas found</p>
                    <p className="text-xs text-slate-600">Start typing an idea in the box and it will automatically save here.</p>
                  </div>
                ) : (
                  filteredHistory.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleRestoreIdea(item)}
                      className="p-4 rounded-xl bg-[#121215] hover:bg-[#18181D] border border-subtle hover:border-teal-500/50 transition-all cursor-pointer group flex items-start justify-between gap-4 shadow-sm"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-200 group-hover:text-teal-300 transition-colors">
                            {item.title || "App Idea"}
                          </span>
                          <span
                            className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded ${
                              item.stage === "built"
                                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                                : item.stage === "consultation"
                                ? "bg-teal-500/15 text-teal-300 border border-teal-500/30"
                                : "bg-white/5 text-slate-400"
                            }`}
                          >
                            {item.stage === "built" ? "Synthesized Code" : item.stage === "consultation" ? "Architecture Ready" : "Draft Idea"}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(item.timestamp).toLocaleDateString()} at {new Date(item.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                          "{item.prompt}"
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={(e) => handleDeleteHistoryItem(item.id, e)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                          title="Delete from history"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <span className="px-3 py-1.5 rounded-lg bg-teal-500/10 text-teal-400 text-xs font-mono font-semibold group-hover:bg-teal-500 group-hover:text-black transition-all flex items-center gap-1">
                          <span>Restore</span>
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-subtle bg-[#080809] flex items-center justify-between text-xs text-slate-500 font-mono">
                <span>{savedIdeasHistory.length} total preserved ideas</span>
                <button
                  onClick={() => setIsHistoryOpen(false)}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="w-full space-y-8 text-center">
          {/* Main Direct Headline & Auto-Save Badge */}
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-2 flex-wrap mb-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-400 text-xs font-mono tracking-widest uppercase">
                <Sparkles className="w-3.5 h-3.5 text-teal-300" />
                <span>AI Software Architect & Open Source Matchmaker</span>
              </div>

              {/* Live Auto-Save Pill */}
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono transition-all ${
                  justSavedNotification
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 glow-teal-sm scale-105"
                    : "bg-white/5 text-slate-400 border border-subtle"
                }`}
              >
                <Save className="w-3.5 h-3.5 text-emerald-400" />
                <span>Auto-Saved {lastSavedTime}</span>
              </div>

              {/* 5-Stage Workflow Pipeline & Quality Guardrails Trigger */}
              <button
                onClick={() => setIsPipelineModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/40 text-xs font-mono font-bold transition-all cursor-pointer shadow-[0_0_15px_rgba(45,212,191,0.2)]"
              >
                <Layers className="w-3.5 h-3.5 text-teal-400" />
                <span>5-Stage Lifecycle & Guardrails</span>
                <span
                  className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-bold uppercase ${
                    guardrailState.is_public_deploy_locked
                      ? "bg-amber-500/20 text-amber-300"
                      : "bg-emerald-500/20 text-emerald-300"
                  }`}
                >
                  {guardrailState.is_public_deploy_locked ? "Testers Only" : "Ready"}
                </span>
              </button>

              {/* Workflow Database Memory & Rollback System */}
              <button
                onClick={() => setIsWorkflowMemoryModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-mono transition-colors cursor-pointer"
              >
                <Database className="w-3.5 h-3.5 text-teal-400" />
                <span>Workflow Memory Ledger</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              </button>

              {/* History Ledger Trigger */}
              {savedIdeasHistory.length > 0 && (
                <button
                  onClick={() => setIsHistoryOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 hover:bg-teal-500/10 text-slate-300 hover:text-teal-300 border border-subtle hover:border-teal-500/30 text-xs font-mono transition-colors cursor-pointer"
                >
                  <History className="w-3.5 h-3.5 text-teal-400" />
                  <span>Drafts ({savedIdeasHistory.length})</span>
                </button>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif italic text-white tracking-tight leading-tight">
              What kind of app do you want to build?
            </h1>

            <p className="text-sm sm:text-base text-slate-400 max-w-xl mx-auto font-sans leading-relaxed">
              Describe your idea in plain words. Most people don't know what libraries they need—we will analyze your request, formulate a solution, and curate the best open-source software from GitHub to create it.
            </p>
          </div>

          {/* Prominent Input Area */}
          <div className="bg-[#0D0D0F] border border-subtle hover:border-teal-500/40 rounded-2xl p-3 sm:p-4 shadow-[0_0_35px_rgba(0,0,0,0.8)] transition-all focus-within:border-teal-500/60 focus-within:shadow-[0_0_25px_rgba(45,212,191,0.15)] text-left">
            <textarea
              id="initial-app-prompt"
              value={prompt}
              onChange={(e) => handlePromptChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && prompt.trim()) {
                  e.preventDefault();
                  handleStartConsultation();
                }
              }}
              rows={3}
              placeholder="e.g. I want an app that lets music creators make beats with drum pads, adjust reverb effects, and sell sound packs with 1-click test checkout..."
              className="w-full bg-transparent border-none text-sm sm:text-base text-slate-100 placeholder:text-slate-600 focus:ring-0 outline-none resize-none font-sans leading-relaxed p-2"
              autoFocus
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-subtle/60 px-2">
              <div className="flex items-center gap-3 text-[11px] text-slate-500 font-mono">
                <span className="flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-teal-400" />
                  <span>Press Enter or click to architect solution</span>
                </span>
                {prompt.trim() && (
                  <span className="hidden sm:inline-flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Progress saved</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {prompt.trim() && (
                  <button
                    onClick={() => {
                      setPrompt("");
                      safeLocalStorage.setItem(STORAGE_KEYS.PROMPT, "");
                      triggerAutoSavePing();
                    }}
                    className="text-xs text-slate-500 hover:text-slate-300 px-2.5 py-1.5 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                )}

                <button
                  id="btn-video-bug-fixer-prompt"
                  onClick={() => setIsVideoBugFixerOpen(true)}
                  className="bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/30 text-teal-300 font-mono font-medium text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                  title="Upload screen recording or video walkthrough for master AI inspection & code fix"
                >
                  <Video className="w-3.5 h-3.5 text-teal-400" />
                  <span className="hidden sm:inline">Upload</span> Video Walkthrough
                </button>

                <button
                  id="btn-multi-ai-coproduction"
                  onClick={() => setIsMultiEngineModalOpen(true)}
                  className="bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/30 text-teal-300 font-mono font-medium text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                  title="Orchestrate DeepSeek-R1 (Code/AST) & Llama-3.2 (Prose) on 127.0.0.1:11434"
                >
                  <Users className="w-3.5 h-3.5 text-teal-400" />
                  <span className="hidden sm:inline">Local AI</span> Studio
                </button>

                <button
                  id="btn-direct-build-app"
                  onClick={() => handleDirectBuild()}
                  disabled={isBuilding || isConsulting || !prompt.trim()}
                  className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-black font-mono font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl flex items-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.25)] transition-all cursor-pointer uppercase tracking-wider"
                  title="Skip tailoring questions and build the interactive app right away"
                >
                  {isBuilding ? (
                    <>
                      <Cpu className="w-4 h-4 animate-spin text-black" />
                      <span>Building App...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 text-black" />
                      <span>Build App Now</span>
                    </>
                  )}
                </button>

                <button
                  id="btn-find-app-solution"
                  onClick={() => handleStartConsultation()}
                  disabled={isConsulting || isBuilding || !prompt.trim()}
                  className="bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-black font-mono font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl flex items-center gap-2 shadow-[0_0_20px_rgba(45,212,191,0.25)] transition-all cursor-pointer uppercase tracking-wider"
                >
                  {isConsulting ? (
                    <>
                      <Cpu className="w-4 h-4 animate-spin text-black" />
                      <span>Architecting...</span>
                    </>
                  ) : (
                    <>
                      <span>Architect Solution</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
            {builderError && (
              <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-mono text-left">
                {builderError}
              </div>
            )}

            {/* Browser-Direct PC Ollama Loopback Bar (127.0.0.1:11434) */}
            <div className="mt-3 pt-3 border-t border-subtle/60 px-2 space-y-2 text-left">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  {ollamaStatus?.reachable && ollamaStatus.models.length > 0 ? (
                    <>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-lg">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span>PC Ollama Connected ({ollamaStatus.endpoint.replace(/^https?:\/\//, "")})</span>
                      </span>
                      <select
                        aria-label="Select local Ollama model"
                        value={selectedOllamaModel}
                        onChange={(e) => {
                          setSelectedOllamaModel(e.target.value);
                          saveOllamaModel(e.target.value);
                        }}
                        className="bg-[#121215] border border-teal-500/30 rounded-lg px-2.5 py-1 text-[11px] font-mono text-teal-200 focus:outline-none focus:border-teal-400 cursor-pointer"
                      >
                        {ollamaStatus.models.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </>
                  ) : ollamaStatus?.reachable ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-lg">
                      <Cpu className="w-3.5 h-3.5 text-amber-400" />
                      <span>
                        PC Ollama reachable at {ollamaStatus.endpoint}, 0 models pulled — run{" "}
                        <code className="text-amber-200">ollama pull qwen3.5:4b</code>
                      </span>
                    </span>
                  ) : (
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-amber-300">
                        <Cpu className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>
                          {ollamaStatus?.inIframe
                            ? "AI Studio iframe blocks Chrome → 127.0.0.1 access. Open ForgeOS in its own tab and set OLLAMA_ORIGINS=*."
                            : ollamaStatus?.reason ||
                              "Browser → PC Ollama (127.0.0.1:11434) blocked/offline. Set OLLAMA_ORIGINS=* & restart Ollama."}
                        </span>
                      </div>
                      {ollamaStatus?.reason && ollamaStatus.inIframe && (
                        <div className="text-[10px] font-mono text-slate-500">
                          Detail: {ollamaStatus.reason}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  {ollamaStatus?.inIframe && !ollamaStatus?.reachable && typeof window !== "undefined" && (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 border border-teal-500/40 text-[11px] font-mono font-bold text-teal-200 transition-colors cursor-pointer"
                      title="Open ForgeOS in a standalone browser tab so Chrome allows connecting to 127.0.0.1:11434"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Open Standalone Tab</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowOllamaConfig((v) => !v)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-subtle text-[11px] font-mono text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <span>Endpoint</span>
                  </button>
                  <button
                    type="button"
                    onClick={checkBrowserOllama}
                    disabled={isProbingOllama}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-subtle text-[11px] font-mono text-slate-300 hover:text-white transition-colors cursor-pointer"
                    title="Probe http://127.0.0.1:11434/api/tags and http://localhost:11434/api/tags"
                  >
                    <RefreshCw className={`w-3 h-3 ${isProbingOllama ? "animate-spin text-teal-400" : ""}`} />
                    <span>{isProbingOllama ? "Checking..." : "Check PC Ollama"}</span>
                  </button>
                </div>
              </div>

              {showOllamaConfig && (
                <div className="p-2.5 rounded-lg bg-[#121215] border border-subtle flex flex-wrap items-center gap-2 text-[11px] font-mono">
                  <span className="text-slate-400">Custom URL:</span>
                  <input
                    type="text"
                    value={customOllamaEndpoint}
                    onChange={(e) => setCustomOllamaEndpoint(e.target.value)}
                    placeholder="http://127.0.0.1:11434 or https://your-tunnel-url"
                    className="flex-1 min-w-[200px] bg-[#080809] border border-subtle rounded px-2.5 py-1 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-teal-500/50"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      saveCustomOllamaUrl(customOllamaEndpoint);
                      checkBrowserOllama();
                    }}
                    className="px-2.5 py-1 rounded bg-teal-500 hover:bg-teal-400 text-black font-bold cursor-pointer"
                  >
                    Save &amp; Test
                  </button>
                  <div className="w-full text-[10px] text-slate-500 pt-1">
                    Windows PowerShell CORS fix:{" "}
                    <code className="text-teal-300">[Environment]::SetEnvironmentVariable("OLLAMA_ORIGINS","*","User")</code>{" "}
                    (then Quit Ollama from system tray &amp; reopen).
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Quick Idea Starters */}
          <div className="space-y-3 pt-4 text-left">
            <div className="text-xs font-mono uppercase text-slate-500 tracking-wider text-center flex items-center justify-center gap-2">
              <span>Or click an idea to explore a solution</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto">
              {STARTER_IDEAS.map((starter, idx) => {
                const Icon = starter.icon;
                return (
                  <button
                    key={idx}
                    onClick={() => {
                      handlePromptChange(starter.prompt);
                      handleStartConsultation(starter.prompt);
                    }}
                    className="p-3.5 rounded-xl bg-[#0D0D0F] hover:bg-[#121215] border border-subtle hover:border-teal-500/40 text-left transition-all cursor-pointer group flex items-start gap-3 shadow-sm hover:shadow-[0_0_15px_rgba(45,212,191,0.1)]"
                  >
                    <div className="p-2 rounded-lg bg-teal-500/10 text-teal-400 group-hover:bg-teal-500/20 transition-colors shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" />
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-200 group-hover:text-teal-300 transition-colors truncate">
                          {starter.title}
                        </span>
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-slate-400 shrink-0">
                          {starter.tag}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-2 leading-snug">
                        {starter.prompt}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // STAGE 2: INTERACTIVE CONSULTATION & PROBING BLUEPRINT
  // ==========================================
  if (stage === "consultation" && consultationPlan) {
    return (
      <div className="space-y-4">
        {builderError && (
          <div className="max-w-4xl mx-auto px-4 py-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-mono">
            {builderError}
          </div>
        )}
        {ollamaNotice && (
          <div className="max-w-4xl mx-auto px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono">
            {ollamaNotice}
          </div>
        )}
        <AppConsultationView
          consultation={consultationPlan}
          onUpdateConsultation={handleUpdateConsultation}
          onSynthesizeApp={handleSynthesizeApp}
          onResetPrompt={handleResetToPrompt}
          isBuilding={isBuilding}
          lastSavedTime={lastSavedTime}
        />
      </div>
    );
  }

  // ==========================================
  // STAGE 3: SYNTHESIZED LIVE APPLICATION & INSPECTOR
  // ==========================================
  return (
    <div className="space-y-6">
      {ollamaNotice && (
        <div className="px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono flex items-center justify-between gap-2">
          <span>{ollamaNotice}</span>
          <button
            type="button"
            onClick={() => setOllamaNotice(null)}
            className="text-amber-200 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {/* Top Banner with Clean App Info & Action Bar */}
      <div className="bg-[#0D0D0F] border border-subtle rounded-xl p-5 relative overflow-hidden flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-300 text-[10px] font-mono uppercase tracking-widest font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-teal-400" />
              <span>Live Synthesized Application</span>
            </span>
            <span className="text-xs font-mono text-slate-500">
              {currentApp.oss_integrated.length} Open-Source Packages Active
            </span>
            <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              <span>Auto-Saved {lastSavedTime}</span>
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-serif italic text-white tracking-wide">
            {currentApp.appName || "Synthesized Application"}
          </h1>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            {currentApp.summary}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => {
              setActiveViewMode("preview");
              setIsFullscreenPreviewOpen(true);
            }}
            className="bg-teal-500 hover:bg-teal-400 text-black text-xs font-mono font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer tracking-wider uppercase shadow-[0_0_20px_rgba(45,212,191,0.25)]"
          >
            <Play className="w-3.5 h-3.5 fill-black text-black" />
            <span>Launch Live App</span>
          </button>

          <button
            onClick={handleResetToPrompt}
            className="bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-medium px-3.5 py-2 rounded-lg border border-subtle flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-teal-400" />
            <span>Build Another</span>
          </button>

          <button
            onClick={onOpenOnboardingModal}
            className="bg-white/5 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-mono font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer tracking-wider uppercase"
          >
            <span>Assign Testers</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Workspace Navigation (Sandbox vs Source Code) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-subtle pb-3 flex-wrap gap-2">
          <div className="flex items-center gap-2 bg-[#080809] p-1 rounded-xl border border-subtle">
            <button
              onClick={() => handleViewModeChange("preview")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                activeViewMode === "preview"
                  ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Play className="w-3.5 h-3.5 text-teal-400" />
              <span>Interactive Live Sandbox</span>
            </button>

            <button
              onClick={() => handleViewModeChange("code")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                activeViewMode === "code"
                  ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Source Code ({currentApp.files.length} Files)</span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              id="btn-lifecycle-pipeline"
              onClick={() => setIsPipelineModalOpen(true)}
              className="bg-teal-500/25 hover:bg-teal-500/35 text-teal-300 border border-teal-500/50 text-xs font-mono font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_0_15px_rgba(45,212,191,0.25)]"
              title="5-Stage Lifecycle: Planning -> Developing -> Branding -> Testing -> Deployment"
            >
              <Layers className="w-3.5 h-3.5 text-teal-400" />
              <span>5-Stage Lifecycle & Guardrails</span>
              <span
                className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-bold uppercase ${
                  guardrailState.is_public_deploy_locked
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-emerald-500/20 text-emerald-300"
                }`}
              >
                {guardrailState.is_public_deploy_locked ? "Testers Only" : "Ready"}
              </span>
            </button>

            <button
              id="btn-self-healing-runner"
              onClick={() => setIsSelfHealingModalOpen(true)}
              className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-mono font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_0_15px_rgba(16,185,129,0.2)]"
              title="Autonomous Self-Healing: Run headless browser simulation & auto-patch runtime issues"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Self-Healing Runner</span>
            </button>

            <button
              id="btn-github-export"
              onClick={() => setIsGitHubExportModalOpen(true)}
              className="bg-white/5 hover:bg-white/10 text-slate-200 border border-subtle text-xs font-mono font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Export complete standalone repository to GitHub with Dockerfile and CI/CD"
            >
              <Github className="w-3.5 h-3.5" />
              <span>Export to GitHub</span>
            </button>

            <button
              id="btn-suggestion-problem-solver"
              onClick={() => setIsSuggestionModalOpen(true)}
              className="bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-mono font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_0_15px_rgba(245,158,11,0.2)]"
              title="Suggestion Agent: Workflows, Feature Presentations & Industry Problem Solver"
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
              <span>Suggestion & Problem Solver</span>
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
            </button>

            <button
              id="btn-verification-agent"
              onClick={() => setIsVerificationModalOpen(true)}
              className="bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/40 text-xs font-mono font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-[0_0_15px_rgba(45,212,191,0.2)]"
              title="Autonomous Work-Checker: Audit code against user prompt requirements"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
              <span>Work-Checker</span>
            </button>


            <button
              id="btn-video-bug-fixer-stage3"
              onClick={() => setIsVideoBugFixerOpen(true)}
              className="bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-mono font-medium px-3 py-2 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              title="Upload screen recording or video walkthrough of bug for AI visual diagnosis"
            >
              <Video className="w-3.5 h-3.5 text-teal-400" />
              <span>Video Bug Fixer</span>
            </button>


            <button
              onClick={() => setIsMultiEngineModalOpen(true)}
              className="bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 text-xs font-mono font-medium px-3 py-2 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Re-synthesize or enhance using Multi-AI Cross-Model Consensus"
            >
              <Users className="w-3.5 h-3.5 text-teal-400" />
              <span>Multi-AI Studio</span>
            </button>

            <button
              onClick={() => setIsFullscreenPreviewOpen(true)}
              className="bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-medium px-3 py-2 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer font-mono"
            >
              <Maximize2 className="w-3.5 h-3.5 text-teal-400" />
              <span className="hidden sm:inline">Fullscreen Test</span>
            </button>

            <button
              onClick={() => setIsWorkflowMemoryModalOpen(true)}
              className="bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-mono font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Access detailed workflow snapshots and 1-click database rollbacks"
            >
              <Database className="w-3.5 h-3.5 text-teal-400" />
              <span>Workflow Memory</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            </button>

            <button
              onClick={onOpenCodeEnhancer}
              className="bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-medium px-3 py-2 rounded-lg border border-subtle flex items-center gap-1.5 transition-colors cursor-pointer font-mono"
            >
              <Zap className="w-3.5 h-3.5 text-teal-400" />
              <span>AST Optimizer</span>
            </button>
          </div>

        </div>

        {/* Code View Notice Banner */}
        {activeViewMode === "code" && (
          <div className="bg-teal-500/10 border border-teal-500/30 rounded-xl p-3.5 flex items-center justify-between gap-3 flex-wrap shadow-sm">
            <div className="flex items-center gap-2.5">
              <div className="w-2 h-2 rounded-full bg-teal-400 animate-pulse"></div>
              <span className="text-xs text-slate-200">
                You are currently viewing the generated TypeScript source code. Want to test and run the live app?
              </span>
            </div>
            <button
              onClick={() => handleViewModeChange("preview")}
              className="bg-teal-500 hover:bg-teal-400 text-black text-xs font-mono font-bold px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Play className="w-3 h-3 fill-black text-black" />
              <span>Open Live Interactive Sandbox</span>
            </button>
          </div>
        )}

        {/* Render Active View Mode */}
        {activeViewMode === "preview" ? (
          <AppPreview
            app={currentApp}
            onOpenFullscreen={() => setIsFullscreenPreviewOpen(true)}
          />
        ) : (
          <CodeWorkspace app={currentApp} />
        )}
      </div>

      {/* Fullscreen Interactive Runner Modal */}
      {isFullscreenPreviewOpen && (
        <FullscreenAppModal
          app={currentApp}
          onClose={() => setIsFullscreenPreviewOpen(false)}
        />
      )}

      {/* Account Database Workflow Memory & Rollback Modal */}
      <WorkflowMemoryModal
        isOpen={isWorkflowMemoryModalOpen}
        onClose={() => setIsWorkflowMemoryModalOpen(false)}
        currentPrompt={prompt}
        currentStage={stage}
        currentPlan={consultationPlan}
        currentApp={currentApp}
        onRestoreState={handleRestoreWorkflowSnapshot}
      />

      {/* Multi-AI Co-Production & Peer Review Studio Modal */}
      <MultiEngineModal
        isOpen={isMultiEngineModalOpen}
        onClose={() => setIsMultiEngineModalOpen(false)}
        initialPrompt={prompt}
        onAppCoProduced={handleAppCoProduced}
      />

      {/* Screen Recording Multimodal Video Bug Fixer Modal */}
      <VideoBugFixerModal
        isOpen={isVideoBugFixerOpen}
        onClose={() => setIsVideoBugFixerOpen(false)}
        currentApp={currentApp}
        onApplyFix={handleApplyVideoBugFix}
      />

      {/* Autonomous Verification & Work-Checker Agent Modal */}
      <VerificationAgentModal
        isOpen={isVerificationModalOpen}
        onClose={() => setIsVerificationModalOpen(false)}
        userPrompt={prompt}
        currentApp={currentApp}
        onApplyFix={(fixedApp, fixSummary) => {
          setCurrentApp(fixedApp);
          safeLocalStorage.setItem(STORAGE_KEYS.APP, JSON.stringify(fixedApp));
          backupWorkflowSnapshot({
            milestone_name: `Verification Pass: ${fixedApp.appName}`,
            category: "Autonomous Verification",
            prompt: prompt,
            change_summary: fixSummary,
            stage: "built",
            generated_app: fixedApp,
          }).catch(console.warn);
        }}
      />

      {/* Suggestion & Industry Problem-Solver Agent Modal */}
      <SuggestionProblemSolverModal
        isOpen={isSuggestionModalOpen}
        onClose={() => setIsSuggestionModalOpen(false)}
        userPrompt={prompt}
        currentApp={currentApp}
        onApplyHybridUpgrade={(upgradedApp, message) => {
          setCurrentApp(upgradedApp);
          safeLocalStorage.setItem(STORAGE_KEYS.APP, JSON.stringify(upgradedApp));
          backupWorkflowSnapshot({
            milestone_name: `Hybrid Upgrade: ${upgradedApp.appName}`,
            category: "Industry Problem Solver",
            prompt: prompt,
            change_summary: message,
            stage: "built",
            generated_app: upgradedApp,
          }).catch(console.warn);
        }}
      />
      {/* 5-Stage Lifecycle & Quality Guardrail Pipeline Modal */}
      <WorkflowPipelineModal
        isOpen={isPipelineModalOpen}
        onClose={() => setIsPipelineModalOpen(false)}
        guardrailState={guardrailState}
        onUpdateGuardrailState={handleUpdateGuardrailState}
        testers={[]}
        appName={currentApp.appName || "ForgeOS"}
      />

      {/* Autonomous Runtime Self-Healing Engine Modal */}
      <SelfHealingRunnerModal
        isOpen={isSelfHealingModalOpen}
        onClose={() => setIsSelfHealingModalOpen(false)}
        currentApp={currentApp}
        onApplyHealedApp={(healedApp, summary) => {
          setCurrentApp(healedApp);
          safeLocalStorage.setItem(STORAGE_KEYS.APP, JSON.stringify(healedApp));
          backupWorkflowSnapshot({
            milestone_name: `Self-Healing Auto-Patch: ${healedApp.appName}`,
            category: "Self-Healing Engine",
            prompt: prompt,
            change_summary: summary,
            stage: "built",
            generated_app: healedApp,
          }).catch(console.warn);
        }}
      />

      {/* 1-Click Clean GitHub Repository Exporter */}
      <GitHubExportModal
        isOpen={isGitHubExportModalOpen}
        onClose={() => setIsGitHubExportModalOpen(false)}
        currentApp={currentApp}
      />
    </div>
  );
};





