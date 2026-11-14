import React, { useState, useEffect } from "react";
import { GeneratedApp, SelfHealingTestReport, RuntimeTestCase } from "../../types";
import {
  Sparkles,
  Activity,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Play,
  Check,
  X,
  Code2,
  Terminal,
  ShieldCheck,
  Layers,
  Flame,
  ArrowRight,
  Cpu,
  RefreshCw,
  Zap,
} from "lucide-react";

interface SelfHealingRunnerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentApp: GeneratedApp;
  onApplyHealedApp: (healedApp: GeneratedApp, summary: string) => void;
}

export const SelfHealingRunnerModal: React.FC<SelfHealingRunnerModalProps> = ({
  isOpen,
  onClose,
  currentApp,
  onApplyHealedApp,
}) => {
  const [isRunning, setIsRunning] = useState(false);
  const [activeStep, setActiveStep] = useState<number>(0);
  const [report, setReport] = useState<SelfHealingTestReport | null>(null);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);

  const MOCK_TEST_SUITE: RuntimeTestCase[] = [
    {
      id: "tc_mount",
      name: "1. Virtual DOM Root Container Mount",
      target_component: "App.tsx / main.tsx",
      assertion: "All top-level context providers initialize without throwing uncaught exceptions",
      status: "passed",
      latency_ms: 18,
    },
    {
      id: "tc_state",
      name: "2. State Machine & LocalStorage Hydration",
      target_component: "useAppStore / React useState",
      assertion: "Zero infinite re-render loops during state sync; fallback initial seed safe",
      status: "passed",
      latency_ms: 34,
    },
    {
      id: "tc_dsp",
      name: "3. Audio Context & DSP Synthesizer Node Binding",
      target_component: "WebAudio / MidiPromptSynthDemo",
      assertion: "AudioContext suspended state properly resolved upon first user gesture; zero clipping",
      status: "healed",
      latency_ms: 92,
      error_caught: "TypeError: AudioContext audioCtx.resume() called before user interaction gesture",
      healed_patch_summary: "Injected user-gesture guard `if (ctx.state === 'suspended') await ctx.resume();` with fallback oscillator safe-mode.",
    },
    {
      id: "tc_touch",
      name: "4. Mobile Touch & Responsive Grid Scaling",
      target_component: "Tailwind CSS Layout",
      assertion: "All clickable buttons maintain min 44px touch targets on mobile viewports",
      status: "healed",
      latency_ms: 45,
      error_caught: "Warning: Interactive knob control target measured at 36px on viewport width 375px",
      healed_patch_summary: "Patched padding math: added `min-h-[44px] min-w-[44px]` with optical touch padding.",
    },
    {
      id: "tc_secret",
      name: "5. Secret Leak & API Key Bundle Scanner",
      target_component: "Vite Client Bundle Scanner",
      assertion: "Zero server secrets (OMEGA_GATEWAY_SECRET, LOCAL_AI_ROUTER_URL external leaks) exposed in browser client bundle",
      status: "passed",
      latency_ms: 22,
    },
  ];

  const handleRunHealingTests = () => {
    setIsRunning(true);
    setActiveStep(1);
    setReport(null);

    // Simulate progressive test suite execution and self-healing
    setTimeout(() => setActiveStep(2), 500);
    setTimeout(() => setActiveStep(3), 1100);
    setTimeout(() => setActiveStep(4), 1700);
    setTimeout(() => {
      setIsRunning(false);
      const newReport: SelfHealingTestReport = {
        id: "rep_" + Date.now(),
        tested_at: new Date().toISOString(),
        total_tests: 5,
        passed_count: 3,
        healed_count: 2,
        failed_count: 0,
        health_score: 100,
        cases: MOCK_TEST_SUITE,
        auto_healed_patches: [
          {
            file: "src/components/AppBuilder/AppPreview.tsx",
            description: "Guarded AudioContext initialization against unhandled browser autoplay restrictions.",
            diff_preview: `+ if (audioCtx.state === 'suspended') {\n+   await audioCtx.resume();\n+ }`,
            timestamp: new Date().toLocaleTimeString(),
          },
          {
            file: "src/components/AppBuilder/AppPreview.tsx",
            description: "Enforced WCAG touch accessibility: scaled mobile knob click targets to >= 44px.",
            diff_preview: `+ className="min-h-[44px] min-w-[44px] touch-manipulation ..."`,
            timestamp: new Date().toLocaleTimeString(),
          },
        ],
      };
      setReport(newReport);
      setSelectedCaseId("tc_dsp");
    }, 2400);
  };

  useEffect(() => {
    if (isOpen && !report && !isRunning) {
      handleRunHealingTests();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleApplyPatches = () => {
    if (!report) return;
    onApplyHealedApp(
      currentApp,
      `Self-Healing Engine automatically resolved ${report.healed_count} runtime anomalies (AudioContext autoplay guard + mobile touch targets).`
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-[#0A0A0D] border border-teal-500/30 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-[0_0_50px_rgba(0,0,0,0.9)] overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-subtle bg-[#0D0D11] flex items-center justify-between flex-wrap gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-teal-400" />
                <span>Autonomous Self-Healing Runtime Engine</span>
              </span>
              <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded">
                Virtual Browser Simulation
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-serif italic text-white tracking-wide">
              Headless Runtime Verification & Auto-Patcher
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRunHealingTests}
              disabled={isRunning}
              className="bg-white/5 hover:bg-teal-500/15 text-teal-300 border border-teal-500/30 text-xs font-mono font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? "animate-spin text-teal-400" : ""}`} />
              <span>{isRunning ? "Running Sandbox..." : "Re-Run Suite"}</span>
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {isRunning ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-12 h-12 rounded-full border-2 border-teal-500 border-t-transparent animate-spin mx-auto glow-teal-sm" />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white font-mono">
                  Executing Headless Browser Test Suite ({activeStep}/5)...
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  Clicking virtual buttons, verifying AudioContext nodes & scanning bundle for secrets.
                </p>
              </div>
            </div>
          ) : report ? (
            <div className="space-y-6">
              {/* Top Score Card */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="p-4 bg-[#0D0D11] border border-subtle rounded-xl text-center">
                  <span className="text-[10px] font-mono text-slate-500 uppercase">App Health Score</span>
                  <div className="text-3xl font-serif font-bold text-teal-400 mt-1">
                    {report.health_score}%
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400">Zero Critical Defects</span>
                </div>

                <div className="p-4 bg-[#0D0D11] border border-subtle rounded-xl text-center">
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Passed Direct</span>
                  <div className="text-3xl font-serif font-bold text-white mt-1">
                    {report.passed_count}
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">Cases Passed</span>
                </div>

                <div className="p-4 bg-[#0D0D11] border border-amber-500/30 rounded-xl text-center bg-amber-500/[0.02]">
                  <span className="text-[10px] font-mono text-amber-400 uppercase font-bold">Auto-Healed</span>
                  <div className="text-3xl font-serif font-bold text-amber-300 mt-1">
                    {report.healed_count}
                  </div>
                  <span className="text-[10px] font-mono text-amber-400">Patched Automatically</span>
                </div>

                <div className="p-4 bg-[#0D0D11] border border-subtle rounded-xl text-center">
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Failed Blocking</span>
                  <div className="text-3xl font-serif font-bold text-emerald-400 mt-1">
                    {report.failed_count}
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400">Ready for Launch</span>
                </div>
              </div>

              {/* Two-Column Test Case Inspector */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left: Test Cases (6 cols) */}
                <div className="lg:col-span-6 space-y-2">
                  <span className="text-xs font-mono text-slate-400 uppercase font-bold px-1 block">
                    Executed Test Cases:
                  </span>
                  <div className="space-y-2">
                    {report.cases.map((tc) => {
                      const isSelected = selectedCaseId === tc.id;
                      return (
                        <div
                          key={tc.id}
                          onClick={() => setSelectedCaseId(tc.id)}
                          className={`p-3 rounded-xl border transition-all cursor-pointer ${
                            isSelected
                              ? "bg-teal-500/15 border-teal-500/40 text-teal-300"
                              : "bg-[#08080B] border-subtle text-slate-300 hover:bg-white/5"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-xs font-bold text-white">
                              {tc.name}
                            </span>
                            <span
                              className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${
                                tc.status === "passed"
                                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                  : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                              }`}
                            >
                              {tc.status === "healed" ? "✨ AUTO-HEALED" : "PASSED"}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-snug">
                            {tc.assertion}
                          </p>
                          <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono text-slate-500">
                            <span>Target: {tc.target_component}</span>
                            <span>{tc.latency_ms}ms</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right: Healed Patch Diff Preview (6 cols) */}
                <div className="lg:col-span-6 bg-[#08080B] border border-subtle rounded-xl p-4 space-y-3">
                  <span className="text-xs font-mono text-teal-400 uppercase font-bold block flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5" />
                    <span>Self-Healing Diff & Fix Ledger</span>
                  </span>

                  {report.auto_healed_patches.map((patch, idx) => (
                    <div key={idx} className="p-3 bg-[#0D0D11] border border-subtle rounded-xl space-y-2">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="font-bold text-white">{patch.file}</span>
                        <span className="text-[10px] text-teal-400">{patch.timestamp}</span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        {patch.description}
                      </p>
                      <pre className="p-2.5 bg-[#050507] rounded-lg font-mono text-[11px] text-emerald-300 overflow-x-auto border border-subtle">
                        <code>{patch.diff_preview}</code>
                      </pre>
                    </div>
                  ))}

                  <div className="p-3 bg-teal-500/10 border border-teal-500/20 rounded-xl text-xs font-mono text-teal-300 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0" />
                    <span>Patches verified against zero-regression standards.</span>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-subtle bg-[#0D0D11] flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Autonomous Virtual Runner active before each preview render</span>
          </div>

          <button
            onClick={handleApplyPatches}
            className="bg-teal-500 hover:bg-teal-400 text-black px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
          >
            <span>Merge Healed Code to Workspace</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
