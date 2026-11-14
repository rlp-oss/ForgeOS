import React, { useState } from "react";
import { enhanceOssCode } from "../../services/api";
import { EnhancedCodeResult } from "../../types";
import {
  Sparkles,
  Zap,
  ArrowRight,
  Check,
  Copy,
  Cpu,
  ShieldCheck,
  TrendingUp,
  AlertCircle,
  Wand2,
} from "lucide-react";

interface CodeEnhancerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyCodeToWorkspace?: (filename: string, code: string) => void;
}

const SAMPLE_RAW_OSS = `// Raw Open Source Snippet (e.g. Vanilla Zustand store with unmemoized updates)
import { create } from 'zustand';

export const useStore = create((set) => ({
  items: [],
  addItem: (item) => set((state) => ({ items: [...state.items, item] })),
  removeItem: (id) => set((state) => ({ items: state.items.filter(i => i.id !== id) })),
  total: 0,
  calculateTotal: () => {
    // Uncached O(N) calculation on every render
  }
}));`;

export const CodeEnhancerModal: React.FC<CodeEnhancerModalProps> = ({
  isOpen,
  onClose,
  onApplyCodeToWorkspace,
}) => {
  const [rawCode, setRawCode] = useState(SAMPLE_RAW_OSS);
  const [context] = useState("Enterprise React CRM & Storefront Suite");
  const [enhancementGoal, setEnhancementGoal] = useState(
    "Type-safety, O(1) indexed lookups, resilient error boundaries, and state persistence"
  );
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<EnhancedCodeResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleEnhance = async () => {
    if (!rawCode.trim()) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await enhanceOssCode(rawCode, context, enhancementGoal);
      setResult(data);
    } catch (err: any) {
      setError(err.message || "Failed to optimize code snippet");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (result?.improved_code) {
      navigator.clipboard.writeText(result.improved_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#0D0D0F] border border-subtle rounded-xl max-w-4xl w-full p-6 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-subtle">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
              <Wand2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-serif italic text-white flex items-center gap-2">
                <span>ForgeOS Open-Source Code Adaptation Engine</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 font-mono border border-teal-500/20">
                  AST SYNTHESIS
                </span>
              </h3>
              <p className="text-xs text-slate-400 font-sans">
                Paste any open-source algorithm or package to enhance, modernize, and integrate.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded text-lg cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {error && (
            <div className="p-3 rounded-lg bg-red-950/50 border border-red-800 text-red-300 text-xs flex items-center gap-2 font-mono">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Input Column */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-mono text-slate-300 mb-1 flex items-center justify-between uppercase tracking-wider">
                  <span>Raw OSS Snippet</span>
                  <button
                    onClick={() => setRawCode(SAMPLE_RAW_OSS)}
                    className="text-[10px] text-teal-400 hover:underline cursor-pointer font-mono"
                  >
                    [ LOAD SAMPLE ]
                  </button>
                </label>
                <textarea
                  id="raw-code-input"
                  value={rawCode}
                  onChange={(e) => setRawCode(e.target.value)}
                  rows={8}
                  className="w-full bg-[#080809] border border-subtle rounded-lg p-3 font-mono text-xs text-slate-200 focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/30 outline-none resize-none"
                  placeholder="Paste GitHub code, npm utility, or algorithm snippet..."
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-300 mb-1 uppercase tracking-wider">
                  Optimization Target Directives
                </label>
                <input
                  id="enhancement-goal-input"
                  type="text"
                  value={enhancementGoal}
                  onChange={(e) => setEnhancementGoal(e.target.value)}
                  className="w-full bg-[#080809] border border-subtle rounded-lg px-3 py-2 text-xs text-slate-200 focus:border-teal-500/50 outline-none font-mono"
                  placeholder="e.g. Type-safety, WebWorker offload, O(1) memoization"
                />
              </div>

              <button
                id="btn-trigger-enhance-code"
                onClick={handleEnhance}
                disabled={isLoading || !rawCode.trim()}
                className="w-full bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-black font-bold py-2.5 rounded text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer font-mono tracking-wider"
              >
                {isLoading ? (
                  <>
                    <Cpu className="w-4 h-4 animate-spin text-black" />
                    <span>ANALYZING AST & ENHANCING CODE...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-black" />
                    <span>PERFORM AST ADAPTATION & HARDENING</span>
                  </>
                )}
              </button>
            </div>

            {/* Output Column */}
            <div className="space-y-3 flex flex-col">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-slate-300 flex items-center gap-1.5 uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4 text-teal-400" />
                  <span>Enhanced Production Code</span>
                </span>
                {result && (
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-500/10 text-teal-300 flex items-center gap-1 border border-teal-500/20">
                      <TrendingUp className="w-3 h-3 text-teal-400" /> +{result.performance_gain_pct}% Efficiency
                    </span>
                    <button
                      onClick={handleCopy}
                      className="text-xs text-slate-400 hover:text-white flex items-center gap-1 px-2 py-0.5 bg-white/5 border border-subtle rounded cursor-pointer font-mono"
                    >
                      {copied ? <Check className="w-3 h-3 text-teal-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copied ? "COPIED" : "COPY"}</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="bg-[#080809] border border-subtle rounded-lg p-3 font-mono text-xs text-teal-400 flex-1 overflow-y-auto max-h-64">
                {isLoading ? (
                  <div className="h-full flex items-center justify-center text-slate-500 text-xs font-mono">
                    <div className="text-center space-y-2">
                      <div className="w-6 h-6 border-2 border-teal-400 border-t-transparent rounded-full animate-spin mx-auto"></div>
                      <p>Refactoring AST, injecting strict types, optimizing loops...</p>
                    </div>
                  </div>
                ) : result ? (
                  <pre>{result.improved_code}</pre>
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-600 text-xs text-center p-6 font-mono">
                    Click 'Perform AST Adaptation' to view the upgraded and optimized code.
                  </div>
                )}
              </div>

              {result && (
                <div className="p-3 bg-[#080809] border border-subtle rounded-lg space-y-2 font-mono">
                  <div className="text-[11px] font-bold text-slate-200 uppercase tracking-wider text-teal-400">
                    AST Optimization Breakdown:
                  </div>
                  <div className="space-y-1.5 max-h-28 overflow-y-auto text-[11px]">
                    {result.optimizations.map((opt, i) => (
                      <div key={i} className="text-slate-300 flex items-start gap-1.5">
                        <Zap className="w-3 h-3 text-teal-400 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-white">{opt.category}:</strong> {opt.impact}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-subtle flex justify-between items-center">
          <span className="text-[11px] text-slate-500 font-mono">
            Powered by DeepSeek-R1 (7B) Cleanroom AST Engine @ 127.0.0.1:11434
          </span>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-mono rounded border border-subtle cursor-pointer"
            >
              CLOSE
            </button>
            {result && onApplyCodeToWorkspace && (
              <button
                onClick={() => {
                  onApplyCodeToWorkspace("EnhancedModule.ts", result.improved_code);
                  onClose();
                }}
                className="px-4 py-2 bg-teal-500 hover:bg-teal-400 text-black text-xs font-bold font-mono rounded flex items-center gap-1.5 cursor-pointer tracking-wider"
              >
                <span>INJECT INTO WORKSPACE</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

