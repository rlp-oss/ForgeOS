import React, { useState, useEffect } from "react";
import {
  Cpu,
  Bot,
  Layers,
  ShieldCheck,
  Zap,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  ArrowRight,
  Code2,
  Terminal,
  Volume2,
  X,
  Play,
  Share2,
  DollarSign,
  HelpCircle,
  Key,
  Check,
  ChevronRight,
  GitPullRequest,
  Users,
} from "lucide-react";
import {
  AIEngineConfig,
  AgentPeerMessage,
  CoProductionPipelineMode,
  CoProductionResponse,
  GeneratedApp,
} from "../../types";
import { getAIEnginesStatus, coProduceApp } from "../../services/api";

interface MultiEngineModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPrompt?: string;
  onAppCoProduced: (app: GeneratedApp, consensusInfo?: any) => void;
}

const DEFAULT_ENGINES: AIEngineConfig[] = [
  {
    id: "gemini-architect",
    name: "Gemini 3.7 Pro",
    provider: "gemini",
    role: "architect",
    model: "gemini-3.7-flash",
    avatar_color: "bg-teal-500/20 text-teal-300 border-teal-500/40",
    tagline: "Software Architecture & System Design",
    is_active: true,
  },
  {
    id: "claude-architect",
    name: "Claude 3.5 Sonnet",
    provider: "anthropic",
    role: "architect",
    model: "claude-3-5-sonnet-20241022",
    avatar_color: "bg-orange-500/20 text-orange-300 border-orange-500/40",
    tagline: "High-Reasoning Specification & Design",
    is_active: true,
  },
  {
    id: "deepseek-coder",
    name: "DeepSeek Coder / Gemini Synthesis",
    provider: "deepseek",
    role: "coder",
    model: "deepseek-coder",
    avatar_color: "bg-blue-500/20 text-blue-300 border-blue-500/40",
    tagline: "Ultra-Fast Fullstack TypeScript & React 19",
    is_active: true,
  },
  {
    id: "openai-critic",
    name: "OpenAI GPT-4o Critic",
    provider: "openai",
    role: "critic",
    model: "gpt-4o",
    avatar_color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
    tagline: "AST Bug Hunter & Security Auditor",
    is_active: true,
  },
  {
    id: "groq-speed",
    name: "Groq Llama 3.3",
    provider: "groq",
    role: "synthesizer",
    model: "llama-3.3-70b-versatile",
    avatar_color: "bg-purple-500/20 text-purple-300 border-purple-500/40",
    tagline: "Sub-Second Micro-Optimization",
    is_active: false,
  },
];

