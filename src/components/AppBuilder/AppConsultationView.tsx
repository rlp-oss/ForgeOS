import React from "react";
import { AppConsultationPlan } from "../../types";
import {
  Sparkles,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  Star,
  Cpu,
  Layers,
  HelpCircle,
  Boxes,
} from "lucide-react";

interface AppConsultationViewProps {
  consultation: AppConsultationPlan;
  onUpdateConsultation: (updated: AppConsultationPlan) => void;
  onSynthesizeApp: () => void;
  onResetPrompt: () => void;
  isBuilding: boolean;
  lastSavedTime?: string;
}

export const AppConsultationView: React.FC<AppConsultationViewProps> = ({
  consultation,
  onUpdateConsultation,
  onSynthesizeApp,
  onResetPrompt,
  isBuilding,
  lastSavedTime,
}) => {
  const handleSelectOption = (questionId: string, optionId: string) => {
    const updatedQuestions = consultation.probing_questions.map((q) =>
      q.id === questionId ? { ...q, selected_option_id: optionId } : q
    );
    onUpdateConsultation({ ...consultation, probing_questions: updatedQuestions });
  };

  const handleTogglePackage = (packageName: string) => {
    const updatedStack = consultation.curated_oss_stack.map((p) =>
      p.package_name === packageName
        ? { ...p, is_selected: p.is_selected === false ? true : false }
        : p
    );
    onUpdateConsultation({ ...consultation, curated_oss_stack: updatedStack });
  };

  const handleToggleFeature = (featId: string) => {
    const updatedFeatures = consultation.suggested_features.map((f) =>
      f.id === featId
        ? { ...f, is_enabled: f.is_enabled === false ? true : false }
        : f
    );
    onUpdateConsultation({ ...consultation, suggested_features: updatedFeatures });
  };

  const selectedCount = consultation.curated_oss_stack.filter(
    (pkg) => pkg.is_selected !== false
  ).length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Blueprint Header */}
      <div className="bg-[#0D0D0F] border border-subtle rounded-2xl p-6 sm:p-8 relative overflow-hidden shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-400 text-[11px] font-mono tracking-widest uppercase font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-teal-300" />
              <span>Step 2: AI Solution Architecture</span>
            </span>
            {lastSavedTime && (
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span>Auto-Saved {lastSavedTime}</span>
              </span>
            )}
          </div>

          <button
            onClick={onResetPrompt}
            className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-subtle transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Change Request</span>
          </button>
        </div>

        <h1 className="text-2xl sm:text-3xl font-serif italic text-white tracking-wide leading-snug">
          {consultation.interpreted_title || "Custom Application Solution"}
        </h1>

        <p className="text-sm text-slate-300 mt-2.5 leading-relaxed">
          {consultation.vision_summary}
        </p>

        {/* User's Original Request Reference */}
        <div className="mt-4 p-3 rounded-xl bg-[#080809] border border-subtle flex items-start gap-2.5">
          <span className="text-[11px] font-mono uppercase text-slate-500 tracking-wider shrink-0 mt-0.5">
            Your Request:
          </span>
          <span className="text-xs text-slate-400 font-mono italic">
            "{consultation.user_initial_prompt}"
          </span>
        </div>
      </div>

      {/* Probing Questions (Interactive Tailoring) */}
      <div className="bg-[#0D0D0F] border border-subtle rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-subtle pb-4">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-teal-400" />
              <span>Tailoring Questions & Preferences</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Select what you would like to include to personalize how the application functions.
            </p>
          </div>
          <span className="text-[10px] font-mono px-2 py-1 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
            {consultation.probing_questions.length} Probing Steps
          </span>
        </div>

        <div className="space-y-6">
          {consultation.probing_questions.map((q, qIndex) => {
            const currentSelected = q.selected_option_id || q.options[0]?.id;

            return (
              <div key={q.id} className="bg-[#080809] p-5 rounded-xl border border-subtle space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-teal-400 tracking-widest">
                      Question {qIndex + 1} of {consultation.probing_questions.length}
                    </span>
                    <h3 className="text-sm font-semibold text-slate-100 mt-0.5">
                      {q.question}
                    </h3>
                  </div>
                </div>

                {q.context && (
                  <p className="text-xs text-slate-400 leading-relaxed font-sans">
                    {q.context}
                  </p>
                )}

                {/* Option Pills */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {q.options.map((option) => {
                    const isChecked = currentSelected === option.id;

                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => handleSelectOption(q.id, option.id)}
                        className={`p-3 rounded-xl text-left transition-all cursor-pointer flex items-start gap-3 border ${
                          isChecked
                            ? "bg-teal-500/15 border-teal-500/40 text-slate-100 shadow-[0_0_15px_rgba(45,212,191,0.15)]"
                            : "bg-[#0D0D0F] border-subtle text-slate-400 hover:text-slate-200 hover:bg-white/5"
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                            isChecked
                              ? "border-teal-400 bg-teal-400 text-black"
                              : "border-slate-600 bg-transparent"
                          }`}
                        >
                          {isChecked && <div className="w-1.5 h-1.5 rounded-full bg-black" />}
                        </div>

                        <div className="space-y-0.5">
                          <div className="text-xs font-semibold text-slate-200">
                            {option.label}
                          </div>
                          {option.description && (
                            <div className="text-[11px] text-slate-400 leading-snug">
                              {option.description}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Curated Open-Source Stack from GitHub & Repositories */}
      <div className="bg-[#0D0D0F] border border-subtle rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle pb-4">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Boxes className="w-4 h-4 text-teal-400" />
              <span>Curated Open-Source Solution Stack</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Top-rated GitHub & open-source libraries curated specifically to fulfill this app's requirements.
            </p>
          </div>
          <span className="text-xs font-mono px-2.5 py-1 rounded bg-white/5 text-slate-300 border border-subtle">
            {selectedCount} Selected Modules
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {consultation.curated_oss_stack.map((pkg) => {
            const isSelected = pkg.is_selected !== false;

            return (
              <div
                key={pkg.package_name}
                onClick={() => handleTogglePackage(pkg.package_name)}
                className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? "bg-[#080809] border-teal-500/30 text-slate-100"
                    : "bg-[#080809]/50 border-subtle opacity-60 hover:opacity-80"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-teal-300">
                        {pkg.package_name}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-amber-400 border border-white/10 flex items-center gap-1">
                        <Star className="w-2.5 h-2.5 fill-amber-400" />
                        <span>{pkg.stars}</span>
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-slate-400 border border-white/10">
                        {pkg.license}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-teal-400/90 font-mono font-medium mb-1.5">
                    {pkg.role_in_app}
                  </p>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    {pkg.why_recommended}
                  </p>
                </div>

                <div className="mt-3.5 pt-3 border-t border-subtle flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-500 uppercase">
                    Category: {pkg.category}
                  </span>

                  <span
                    className={`text-[11px] font-mono font-semibold flex items-center gap-1 ${
                      isSelected ? "text-teal-400" : "text-slate-500"
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                        <span>Included</span>
                      </>
                    ) : (
                      <span>Click to Include</span>
                    )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Suggested Features & Add-ons */}
      <div className="bg-[#0D0D0F] border border-subtle rounded-2xl p-6 sm:p-8 space-y-4 shadow-xl">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Layers className="w-4 h-4 text-teal-400" />
          <span>Recommended Feature Capabilities</span>
        </h2>
        <p className="text-xs text-slate-400">
          Toggle the features you would like ForgeOS to weave into the live synthesized application.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {consultation.suggested_features.map((feat) => {
            const isEnabled = feat.is_enabled !== false;

            return (
              <div
                key={feat.id}
                onClick={() => handleToggleFeature(feat.id)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                  isEnabled
                    ? "bg-[#080809] border-teal-500/30 text-slate-100"
                    : "bg-[#080809]/40 border-subtle opacity-50 hover:opacity-75"
                }`}
              >
                <div className="mt-0.5">
                  {isEnabled ? (
                    <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border border-slate-600" />
                  )}
                </div>

                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-slate-200">{feat.title}</div>
                  <div className="text-[11px] text-slate-400 leading-snug">{feat.description}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Primary Action / Launch Synthesizer */}
      <div className="bg-gradient-to-r from-teal-950/40 via-[#0D0D0F] to-teal-950/40 border border-teal-500/30 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-[0_0_30px_rgba(45,212,191,0.1)]">
        <div>
          <span className="text-[10px] font-mono uppercase text-teal-400 tracking-widest font-bold">
            Ready to Build
          </span>
          <h3 className="text-lg font-bold text-white mt-0.5">
            Synthesize Your Custom Application
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-md">
            ForgeOS will bundle your open-source modules, generate production TypeScript source code, and launch your live interactive preview.
          </p>
        </div>

        <button
          id="btn-synthesize-from-consultation"
          onClick={onSynthesizeApp}
          disabled={isBuilding}
          className="w-full sm:w-auto bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-black font-mono font-bold text-sm px-8 py-4 rounded-xl flex items-center justify-center gap-3 shadow-[0_0_25px_rgba(45,212,191,0.35)] transition-all cursor-pointer shrink-0 uppercase tracking-wider"
        >
          {isBuilding ? (
            <>
              <Cpu className="w-5 h-5 animate-spin text-black" />
              <span>Synthesizing Code...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5 text-black" />
              <span>Launch Application</span>
              <ArrowRight className="w-5 h-5" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
