import React, { useState, useEffect } from "react";
import {
  Lightbulb,
  Sparkles,
  TrendingUp,
  Presentation,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Zap,
  Globe2,
  DollarSign,
  Layers,
  Cpu,
  ChevronRight,
  ChevronLeft,
  X,
  RefreshCw,
  Plus,
  Sliders,
  Play,
  Briefcase,
  Target,
  BarChart3,
  Award,
} from "lucide-react";
import { GeneratedApp, SuggestionAgentReport, WorkflowImprovement } from "../../types";
import { runSuggestionAnalysis, applyHybridIndustryUpgrade } from "../../services/api";

interface SuggestionProblemSolverModalProps {
  isOpen: boolean;
  onClose: () => void;
  userPrompt: string;
  currentApp: GeneratedApp | null;
  onApplyHybridUpgrade: (upgradedApp: GeneratedApp, message: string) => void;
}

export const SuggestionProblemSolverModal: React.FC<SuggestionProblemSolverModalProps> = ({
  isOpen,
  onClose,
  userPrompt,
  currentApp,
  onApplyHybridUpgrade,
}) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [report, setReport] = useState<SuggestionAgentReport | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "features" | "presentation" | "hybrid">("overview");
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [selectedAdditions, setSelectedAdditions] = useState<string[]>(["opt-1", "opt-2", "opt-3"]);

  useEffect(() => {
    if (isOpen && !report && !isAnalyzing) {
      handleRunAnalysis();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleRunAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      const res = await runSuggestionAnalysis({
        user_prompt: userPrompt || currentApp?.summary || "Analyze app for workflow optimization and industry problem-solving hybrid potential.",
        app: currentApp,
      });

      if (res && res.report) {
        setReport(res.report);
      }
    } catch (err) {
      console.error("Suggestion analysis error:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const toggleAddition = (id: string) => {
    setSelectedAdditions((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleApplyAll = async () => {
    if (!currentApp || !report) return;
    setIsApplying(true);
    try {
      const selectedTitles = report.recommended_upgrades
        .filter((u) => selectedAdditions.includes(u.id))
        .map((u) => u.title);

      const res = await applyHybridIndustryUpgrade({
        user_prompt: userPrompt,
        app: currentApp,
        selected_improvements: selectedTitles,
        hybrid_vision: report.industry_hybrid_vision,
      });

      if (res && res.updated_app) {
        onApplyHybridUpgrade(res.updated_app, res.message || "Upgraded application with industry hybrid problem solver features.");
        onClose();
      }
    } catch (err) {
      console.error("Failed to apply hybrid upgrade:", err);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="bg-[#0A0A0C] border border-teal-500/30 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-[0_0_50px_rgba(0,0,0,0.9)] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-subtle flex items-center justify-between bg-[#121215]/90 flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold font-mono text-white tracking-wide">
                  Suggestion & Industry Problem-Solver Agent
                </h2>
                <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-semibold flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  <span>Workflow & Hybrid Optimizer</span>
                </span>
              </div>
              <p className="text-xs text-slate-400 font-sans mt-0.5">
                Informs you of your live functional app, analyzes operational workflows, creates ROI presentations, and proposes an industry-solving hybrid vision.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 pt-3 bg-[#0D0D0F] border-b border-subtle flex items-center gap-2 overflow-x-auto text-xs font-mono">
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-3 py-2 border-b-2 font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === "overview"
                ? "border-teal-400 text-teal-300 bg-teal-500/10"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>1. Functional Status</span>
          </button>

          <button
            onClick={() => setActiveTab("features")}
            className={`px-3 py-2 border-b-2 font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === "features"
                ? "border-teal-400 text-teal-300 bg-teal-500/10"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>2. Features & Usability Additions</span>
          </button>

          <button
            onClick={() => setActiveTab("presentation")}
            className={`px-3 py-2 border-b-2 font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === "presentation"
                ? "border-teal-400 text-teal-300 bg-teal-500/10"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>3. Executive ROI Presentation</span>
          </button>

          <button
            onClick={() => setActiveTab("hybrid")}
            className={`px-3 py-2 border-b-2 font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === "hybrid"
                ? "border-amber-400 text-amber-300 bg-amber-500/10"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Briefcase className="w-3.5 h-3.5 text-amber-400" />
            <span>4. Industry Hybrid Vision</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {isAnalyzing ? (
            <div className="bg-[#121215] border border-teal-500/30 rounded-2xl p-12 flex flex-col items-center justify-center text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-teal-400 animate-spin" />
              <div className="text-sm font-mono font-bold text-white">
                Suggestion Agent Formulating Strategic Vision & Workflow Additions...
              </div>
              <p className="text-xs text-slate-400 max-w-md font-sans">
                Scanning your built app codebase, evaluating market friction points, and structuring a high-yield feature presentation.
              </p>
            </div>
          ) : report ? (
            <>
              {/* TAB 1: OVERVIEW & ALREADY-BUILT APP NOTICE */}
              {activeTab === "overview" && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  {/* Status Banner */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-mono font-bold text-emerald-300 uppercase">
                          {report.is_app_already_built ? "App is Fully Built & Functional" : "Live App State Verified"}
                        </h3>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 border border-emerald-500/30">
                          ● Interactive Live Sandbox Ready
                        </span>
                      </div>
                      <p className="text-xs text-slate-200 font-sans leading-relaxed">
                        {report.built_app_status_summary}
                      </p>
                    </div>
                  </div>

                  {/* Discovered Capabilities Matrix */}
                  <div className="space-y-2">
                    <div className="text-xs font-mono uppercase text-slate-400 font-bold flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-teal-400" />
                      <span>Live Capabilities Discovered in Workspace:</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {report.discovered_capabilities.map((cap, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-[#0E0E12] border border-subtle flex items-start gap-2.5 text-xs text-slate-300"
                        >
                          <span className="w-5 h-5 rounded-md bg-teal-500/10 text-teal-400 border border-teal-500/20 flex items-center justify-center font-mono text-[10px] shrink-0 font-bold">
                            {idx + 1}
                          </span>
                          <span className="font-sans leading-relaxed">{cap}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Call-to-action to proceed */}
                  <div className="pt-2 flex justify-between items-center bg-[#121215] p-4 rounded-xl border border-subtle">
                    <div className="text-xs text-slate-400 font-sans">
                      Want to enhance this app to solve high-value industry problems?
                    </div>
                    <button
                      onClick={() => setActiveTab("features")}
                      className="px-4 py-2 bg-teal-500 hover:bg-teal-400 text-black font-mono font-bold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer shadow-[0_0_15px_rgba(45,212,191,0.25)]"
                    >
                      <span>Explore Suggested Additions</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: FEATURES & USABILITY ADDITIONS (SELECTABLE) */}
              {activeTab === "features" && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="space-y-0.5">
                      <h3 className="text-sm font-mono font-bold text-white uppercase">
                        Recommended Workflow & Operational Functions
                      </h3>
                      <p className="text-xs text-slate-400 font-sans">
                        Select the feature and usability additions you want the Problem Solver Agent to integrate:
                      </p>
                    </div>
                    <span className="text-xs font-mono text-teal-400">
                      {selectedAdditions.length} of {report.recommended_upgrades.length} Selected
                    </span>
                  </div>

                  <div className="space-y-4">
                    {report.recommended_upgrades.map((upgrade) => {
                      const isSelected = selectedAdditions.includes(upgrade.id);
                      return (
                        <div
                          key={upgrade.id}
                          onClick={() => toggleAddition(upgrade.id)}
                          className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer select-none space-y-3 ${
                            isSelected
                              ? "bg-[#121215] border-teal-500/50 shadow-[0_0_20px_rgba(45,212,191,0.15)]"
                              : "bg-[#0A0A0C] border-subtle hover:border-white/10 opacity-70"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3">
                              <div
                                className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                                  isSelected
                                    ? "bg-teal-500 text-black font-bold"
                                    : "bg-white/5 text-slate-500 border border-white/10"
                                }`}
                              >
                                {isSelected ? <CheckCircle2 className="w-4 h-4" /> : <Plus className="w-3.5 h-3.5" />}
                              </div>
                              <div>
                                <div className="text-sm font-bold text-white flex items-center gap-2 flex-wrap">
                                  <span>{upgrade.title}</span>
                                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-500/10 text-teal-300 border border-teal-500/20">
                                    {upgrade.category}
                                  </span>
                                </div>
                                <div className="text-xs text-slate-400 font-sans mt-1">
                                  <span className="text-amber-400 font-semibold font-mono">Problem Solved: </span>
                                  <span>{upgrade.problem_solved}</span>
                                </div>
                              </div>
                            </div>

                            <span className="text-[11px] font-mono text-emerald-400 shrink-0 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                              {upgrade.confidence_rating}% ROI Match
                            </span>
                          </div>

                          {/* Features & Usability Grid */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs font-sans">
                            {/* Features & Benefits */}
                            <div className="p-3 bg-black/40 rounded-xl border border-white/5 space-y-1.5">
                              <div className="font-mono text-[11px] text-teal-300 font-bold uppercase">
                                Key Features & Benefits:
                              </div>
                              <ul className="space-y-1 text-slate-300">
                                {upgrade.features.map((f, i) => (
                                  <li key={i} className="flex items-start gap-1.5">
                                    <span className="text-teal-400">✓</span>
                                    <span>{f}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Usability & Industry Impact */}
                            <div className="p-3 bg-black/40 rounded-xl border border-white/5 space-y-1.5">
                              <div className="font-mono text-[11px] text-amber-300 font-bold uppercase">
                                Usability & Workflow Impact:
                              </div>
                              <p className="text-slate-300 leading-relaxed">
                                {upgrade.usability_impact}
                              </p>
                              <div className="text-[10px] font-mono text-slate-400 pt-1">
                                Target Market: {upgrade.industry_target}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: EXECUTIVE ROI PRESENTATION */}
              {activeTab === "presentation" && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-slate-400 uppercase font-bold flex items-center gap-1.5">
                      <Presentation className="w-4 h-4 text-teal-400" />
                      <span>Executive Pitch Deck — Slide {currentSlideIndex + 1} of {report.presentation_slides.length}</span>
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setCurrentSlideIndex((prev) => Math.max(0, prev - 1))}
                        disabled={currentSlideIndex === 0}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 text-white transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setCurrentSlideIndex((prev) => Math.min(report.presentation_slides.length - 1, prev + 1))}
                        disabled={currentSlideIndex === report.presentation_slides.length - 1}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 text-white transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Slide Canvas */}
                  <div className="bg-[#121215] border-2 border-teal-500/40 rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden space-y-6">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none"></div>

                    <div className="space-y-1.5 border-b border-subtle pb-4">
                      <div className="text-xs font-mono text-teal-400 uppercase font-bold tracking-widest">
                        Strategy Slide #{currentSlideIndex + 1}
                      </div>
                      <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                        {report.presentation_slides[currentSlideIndex].title}
                      </h2>
                      <p className="text-sm text-slate-300 font-sans">
                        {report.presentation_slides[currentSlideIndex].subtitle}
                      </p>
                    </div>

                    <div className="space-y-3 py-2">
                      {report.presentation_slides[currentSlideIndex].key_points.map((pt, idx) => (
                        <div key={idx} className="flex items-center gap-3 text-sm text-slate-200 font-sans">
                          <div className="w-2 h-2 rounded-full bg-teal-400 shrink-0"></div>
                          <span>{pt}</span>
                        </div>
                      ))}
                    </div>

                    <div className="p-4 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center gap-3">
                      <Award className="w-5 h-5 text-teal-400 shrink-0" />
                      <div className="text-xs font-mono text-teal-200 font-semibold">
                        {report.presentation_slides[currentSlideIndex].benefit_callout}
                      </div>
                    </div>
                  </div>

                  {/* Slide Thumbnail Dots */}
                  <div className="flex justify-center gap-2">
                    {report.presentation_slides.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setCurrentSlideIndex(i)}
                        className={`w-3 h-3 rounded-full transition-all cursor-pointer ${
                          currentSlideIndex === i ? "bg-teal-400 w-8" : "bg-white/20 hover:bg-white/40"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: INDUSTRY HYBRID VISION */}
              {activeTab === "hybrid" && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="bg-[#121215] border-2 border-amber-500/40 rounded-2xl p-6 sm:p-8 space-y-5 shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>

                    <div className="flex items-start justify-between gap-4 flex-wrap">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 font-mono text-xs border border-amber-500/40 font-bold">
                            Major Industry Problem Solver
                          </span>
                          <span className="text-xs font-mono text-slate-400">
                            Target: {report.industry_hybrid_vision.industry_name}
                          </span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-2">
                          {report.industry_hybrid_vision.hybrid_solution_name}
                        </h2>
                      </div>

                      <div className="p-3 bg-black/60 rounded-xl border border-amber-500/30 text-right">
                        <div className="text-[10px] font-mono text-slate-400 uppercase">Market Readiness</div>
                        <div className="text-xl font-bold font-mono text-amber-400">
                          {report.industry_hybrid_vision.market_readiness_score}/100
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-sans">
                      <div className="p-4 bg-black/40 rounded-xl border border-white/5 space-y-1.5">
                        <div className="font-mono text-[11px] text-rose-400 font-bold uppercase flex items-center gap-1.5">
                          <Target className="w-4 h-4" />
                          <span>Industry Bottleneck:</span>
                        </div>
                        <p className="text-slate-300 leading-relaxed">
                          {report.industry_hybrid_vision.major_industry_bottleneck}
                        </p>
                      </div>

                      <div className="p-4 bg-black/40 rounded-xl border border-white/5 space-y-1.5">
                        <div className="font-mono text-[11px] text-emerald-400 font-bold uppercase flex items-center gap-1.5">
                          <TrendingUp className="w-4 h-4" />
                          <span>ROI & Value Proposition:</span>
                        </div>
                        <p className="text-slate-300 leading-relaxed">
                          {report.industry_hybrid_vision.value_proposition}
                        </p>
                        <div className="text-[11px] font-mono text-teal-300 font-bold pt-1">
                          Projection: {report.industry_hybrid_vision.roi_projection}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom Action Bar */}
              <div className="p-4 bg-[#121215] border border-teal-500/30 rounded-2xl flex items-center justify-between flex-wrap gap-3">
                <div>
                  <div className="text-xs font-mono font-bold text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Apply Optimized Hybrid Vision to Workspace?</span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-sans">
                    Fuses {selectedAdditions.length} operational additions and upgrades to {report.industry_hybrid_vision.hybrid_solution_name}.
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={onClose}
                    className="px-4 py-2.5 bg-white/5 hover:bg-white/10 text-slate-300 font-mono text-xs rounded-xl border border-subtle transition-colors cursor-pointer"
                  >
                    Keep Current Version
                  </button>

                  <button
                    onClick={handleApplyAll}
                    disabled={isApplying || selectedAdditions.length === 0}
                    className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black font-mono font-bold text-xs uppercase tracking-wider rounded-xl flex items-center gap-2 transition-all cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.35)]"
                  >
                    {isApplying ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-black" />
                        <span>Upgrading to Hybrid Architecture...</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 fill-black" />
                        <span>Apply Hybrid Upgrade ({selectedAdditions.length} Features)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