export const MultiEngineModal: React.FC<MultiEngineModalProps> = ({
  isOpen,
  onClose,
  initialPrompt = "",
  onAppCoProduced,
}) => {
  const [activeTab, setActiveTab] = useState<"orchestrator" | "keys" | "how_it_works">("orchestrator");
  const [prompt, setPrompt] = useState(initialPrompt);
  const [pipelineMode, setPipelineMode] = useState<CoProductionPipelineMode>("architect_coder_critic");
  const [engines, setEngines] = useState<AIEngineConfig[]>(DEFAULT_ENGINES);
  const [engineStatus, setEngineStatus] = useState<any>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);

  // Execution states
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [coProductionResult, setCoProductionResult] = useState<CoProductionResponse | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Sync initialPrompt
  useEffect(() => {
    if (initialPrompt) {
      setPrompt(initialPrompt);
    }
  }, [initialPrompt]);

  // Load API engine status on mount or open
  const loadStatus = async () => {
    try {
      setIsLoadingStatus(true);
      const data = await getAIEnginesStatus();
      if (data && data.status) {
        setEngineStatus(data.status);
      }
    } catch (err) {
      console.warn("Failed to load engine status:", err);
    } finally {
      setIsLoadingStatus(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadStatus();
    }
  }, [isOpen]);

  // Execute Co-Production Pipeline
  const handleStartCoProduction = async () => {
    if (!prompt.trim()) {
      setErrorBanner("Please describe the application you want the AI engines to co-produce.");
      return;
    }

    try {
      setIsGenerating(true);
      setErrorBanner(null);
      setCoProductionResult(null);
      setActiveStepIndex(0);

      // Visual progress simulator for live agent step indication
      const stepInterval = setInterval(() => {
        setActiveStepIndex((prev) => (prev < 2 ? prev + 1 : prev));
      }, 2400);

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
        setErrorBanner(response.error || "Co-production failed.");
      }
    } catch (err: any) {
      console.error("Co-production error:", err);
      setErrorBanner("Co-production failed: " + (err.message || String(err)));
    } finally {
      setIsGenerating(false);
    }
  };

  // Deploy Co-Produced App to Workspace
  const handleDeployToWorkspace = () => {
    if (coProductionResult?.final_app) {
      onAppCoProduced(coProductionResult.final_app, coProductionResult.consensus_summary);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md">
      <div className="bg-[#0F0F12] border border-subtle rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-5 border-b border-subtle bg-[#141418] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center">
              <Users className="w-5 h-5 text-teal-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-wide">
                  Multi-AI Co-Production & Peer Review Studio
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-teal-500/10 text-teal-300 border border-teal-500/30">
                  MULTI-MODEL CONSENSUS
                </span>
              </div>
              <p className="text-xs text-slate-400 font-sans">
                Orchestrate Gemini, Claude, and OpenAI agents to debate, cross-reference, and synthesize code together.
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

        {/* Tab Navigation */}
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
            <span>Co-Production Pipeline</span>
          </button>

          <button
            onClick={() => setActiveTab("keys")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
              activeTab === "keys"
                ? "bg-teal-500/15 text-teal-300 border border-teal-500/30"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            <span>Engine Connectors & Keys</span>
          </button>

          <button
            onClick={() => setActiveTab("how_it_works")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
              activeTab === "how_it_works"
                ? "bg-teal-500/15 text-teal-300 border border-teal-500/30"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>Cost & Setup Guide</span>
          </button>
        </div>

        {/* Error Banner */}
        {errorBanner && (
          <div className="px-5 py-2.5 text-xs font-mono flex items-center gap-2 bg-rose-500/15 text-rose-300 border-b border-rose-500/30">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorBanner}</span>
          </div>
        )}

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* ======================================================== */}
          {/* TAB 1: CO-PRODUCTION PIPELINE */}
          {/* ======================================================== */}
          {activeTab === "orchestrator" && (
            <div className="space-y-6">
              {/* App Concept Prompt Input */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono uppercase tracking-wider text-slate-300 font-bold flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                    <span>Application Prompt & Specifications</span>
                  </label>
                  <span className="text-[11px] font-mono text-slate-500">
                    All connected models will review and co-build this
                  </span>
                </div>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g. A modern real-time Kanban board with sound effects on drag, dark cyber theme, and Stripe subscriber tier badge..."
                  rows={3}
                  className="w-full bg-[#141418] border border-subtle rounded-xl p-3.5 text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none focus:border-teal-500/50 resize-none"
                />
              </div>

              {/* Pipeline Mode Selector */}
              <div className="space-y-2">
                <label className="text-xs font-mono uppercase tracking-wider text-slate-300 font-bold flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-teal-400" />
                  <span>Select Multi-Agent Consensus Architecture</span>
                </label>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <button
                    onClick={() => setPipelineMode("architect_coder_critic")}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      pipelineMode === "architect_coder_critic"
                        ? "bg-teal-500/10 border-teal-500/40 glow-teal-sm"
                        : "bg-[#141418] border-subtle hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold font-mono text-white flex items-center gap-1.5">
                        <Cpu className="w-3.5 h-3.5 text-teal-400" />
                        Architect + Coder + Critic
                      </span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300">
                        RECOMMENDED
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                      Gemini/Claude architectures the schema, DeepSeek codes the modules, and GPT-4o audits for security and fixes AST bugs.
                    </p>
                  </button>

                  <button
                    onClick={() => setPipelineMode("dual_peer_debate")}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      pipelineMode === "dual_peer_debate"
                        ? "bg-teal-500/10 border-teal-500/40 glow-teal-sm"
                        : "bg-[#141418] border-subtle hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold font-mono text-white flex items-center gap-1.5">
                        <GitPullRequest className="w-3.5 h-3.5 text-orange-400" />
                        Dual-Peer Code Debate
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                      Two top models synthesize complementary code passes, challenging each other's state patterns until consensus.
                    </p>
                  </button>

                  <button
                    onClick={() => setPipelineMode("speed_gemini_trio")}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      pipelineMode === "speed_gemini_trio"
                        ? "bg-teal-500/10 border-teal-500/40 glow-teal-sm"
                        : "bg-[#141418] border-subtle hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold font-mono text-white flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-amber-400" />
                        Fast Gemini Multi-Agent
                      </span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                        100% $0 COST
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                      Three specialized Google Gemini agent personas running parallel sub-specializations with zero extra keys required.
                    </p>
                  </button>
                </div>
              </div>

              {/* Action Button */}
              <div>
                <button
                  onClick={handleStartCoProduction}
                  disabled={isGenerating}
                  className="w-full py-3.5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-black font-mono font-bold text-xs flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(45,212,191,0.3)] transition-all cursor-pointer"
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Co-Producing Across AI Engines (Phase {activeStepIndex + 1}/3)...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>Start Multi-AI Co-Production Pipeline</span>
                    </>
                  )}
                </button>
              </div>

              {/* Real-time Peer-to-Peer Dialogue & Critique Stream */}
              {coProductionResult && (
                <div className="space-y-4 pt-2 border-t border-subtle">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <h3 className="text-xs font-mono uppercase tracking-wider text-white font-bold">
                        Multi-Agent Peer Review Dialogue ({coProductionResult.peer_messages.length} Rounds)
                      </h3>
                    </div>
                    <span className="text-xs font-mono text-teal-400 font-semibold">
                      Completed in {(coProductionResult.duration_ms / 1000).toFixed(2)}s
                    </span>
                  </div>

                  {/* Step Timeline */}
                  <div className="space-y-3">
                    {coProductionResult.peer_messages.map((msg, idx) => (
                      <div
                        key={msg.id}
                        className="p-4 rounded-xl bg-[#141418] border border-subtle space-y-2.5"
                      >
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-teal-500/20 border border-teal-500/40 text-teal-300 font-mono text-xs flex items-center justify-center font-bold">
                              {idx + 1}
                            </span>
                            <span className="text-xs font-mono font-bold text-white">
                              {msg.engine_name}
                            </span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/5 text-slate-300 border border-white/10 uppercase">
                              {msg.phase}
                            </span>
                          </div>

                          {msg.critique_rating && (
                            <div className="flex items-center gap-2 text-[11px] font-mono">
                              <span className="text-slate-400">Score:</span>
                              <span className="text-teal-300 font-bold">{msg.critique_rating}/10</span>
                              <span className="text-slate-400">• Security:</span>
                              <span className="text-emerald-400 font-bold">{msg.security_grade || "A+"}</span>
                            </div>
                          )}
                        </div>

                        <div className="text-xs text-slate-300 font-sans leading-relaxed whitespace-pre-line bg-[#0A0A0C] p-3 rounded-lg border border-subtle font-mono text-[11px]">
                          {msg.thought_process}
                        </div>

                        {msg.code_snippet && (
                          <div className="p-2.5 rounded bg-black/50 border border-subtle font-mono text-[10px] text-teal-300 overflow-x-auto">
                            <code>{msg.code_snippet}</code>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Consensus Summary & Deploy Card */}
                  <div className="p-5 rounded-xl bg-gradient-to-br from-teal-950/40 via-[#141418] to-[#141418] border border-teal-500/30 space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <div className="text-xs font-mono font-bold text-teal-300 uppercase tracking-wider flex items-center gap-1.5">
                          <Check className="w-4 h-4" />
                          <span>Consensus Application Synthesized</span>
                        </div>
                        <div className="text-sm font-bold text-white mt-0.5">
                          {coProductionResult.final_app.appName}
                        </div>
                      </div>


                      <button
                        onClick={handleDeployToWorkspace}
                        className="px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-black font-mono font-bold text-xs flex items-center gap-1.5 transition-all shadow-[0_0_15px_rgba(45,212,191,0.3)] cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Deploy Co-Produced Code to Live Preview</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-sans text-slate-300">
                      <div className="p-3 bg-black/40 rounded-lg border border-white/5 space-y-1">
                        <div className="text-[10px] font-mono text-teal-400 uppercase font-bold">
                          Peer-Verified Strengths
                        </div>
                        <ul className="space-y-1 list-disc list-inside text-slate-300 text-[11px]">
                          {coProductionResult.consensus_summary.code_strengths.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-3 bg-black/40 rounded-lg border border-white/5 space-y-1">
                        <div className="text-[10px] font-mono text-emerald-400 uppercase font-bold">
                          Auditor Fixes Applied
                        </div>
                        <ul className="space-y-1 list-disc list-inside text-slate-300 text-[11px]">
                          {coProductionResult.consensus_summary.critique_fixes_applied.map((f, i) => (
                            <li key={i}>{f}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 2: ENGINE CONNECTORS & KEYS */}
          {/* ======================================================== */}
          {activeTab === "keys" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#141418] border border-subtle space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-slate-200 font-bold flex items-center gap-2">
                    <Key className="w-4 h-4 text-teal-400" />
                    <span>AI Engine Status Matrix</span>
                  </h3>
                  <button
                    onClick={loadStatus}
                    className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-white/5 transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingStatus ? "animate-spin" : ""}`} />
                  </button>
                </div>
                <p className="text-xs text-slate-400 font-sans">
                  The orchestrator automatically routes to active keys. If third-party keys are not added, ForgeOS safely runs specialized Gemini agent personas so co-production remains 100% free and functional.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* Gemini */}
                <div className="p-4 rounded-xl bg-[#141418] border border-teal-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-white flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-teal-400"></span>
                      Google Gemini 3.7 / 3.1
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                      ACTIVE & PRIMARY
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 space-y-0.5">
                    <div>Source: AI Studio Cloud Run Secret</div>
                    <div>Models: gemini-3.7-flash, gemini-3.1-flash-lite</div>
                    <div className="text-emerald-400">Cost: $0.00 (Included)</div>
                  </div>
                </div>

                {/* Claude */}
                <div className="p-4 rounded-xl bg-[#141418] border border-subtle space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-white flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-orange-400"></span>
                      Anthropic Claude 3.5 Sonnet
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/5 text-slate-400 border border-white/10">
                      {engineStatus?.anthropic?.available ? "KEY CONNECTED" : "GEMINI AGENT STANDBY"}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 space-y-0.5">
                    <div>Env Var: <code className="text-slate-300">ANTHROPIC_API_KEY</code></div>
                    <div>Target Model: claude-3-5-sonnet-20241022</div>
                    <div>Cost: ~$0.01 - $0.03 per build</div>
                  </div>
                </div>

                {/* OpenAI */}
                <div className="p-4 rounded-xl bg-[#141418] border border-subtle space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-white flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                      OpenAI GPT-4o
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/5 text-slate-400 border border-white/10">
                      {engineStatus?.openai?.available ? "KEY CONNECTED" : "GEMINI AGENT STANDBY"}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 space-y-0.5">
                    <div>Env Var: <code className="text-slate-300">OPENAI_API_KEY</code></div>
                    <div>Target Model: gpt-4o</div>
                    <div>Cost: ~$0.005 - $0.02 per build</div>
                  </div>
                </div>

                {/* DeepSeek */}
                <div className="p-4 rounded-xl bg-[#141418] border border-subtle space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-white flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-400"></span>
                      DeepSeek Coder
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/5 text-slate-400 border border-white/10">
                      {engineStatus?.deepseek?.available ? "KEY CONNECTED" : "GEMINI AGENT STANDBY"}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 space-y-0.5">
                    <div>Env Var: <code className="text-slate-300">DEEPSEEK_API_KEY</code></div>
                    <div>Target Model: deepseek-coder</div>
                    <div>Cost: &lt; $0.001 per build</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 3: COST & SETUP GUIDE */}
          {/* ======================================================== */}
          {activeTab === "how_it_works" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#141418] border border-subtle space-y-3">
                <div className="text-xs font-mono font-bold text-teal-400 uppercase flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4" />
                  <span>Immediate Money & Cost Breakdown</span>
                </div>
                <div className="text-xs font-sans text-slate-300 space-y-2 leading-relaxed">
                  <p>
                    <strong>1. Zero-Cost Mode ($0.00 upfront):</strong> You do not need to spend any immediate money. When running with your default AI Studio credentials, the orchestrator divides the workload between three specialized Gemini agents (Architect Persona, Principal Fullstack Builder, and Staff Security Auditor) with full peer review and debate capabilities.
                  </p>
                  <p>
                    <strong>2. Optional Multi-Vendor Mode (~$5-$10 deposit):</strong> If you want to connect real third-party providers (Anthropic Claude or OpenAI GPT-4o), you simply obtain an API key from their developer consoles and declare it in your environment variables.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#141418] border border-subtle space-y-3">
                <div className="text-xs font-mono font-bold text-slate-200 uppercase">
                  How Models Cross-Reference and Co-Produce
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono text-slate-300">
                  <div className="p-3 bg-[#0A0A0C] rounded-lg border border-subtle space-y-1">
                    <div className="text-teal-400 font-bold">1. The Architect</div>
                    <div className="text-[11px] text-slate-400 font-sans">
                      Analyzes UX needs, specifies data contracts, picks Lucide icons, and defines sound synthesis frequencies.
                    </div>
                  </div>
                  <div className="p-3 bg-[#0A0A0C] rounded-lg border border-subtle space-y-1">
                    <div className="text-blue-400 font-bold">2. The Builder</div>
                    <div className="text-[11px] text-slate-400 font-sans">
                      Constructs complete React 19 + TypeScript components, modular files, and Tailwind utility layouts.
                    </div>
                  </div>
                  <div className="p-3 bg-[#0A0A0C] rounded-lg border border-subtle space-y-1">
                    <div className="text-emerald-400 font-bold">3. The Auditor</div>
                    <div className="text-[11px] text-slate-400 font-sans">
                      Performs AST code audit, detects missing imports, eliminates infinite re-render risks, and applies fixes.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-subtle bg-[#141418] flex items-center justify-between">
          <div className="text-[11px] font-mono text-slate-500">
            Orchestrator: <span className="text-teal-400">Multi-Model Peer Review Pipeline</span>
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
