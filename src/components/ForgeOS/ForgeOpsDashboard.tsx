import React, { useEffect, useState } from "react";
import { Cpu, Shield, KeyRound, Network, Terminal, CheckCircle2, Layers } from "lucide-react";
import type { EngineAPIKeyStatus, ForgeSignoffRecord } from "../../types";
import type { SovereignRoyaltyKeyPair } from "../../services/C2PASignerService";
import { dispatchToLocalModel, getLocalEngineStatus, DEEPSEEK_MODEL, LLAMA_MODEL } from "../../services/LocalAIRouterBridge";
import { ASTQuarantineViewer } from "./ASTQuarantineViewer";
import { SDKGeneratorPanel } from "./SDKGeneratorPanel";
import { ForgeOSSignOffModal } from "./ForgeOSSignOffModal";
import { useFirebase } from "../../context/FirebaseContext";

const MONOREPO_NODES = [
  { appId: "forge-os", role: "Execution Gateway, AST Quarantine & SDK Compiler", status: "Active Host" },
  { appId: "tome-crafter", role: "Llama-3.2 Structural Narrative & Book Engine", status: "Fleet Connected" },
  { appId: "rlm-pro-studio", role: "DeepSeek-R1 DSP Audio & Spatial Engine", status: "Fleet Connected" },
  { appId: "rl-easy-flow", role: "Cleanroom Workflow & Pipeline Orchestrator", status: "Fleet Connected" },
  { appId: "human-console", role: "Omega Direct-Rail Hub & 50% Covenant Ledger", status: "Hub Target" },
];

