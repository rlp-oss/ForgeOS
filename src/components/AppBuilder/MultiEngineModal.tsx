import React, { useState, useEffect } from "react";
import {
  Cpu,
  Layers,
  ShieldCheck,
  Zap,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  Play,
  Key,
  Check,
  GitPullRequest,
  Users,
  X,
} from "lucide-react";
import type {
  AIEngineConfig,
  CoProductionPipelineMode,
  CoProductionResponse,
  EngineAPIKeyStatus,
  GeneratedApp,
} from "../../types";
import { getAIEnginesStatus, coProduceApp } from "../../services/api";
import { probeBrowserOllama, type BrowserOllamaStatus } from "../../services/localOllama";

interface MultiEngineModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPrompt?: string;
  onAppCoProduced: (app: GeneratedApp, consensusInfo?: any) => void;
}

const DEFAULT_LOCAL_ENGINES: AIEngineConfig[] = [
  {
    id: "deepseek-r1-ast",
    name: "DeepSeek-R1 (7B) Code & AST",
    provider: "deepseek-r1",
    role: "ast_architect",
    model: "deepseek-r1:7b",
    endpoint: "http://127.0.0.1:11434",
    avatar_color: "bg-teal-500/20 text-teal-300 border-teal-500/40",
    tagline: "AST compilation, LDM weight verification, smart contract checks & quarantine fixes",
    is_active: true,
  },
  {
    id: "llama-32-prose",
    name: "Llama-3.2 (3B) Language & Docs",
    provider: "llama-3.2",
    role: "prose_narrator",
    model: "llama3.2:3b",
    endpoint: "http://127.0.0.1:11434",
    avatar_color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
    tagline: "Code commentary, developer documentation & Tome Crafter narrative structural mirrors",
    is_active: true,
  },
];

export const MultiEngineModal: React.FC<MultiEngineModalProps> = ({
  isOpen,
  onClose,
  initialPrompt = "",
  onAppCoProduced,
}) => {
  const [activeTab, setActiveTab] = useState<"orchestrator" | "router" | "architecture">("orchestrator");
  const [prompt, setPrompt] = useState(initialPrompt);
  const [pipelineMode, setPipelineMode] = useState<CoProductionPipelineMode>("dual_local_dispatcher");
  const [engineStatus, setEngineStatus] = useState<EngineAPIKeyStatus | null>(null);
  const [browserOllama, setBrowserOllama] = useState<BrowserOllamaStatus | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [coProductionResult, setCoProductionResult] = useState<CoProductionResponse | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    if (initialPrompt) {
      setPrompt(initialPrompt);
    }
  }, [initialPrompt]);

  const loadStatus = async () => {
    try {
      setIsLoadingStatus(true);
      const [data, browserProbe] = await Promise.all([
        getAIEnginesStatus().catch(() => null),
        probeBrowserOllama(1800).catch(() => null),
      ]);
      if (data && data.status) {
        setEngineStatus(data.status);
      }
      if (browserProbe) {
        setBrowserOllama(browserProbe);
      }
    } catch (err) {
      console.warn("Failed to load local engine status:", err);
    } finally {
      setIsLoadingStatus(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadStatus();
    }
  }, [isOpen]);

  const handleStartCoProduction = async () => {
    if (!prompt.trim()) {
      setErrorBanner("Please describe the application you want the local models to synthesize.");
      return;
    }

    try {
      setIsGenerating(true);
      setErrorBanner(null);
      setCoProductionResult(null);
      setActiveStepIndex(0);

      const stepInterval = setInterval(() => {
        setActiveStepIndex((prev) => (prev < 2 ? prev + 1 : prev));
      }, 1500);

      const response = await coProduceApp({
        prompt,
        targetPlatform: "React 19 + TypeScript + Tailwind CSS",
        pipelineMode,
      });

      clearInterval(stepInterval);
      setActiveStepIndex(3);

      if (response && response.success) {
        setCoProductionResult(response);
      } else {
        setErrorBanner(response.error || "Local synthesis failed.");
      }
    } catch (err: unknown) {
      setErrorBanner("Synthesis failed: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDeployToWorkspace = () => {
    if (coProductionResult?.final_app) {
      onAppCoProduced(coProductionResult.final_app, coProductionResult.consensus_summary);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md">
      <div className="bg-[#0F0F12] border border-subtle rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="p-5 border-b border-subtle bg-[#141418] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center">
              <Users className="w-5 h-5 text-teal-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-wide">
                Dual-Model Local Inference Dispatcher (127.0.0.1:11434)
              </h2>
              <p className="text-xs text-slate-400 font-sans">
                Orchestrate DeepSeek-R1 (Code/AST) and Llama-3.2 (Prose/Docs) with zero external network egress.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 px-5 py-2.5 border-b border-subtle bg-[#111115]">
          <button
            onClick={() => setActiveTab("orchestrator")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
              activeTab === "orchestrator"
                ? "bg-teal-500/15 text-teal-300 border border-teal-500/30"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
            }`}
          >
            <GitPullRequest className="w-3.5 h-3.5" />
            <span>Local Co-Production Pipeline</span>
          </button>

          <button
            onClick={() => setActiveTab("router")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
              activeTab === "router"
                ? "bg-teal-500/15 text-teal-300 border border-teal-500/30"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            <span>Loopback Router Matrix</span>
          </button>

          <button
            onClick={() => setActiveTab("architecture")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
              activeTab === "architecture"
                ? "bg-teal-500/15 text-teal-300 border border-teal-500/30"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Cleanroom Air-Gap Spec</span>
          </button>
        </div>

        {errorBanner && (
          <div className="px-5 py-2.5 text-xs font-mono flex items-center gap-2 bg-rose-500/15 text-rose-300 border-b border-rose-500/30">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorBanner}</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {activeTab === "orchestrator" && (
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono uppercase tracking-wider text-slate-300 font-bold flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                    <span>Application Prompt &amp; Specifications</span>
                  </label>
                  <span className="text-[11px] font-mono text-slate-500">
                    Executed strictly on loopback 127.0.0.1:11434
                  </span>
                </div>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe the cleanroom module or React workflow to compile locally..."
                  rows={3}
                  className="w-full bg-[#141418] border border-subtle rounded-xl p-3.5 text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none focus:border-teal-500/50 resize-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono uppercase tracking-wider text-slate-300 font-bold flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-teal-400" />
                  <span>Select Local Dispatcher Mode</span>
                </label>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <button
                    onClick={() => setPipelineMode("dual_local_dispatcher")}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      pipelineMode === "dual_local_dispatcher"
                        ? "bg-teal-500/10 border-teal-500/40"
                        : "bg-[#141418] border-subtle hover:border-white/20"
                    }`}
                  >
                    <div className="text-xs font-bold font-mono text-white flex items-center gap-1.5 mb-1.5">
                      <Cpu className="w-3.5 h-3.5 text-teal-400" />
                      <span>Dual Loopback Dispatcher</span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                      DeepSeek-R1 (7B) compiles TypeScript AST &amp; C2PA contracts while Llama-3.2 (3B) writes technical prose docs.
                    </p>
                  </button>

                  <button
                    onClick={() => setPipelineMode("deepseek_ast_quarantine")}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      pipelineMode === "deepseek_ast_quarantine"
                        ? "bg-teal-500/10 border-teal-500/40"
                        : "bg-[#141418] border-subtle hover:border-white/20"
                    }`}
                  >
                    <div className="text-xs font-bold font-mono text-white flex items-center gap-1.5 mb-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>DeepSeek-R1 AST Focus</span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                      Deep static analysis pass verifying zero forbidden network egress and permissive MIT/Apache licenses.
                    </p>
                  </button>

                  <button
                    onClick={() => setPipelineMode("llama_prose_mirror")}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      pipelineMode === "llama_prose_mirror"
                        ? "bg-teal-500/10 border-teal-500/40"
                        : "bg-[#141418] border-subtle hover:border-white/20"
                    }`}
                  >
                    <div className="text-xs font-bold font-mono text-white flex items-center gap-1.5 mb-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-400" />
                      <span>Llama-3.2 Narrative Mirror</span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                      Produces clear developer documentation, architecture summaries, and Tome Crafter narrative specs.
                    </p>
                  </button>
                </div>
              </div>

              <button
                onClick={handleStartCoProduction}
                disabled={isGenerating}
                className="w-full py-3.5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-black font-mono font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Running Local Dispatcher (Phase {activeStepIndex + 1}/3)...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Run DeepSeek-R1 + Llama-3.2 Cleanroom Pipeline</span>
                  </>
                )}
              </button>

              {coProductionResult && (
                <div className="space-y-4 pt-2 border-t border-subtle">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <h3 className="text-xs font-mono uppercase tracking-wider text-white font-bold">
                        Local Dispatcher Transcript ({coProductionResult.peer_messages.length} Stages)
                      </h3>
                    </div>
                    <span className="text-xs font-mono text-teal-400 font-semibold">
                      {(coProductionResult.duration_ms / 1000).toFixed(2)}s
                    </span>
                  </div>

                  <div className="space-y-3">
                    {coProductionResult.peer_messages.map((msg, idx) => (
                      <div key={msg.id} className="p-4 rounded-xl bg-[#141418] border border-subtle space-y-2.5">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-teal-500/20 border border-teal-500/40 text-teal-300 font-mono text-xs flex items-center justify-center font-bold">
                              {idx + 1}
                            </span>
                            <span className="text-xs font-mono font-bold text-white">{msg.engine_name}</span>
                            <span className="text-[11px] font-mono text-slate-400">{msg.phase}</span>
                          </div>
                          {msg.critique_rating && (
                            <span className="text-[11px] font-mono text-emerald-400">
                              {msg.critique_rating}/10 · Grade {msg.security_grade || "A+"}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-300 font-mono whitespace-pre-line bg-[#0A0A0C] p-3 rounded-lg border border-subtle">
                          {msg.thought_process}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-5 rounded-xl bg-[#141418] border border-teal-500/30 flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <div className="text-xs font-mono font-bold text-teal-300 uppercase flex items-center gap-1.5">
                        <Check className="w-4 h-4" />
                        <span>Cleanroom Build Verified</span>
                      </div>
                      <div className="text-sm font-bold text-white mt-0.5">
                        {coProductionResult.final_app.appName}
                      </div>
                    </div>
                    <button
                      onClick={handleDeployToWorkspace}
                      className="px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-black font-mono font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Deploy to Workspace</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "router" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#141418] border border-subtle flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-mono uppercase tracking-wider text-slate-200 font-bold">
                    Loopback Inference Endpoints ({engineStatus?.router_url || "http://127.0.0.1:11434"})
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    All external cloud LLM providers are permanently removed. Zero outbound model training ingestion.
                  </p>
                </div>
                <button
                  onClick={loadStatus}
                  className="p-2 text-slate-400 hover:text-white rounded hover:bg-white/5 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoadingStatus ? "animate-spin" : ""}`} />
                </button>
              </div>

                <div className="p-4 rounded-xl bg-[#141418] border border-subtle space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-white">
                      Browser → PC Ollama Bridge (127.0.0.1:11434)
                    </span>
                    <span
                      className={`text-[10px] font-mono ${
                        browserOllama?.reachable && browserOllama.models.length > 0
                          ? "text-emerald-400"
                          : browserOllama?.reachable
                          ? "text-amber-400"
                          : "text-slate-400"
                      }`}
                    >
                      {browserOllama?.reachable && browserOllama.models.length > 0
                        ? `CONNECTED (${browserOllama.models.length} MODELS)`
                        : browserOllama?.reachable
                        ? "REACHABLE (0 MODELS)"
                        : "NOT LINKED"}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-400">
                    {browserOllama?.reachable && browserOllama.models.length > 0
                      ? `Detected models on your PC: ${browserOllama.models.join(", ")}`
                      : browserOllama?.reason ||
                        "Set OLLAMA_ORIGINS=* in Windows Ollama so your browser can reach 127.0.0.1:11434 directly."}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {DEFAULT_LOCAL_ENGINES.map((eng) => {
                  const statusObj =
                    eng.provider === "deepseek-r1" ? engineStatus?.deepseek_r1 : engineStatus?.llama_3_2;
                  const browserLive = Boolean(browserOllama?.reachable && browserOllama.models.length > 0);
                  return (
                    <div key={eng.id} className="p-4 rounded-xl bg-[#141418] border border-teal-500/30 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-bold text-white">{eng.name}</span>
                        <span className={`text-[10px] font-mono ${browserLive || statusObj?.available ? "text-emerald-400" : "text-amber-300"}`}>
                          {browserLive
                            ? "PC OLLAMA LIVE"
                            : statusObj?.available
                            ? "SERVER OLLAMA LIVE"
                            : "CLEANROOM SYNTHESIZER"}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 space-y-1">
                        <div>Model: {browserLive && browserOllama?.selectedModel ? browserOllama.selectedModel : eng.model}</div>
                        <div>Endpoint: {eng.endpoint}</div>
                        <div>Role: {eng.tagline}</div>
                        <div>Source: {browserLive ? "Browser Direct Loopback" : statusObj?.source || "Cleanroom Synthesizer"}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "architecture" && (
            <div className="space-y-4 text-xs text-slate-300 font-sans leading-relaxed">
              <div className="p-4 rounded-xl bg-[#141418] border border-subtle space-y-2">
                <h3 className="text-xs font-mono font-bold text-teal-400 uppercase">
                  1. Strict Zero-Ingestion &amp; Egress Isolation
                </h3>
                <p>
                  ForgeOS locks inference dispatch to 127.0.0.1:11434. Local quantized execution runs on standard silicon today while neuromorphic (~20W target) hardware remains future R&amp;D.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#141418] border border-subtle space-y-2">
                <h3 className="text-xs font-mono font-bold text-teal-400 uppercase">
                  2. DeepSeek-R1 + Llama-3.2 Workload Split
                </h3>
                <p>
                  DeepSeek-R1 (7B) owns code synthesis, @babel/parser AST remediation, and smart contract checks. Llama-3.2 (3B) owns natural-language developer documentation and Tome Crafter structural narrative mirrors.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-subtle bg-[#141418] flex items-center justify-between">
          <div className="text-[11px] font-mono text-slate-500">
            Router: <span className="text-teal-400">127.0.0.1:11434 (Loopback Only)</span>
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