export const ForgeOpsDashboard: React.FC = () => {
  const { firebaseUser, firestoreOnline, projectId, databaseId } = useFirebase();
  const [subTab, setSubTab] = useState<"gateway" | "ast" | "sdk">("gateway");
  const [engineStatus, setEngineStatus] = useState<EngineAPIKeyStatus | null>(null);
  const [dispatcherModel, setDispatcherModel] = useState<typeof DEEPSEEK_MODEL | typeof LLAMA_MODEL>(DEEPSEEK_MODEL);
  const [dispatcherPrompt, setDispatcherPrompt] = useState(
    "Verify cleanroom AST imports and compute 50% People's Covenant split on $100.00 settlement."
  );
  const [dispatcherOutput, setDispatcherOutput] = useState<string>("");
  const [dispatcherSource, setDispatcherSource] = useState<string>("");
  const [isDispatching, setIsDispatching] = useState(false);

  const [isSignoffOpen, setIsSignoffOpen] = useState(false);
  const [signoff, setSignoff] = useState<ForgeSignoffRecord | null>(null);
  const [srk, setSrk] = useState<SovereignRoyaltyKeyPair | null>(null);

  useEffect(() => {
    getLocalEngineStatus()
      .then(setEngineStatus)
      .catch(() => undefined);
  }, []);

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatcherPrompt.trim()) return;
    setIsDispatching(true);
    try {
      const res = await dispatchToLocalModel({
        model: dispatcherModel,
        prompt: dispatcherPrompt,
      });
      setDispatcherOutput(res.output);
      setDispatcherSource(`${res.model} · ${res.source} (${res.durationMs}ms)`);
    } finally {
      setIsDispatching(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            ForgeOS Cleanroom Execution Gateway
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Zero-Ingestion Loopback AI Dispatcher (127.0.0.1:11434) · Babel AST Quarantine · ECDSA P-256 SDK Compiler
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsSignoffOpen(true)}
            className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-black text-xs font-bold font-mono flex items-center gap-2 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>{signoff ? `SRK ACTIVE: ${signoff.srkKeyId.slice(0, 14)}` : "SIGN 50% COVENANT & MINT SRK"}</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        {[
          { id: "gateway", label: "Gateway & Dual-Model Dispatcher", icon: Cpu },
          { id: "ast", label: "AST Telemetry Quarantine", icon: Shield },
          { id: "sdk", label: "SDK Compiler & C2PA Signing", icon: Layers },
        ].map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id as "gateway" | "ast" | "sdk")}
              className={`px-4 py-2 rounded-xl text-xs font-mono flex items-center gap-2 transition cursor-pointer ${
                active
                  ? "bg-teal-500/15 text-teal-300 border border-teal-500/30"
                  : "bg-white/[0.03] text-slate-400 border border-white/10 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {subTab === "gateway" && (
        <div className="space-y-6">
          {/* Status Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[#111114] border border-white/10 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>LOOPBACK ROUTER</span>
                <Network className="w-4 h-4 text-teal-400" />
              </div>
              <div className="text-lg font-bold text-white font-mono">
                {engineStatus?.router_url || "http://127.0.0.1:11434"}
              </div>
              <p className="text-xs text-slate-400">
                External LLM APIs removed. Air-gap loopback isolation strictly enforced.
              </p>
            </div>

            <div className="bg-[#111114] border border-white/10 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>FIREBASE LEDGER SYNC</span>
                <CheckCircle2 className={`w-4 h-4 ${firestoreOnline ? "text-emerald-400" : "text-amber-400"}`} />
              </div>
              <div className="text-lg font-bold text-white font-mono truncate">
                {firestoreOnline ? "Connected" : "Checking..."}
              </div>
              <p className="text-xs text-slate-400 truncate">
                {projectId} · {firebaseUser ? firebaseUser.email : "Sign in with Google for cloud audit sync"}
              </p>
              <p className="text-[11px] font-mono text-slate-500 truncate">DB: {databaseId}</p>
            </div>

            <div className="bg-[#111114] border border-white/10 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>HARDWARE RUNTIME NOTE</span>
                <Cpu className="w-4 h-4 text-teal-400" />
              </div>
              <div className="text-lg font-bold text-white font-mono">Standard Silicon</div>
              <p className="text-xs text-slate-400">
                Quantized inference executes on standard silicon today; neuromorphic (~20W target) is future R&amp;D.
              </p>
            </div>
          </div>

          {/* Dual Model Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#111114] border border-white/10 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white font-mono">{DEEPSEEK_MODEL}</span>
                <span className="text-xs font-mono text-teal-300">CODE &amp; AST DISPATCH</span>
              </div>
              <p className="text-xs text-slate-400">
                Handles TypeScript AST compilation, LDM weight verification, smart contract analysis, and automated quarantine remediation.
              </p>
              <p className="text-[11px] font-mono text-slate-500">
                {engineStatus?.deepseek_r1.source || "Loopback Cleanroom Router (127.0.0.1:11434)"}
              </p>
            </div>

            <div className="bg-[#111114] border border-white/10 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white font-mono">{LLAMA_MODEL}</span>
                <span className="text-xs font-mono text-emerald-300">PROSE &amp; DOCS DISPATCH</span>
              </div>
              <p className="text-xs text-slate-400">
                Handles natural-language code commentary, developer onboarding documentation, and Tome Crafter structural narrative mirrors.
              </p>
              <p className="text-[11px] font-mono text-slate-500">
                {engineStatus?.llama_3_2.source || "Loopback Cleanroom Router (127.0.0.1:11434)"}
              </p>
            </div>
          </div>

          {/* Interactive Dual-Model Loopback Test Console */}
          <form onSubmit={handleDispatch} className="bg-[#111114] border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Terminal className="w-4 h-4 text-teal-400" />
                <span>Test Dual-Model Local Inference Dispatcher</span>
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDispatcherModel(DEEPSEEK_MODEL)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono cursor-pointer ${
                    dispatcherModel === DEEPSEEK_MODEL
                      ? "bg-teal-500 text-black font-bold"
                      : "bg-white/5 text-slate-300"
                  }`}
                >
                  deepseek-r1:7b
                </button>
                <button
                  type="button"
                  onClick={() => setDispatcherModel(LLAMA_MODEL)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono cursor-pointer ${
                    dispatcherModel === LLAMA_MODEL
                      ? "bg-teal-500 text-black font-bold"
                      : "bg-white/5 text-slate-300"
                  }`}
                >
                  llama3.2:3b
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={dispatcherPrompt}
                onChange={(e) => setDispatcherPrompt(e.target.value)}
                className="flex-1 bg-[#09090B] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-teal-500"
              />
              <button
                type="submit"
                disabled={isDispatching}
                className="px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-black text-xs font-bold font-mono cursor-pointer"
              >
                {isDispatching ? "DISPATCHING..." : "DISPATCH LOCAL"}
              </button>
            </div>

            {dispatcherOutput && (
              <div className="bg-[#09090B] border border-white/10 rounded-xl p-4 space-y-1.5">
                <div className="text-[11px] font-mono text-teal-400">{dispatcherSource}</div>
                <pre className="text-xs font-mono text-slate-200 whitespace-pre-wrap">{dispatcherOutput}</pre>
              </div>
            )}
          </form>

          {/* Turborepo Monorepo Fleet Matrix */}
          <div className="bg-[#111114] border border-white/10 rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-white/10 text-xs font-mono uppercase tracking-wider text-slate-400">
              H.U.M.A.N. Fleet Turborepo Nodes (50% Covenant Parity)
            </div>
            <div className="divide-y divide-white/5">
              {MONOREPO_NODES.map((node) => (
                <div
                  key={node.appId}
                  className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-white">{node.appId}</span>
                    <span className="text-slate-400">{node.role}</span>
                  </div>
                  <span className="font-mono text-emerald-400">{node.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === "ast" && <ASTQuarantineViewer />}

      {subTab === "sdk" && (
        <SDKGeneratorPanel
          signoff={signoff}
          srk={srk}
          onRequestSignoff={() => setIsSignoffOpen(true)}
        />
      )}

      <ForgeOSSignOffModal
        isOpen={isSignoffOpen}
        onClose={() => setIsSignoffOpen(false)}
        onSigned={(rec, mintedSrk) => {
          setSignoff(rec);
          setSrk(mintedSrk);
        }}
      />
    </div>
  );
};
