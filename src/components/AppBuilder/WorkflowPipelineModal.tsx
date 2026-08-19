import React, { useState } from "react";
import {
  PipelineStageId,
  PipelineStageConfig,
  DeploymentGuardrailState,
  Tester,
} from "../../types";
import {
  CheckCircle2,
  Circle,
  Lock,
  Unlock,
  ShieldCheck,
  AlertTriangle,
  Users,
  Rocket,
  ArrowRight,
  Sparkles,
  Layers,
  ChevronRight,
  ExternalLink,
  Mail,
  Terminal,
  HelpCircle,
  FileCheck,
  Check,
  X,
  Play,
  RotateCcw,
  Zap,
  Globe,
  Info,
} from "lucide-react";

interface WorkflowPipelineModalProps {
  isOpen: boolean;
  onClose: () => void;
  guardrailState: DeploymentGuardrailState;
  onUpdateGuardrailState: (newState: DeploymentGuardrailState) => void;
  testers: Tester[];
  appName?: string;
}

export const WorkflowPipelineModal: React.FC<WorkflowPipelineModalProps> = ({
  isOpen,
  onClose,
  guardrailState,
  onUpdateGuardrailState,
  testers,
  appName = "ReForgeOS",
}) => {
  const [selectedStageId, setSelectedStageId] = useState<PipelineStageId>(guardrailState.current_stage || "testing");
  const [newTesterEmail, setNewTesterEmail] = useState("");
  const [showDeploymentWalkthrough, setShowDeploymentWalkthrough] = useState(false);
  const [copiedStep, setCopiedStep] = useState<number | null>(null);

  if (!isOpen) return null;

  const currentStage = guardrailState.stages[selectedStageId];
  const allStagesList: PipelineStageConfig[] = (Object.values(guardrailState.stages) as PipelineStageConfig[]).sort(
    (a, b) => a.step_number - b.step_number
  );

  // Check if all prior stages are approved to unlock public deployment
  const arePriorStagesApproved =
    guardrailState.stages.planning.is_approved &&
    guardrailState.stages.developing.is_approved &&
    guardrailState.stages.branding.is_approved &&
    guardrailState.stages.testing.is_approved;

  // Toggle checklist item
  const handleToggleChecklistItem = (stageId: PipelineStageId, itemId: string) => {
    const stage = guardrailState.stages[stageId];
    const updatedChecklist = stage.checklist.map((item) =>
      item.id === itemId ? { ...item, is_completed: !item.is_completed } : item
    );

    // Auto calculate if stage is approved if all required items are checked
    const allRequiredCompleted = updatedChecklist.every((i) => !i.required || i.is_completed);

    const updatedStage: PipelineStageConfig = {
      ...stage,
      checklist: updatedChecklist,
      is_approved: allRequiredCompleted,
      inspector: {
        ...stage.inspector,
        verdict: allRequiredCompleted ? "approved" : "pending",
        checked_at: new Date().toISOString(),
      },
    };

    // Calculate next stage unlock
    const updatedStages = { ...guardrailState.stages, [stageId]: updatedStage };

    // If current stage is approved, unlock next stage
    if (stageId === "planning" && allRequiredCompleted) {
      updatedStages.developing = { ...updatedStages.developing, is_unlocked: true };
    } else if (stageId === "developing" && allRequiredCompleted) {
      updatedStages.branding = { ...updatedStages.branding, is_unlocked: true };
    } else if (stageId === "branding" && allRequiredCompleted) {
      updatedStages.testing = { ...updatedStages.testing, is_unlocked: true };
    } else if (stageId === "testing" && allRequiredCompleted) {
      updatedStages.deployment = { ...updatedStages.deployment, is_unlocked: true };
    }

    const canDeployPublic =
      updatedStages.planning.is_approved &&
      updatedStages.developing.is_approved &&
      updatedStages.branding.is_approved &&
      updatedStages.testing.is_approved &&
      updatedStages.deployment.checklist.every((i) => !i.required || i.is_completed);

    const newState: DeploymentGuardrailState = {
      ...guardrailState,
      stages: updatedStages,
      is_public_deploy_locked: !canDeployPublic,
      lock_reason: canDeployPublic
        ? "All quality inspection gates passed! Public Production deployment unlocked."
        : "Deployment locked to Beta Testers only until all stage requirements and inspector sign-offs are completed.",
      deployment_mode: canDeployPublic ? "public_production" : "tester_sandbox_only",
      last_audit_timestamp: new Date().toISOString(),
    };

    onUpdateGuardrailState(newState);
  };

  // Inspector verdict change
  const handleSignOffStage = (stageId: PipelineStageId) => {
    const stage = guardrailState.stages[stageId];
    const completedChecklist = stage.checklist.map((item) => ({ ...item, is_completed: true }));

    const updatedStage: PipelineStageConfig = {
      ...stage,
      checklist: completedChecklist,
      is_approved: true,
      inspector: {
        ...stage.inspector,
        verdict: "approved",
        critique_notes: `Official Quality Sign-Off granted by ${stage.inspector.name}. All stage standards satisfied.`,
        checked_at: new Date().toISOString(),
      },
    };

    const updatedStages = { ...guardrailState.stages, [stageId]: updatedStage };

    if (stageId === "planning") updatedStages.developing = { ...updatedStages.developing, is_unlocked: true };
    if (stageId === "developing") updatedStages.branding = { ...updatedStages.branding, is_unlocked: true };
    if (stageId === "branding") updatedStages.testing = { ...updatedStages.testing, is_unlocked: true };
    if (stageId === "testing") updatedStages.deployment = { ...updatedStages.deployment, is_unlocked: true };

    const canDeployPublic =
      updatedStages.planning.is_approved &&
      updatedStages.developing.is_approved &&
      updatedStages.branding.is_approved &&
      updatedStages.testing.is_approved;

    const newState: DeploymentGuardrailState = {
      ...guardrailState,
      stages: updatedStages,
      is_public_deploy_locked: !canDeployPublic,
      lock_reason: canDeployPublic
        ? "All quality inspection gates passed! Public Production deployment unlocked."
        : "Testing stage sign-off required before public production deployment.",
      deployment_mode: canDeployPublic ? "public_production" : "tester_sandbox_only",
      last_audit_timestamp: new Date().toISOString(),
    };

    onUpdateGuardrailState(newState);
  };

  // Add beta tester email
  const handleAddTesterEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTesterEmail.trim() || !newTesterEmail.includes("@")) return;
    if (guardrailState.eligible_tester_emails.includes(newTesterEmail.trim())) return;

    const updatedEmails = [...guardrailState.eligible_tester_emails, newTesterEmail.trim()];
    onUpdateGuardrailState({
      ...guardrailState,
      eligible_tester_emails: updatedEmails,
    });
    setNewTesterEmail("");
  };

  // Remove beta tester email
  const handleRemoveTesterEmail = (email: string) => {
    const updatedEmails = guardrailState.eligible_tester_emails.filter((e) => e !== email);
    onUpdateGuardrailState({
      ...guardrailState,
      eligible_tester_emails: updatedEmails,
    });
  };

  const handleCopyCode = (text: string, stepIdx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedStep(stepIdx);
    setTimeout(() => setCopiedStep(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-[#0A0A0C] border border-subtle rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-[0_0_50px_rgba(0,0,0,0.9)] overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-subtle bg-[#0D0D10] flex items-center justify-between flex-wrap gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-400 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1">
                <Layers className="w-3 h-3 text-teal-400" />
                <span>5-Stage App Lifecycle Pipeline</span>
              </span>
              <span
                className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1.5 ${
                  guardrailState.is_public_deploy_locked
                    ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                    : "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                }`}
              >
                {guardrailState.is_public_deploy_locked ? (
                  <>
                    <Lock className="w-3 h-3 text-amber-400" />
                    <span>GUARDRAIL: TESTERS ONLY</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-3 h-3 text-emerald-400" />
                    <span>PUBLIC PRODUCTION UNLOCKED</span>
                  </>
                )}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-serif italic text-white tracking-wide">
              {appName} Quality & Deployment Pipeline
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowDeploymentWalkthrough(!showDeploymentWalkthrough)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                showDeploymentWalkthrough
                  ? "bg-teal-500 text-black border-teal-400 shadow-[0_0_15px_rgba(45,212,191,0.3)]"
                  : "bg-white/5 hover:bg-white/10 text-teal-300 border-teal-500/30"
              }`}
            >
              <Rocket className="w-3.5 h-3.5" />
              <span>{showDeploymentWalkthrough ? "Hide Walkthrough" : "Deployment Walkthrough"}</span>
            </button>

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 5-Step Pipeline Progress Tracker Bar */}
        <div className="bg-[#08080A] border-b border-subtle px-3 sm:px-6 py-3 overflow-x-auto">
          <div className="flex items-center justify-between min-w-[620px] gap-2">
            {allStagesList.map((stg, idx) => {
              const isSelected = selectedStageId === stg.id;
              const isApproved = stg.is_approved;
              const isLocked = !stg.is_unlocked;

              return (
                <React.Fragment key={stg.id}>
                  <button
                    onClick={() => setSelectedStageId(stg.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all cursor-pointer text-left ${
                      isSelected
                        ? "bg-teal-500/15 border border-teal-500/40 text-teal-300 shadow-[0_0_15px_rgba(45,212,191,0.15)]"
                        : isApproved
                        ? "bg-emerald-500/10 border border-emerald-500/20 text-slate-200 hover:bg-emerald-500/15"
                        : isLocked
                        ? "opacity-50 text-slate-500 hover:opacity-75"
                        : "bg-white/5 border border-subtle text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    <div className="text-base">{stg.icon}</div>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-mono font-bold">
                          {stg.step_number}. {stg.short_label}
                        </span>
                        {isApproved ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        ) : isLocked ? (
                          <Lock className="w-3 h-3 text-slate-500" />
                        ) : (
                          <Circle className="w-3 h-3 text-amber-400 animate-pulse" />
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {isApproved ? "Approved" : isLocked ? "Locked" : "In Progress"}
                      </div>
                    </div>
                  </button>

                  {idx < allStagesList.length - 1 && (
                    <ChevronRight className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Deployment Walkthrough Panel (If Toggled) */}
          {showDeploymentWalkthrough && (
            <div className="bg-[#0E0E12] border border-teal-500/40 rounded-xl p-5 space-y-4 shadow-[0_0_30px_rgba(45,212,191,0.1)] animate-in fade-in duration-200">
              <div className="flex items-center justify-between border-b border-subtle pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🚀</span>
                  <div>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                      <span>Google Cloud Run & ReForgeOS Deployment Guide</span>
                      <span className="text-[10px] bg-teal-500/20 text-teal-400 px-2 py-0.5 rounded">PORT 3000 STRICT</span>
                    </h3>
                    <p className="text-xs text-slate-400">
                      Step-by-step instructions for taking an app from the Beta Testing stage to a live Cloud container.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowDeploymentWalkthrough(false)}
                  className="text-xs text-slate-400 hover:text-white px-2 py-1 bg-white/5 rounded"
                >
                  Close Guide
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans">
                {/* Step 1 */}
                <div className="p-3.5 bg-[#08080A] border border-subtle rounded-xl space-y-2">
                  <div className="flex items-center justify-between font-mono font-bold text-teal-300">
                    <span>STEP 1: Verify Port 3000 Ingress Binding</span>
                    <span className="text-[10px] text-slate-500">0.0.0.0:3000</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Cloud Run routes external reverse proxy traffic exclusively to port 3000. In <code className="text-teal-400">server.ts</code>, verify that your server listens to <code className="text-teal-400">0.0.0.0</code> and port <code className="text-teal-400">3000</code>.
                  </p>
                  <div className="bg-[#121216] p-2 rounded-lg font-mono text-[11px] text-slate-300 flex justify-between items-center">
                    <code>app.listen(3000, "0.0.0.0")</code>
                    <button
                      onClick={() => handleCopyCode(`app.listen(3000, "0.0.0.0", () => console.log("ReForgeOS running on 3000"));`, 1)}
                      className="text-[10px] text-teal-400 hover:text-teal-300 px-2 py-0.5 bg-teal-500/10 rounded"
                    >
                      {copiedStep === 1 ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="p-3.5 bg-[#08080A] border border-subtle rounded-xl space-y-2">
                  <div className="flex items-center justify-between font-mono font-bold text-teal-300">
                    <span>STEP 2: Package & Compile Build Artifacts</span>
                    <span className="text-[10px] text-slate-500">npm run build</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Vite compiles the frontend into static client files in <code className="text-teal-400">dist/</code> and esbuild compiles <code className="text-teal-400">server.ts</code> into <code className="text-teal-400">dist/server.cjs</code>.
                  </p>
                  <div className="bg-[#121216] p-2 rounded-lg font-mono text-[11px] text-slate-300 flex justify-between items-center">
                    <code>npm run build && node dist/server.cjs</code>
                    <button
                      onClick={() => handleCopyCode(`npm run build && node dist/server.cjs`, 2)}
                      className="text-[10px] text-teal-400 hover:text-teal-300 px-2 py-0.5 bg-teal-500/10 rounded"
                    >
                      {copiedStep === 2 ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="p-3.5 bg-[#08080A] border border-subtle rounded-xl space-y-2">
                  <div className="flex items-center justify-between font-mono font-bold text-teal-300">
                    <span>STEP 3: Complete Testing & Quality Sign-Offs</span>
                    <span className="text-[10px] text-slate-500">Guardrail Rule</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Ensure all assigned quality inspectors (Planning, Developing, Branding, Testing) have checked their respective requirement boxes and granted sign-off.
                  </p>
                  <div className="text-[11px] text-amber-400 bg-amber-500/10 p-2 rounded border border-amber-500/20">
                    ⚠️ While in Testing Stage, the app is accessible ONLY by emails listed in the Beta Tester Cohort.
                  </div>
                </div>

                {/* Step 4 */}
                <div className="p-3.5 bg-[#08080A] border border-subtle rounded-xl space-y-2">
                  <div className="flex items-center justify-between font-mono font-bold text-teal-300">
                    <span>STEP 4: Public Production Release Launch</span>
                    <span className="text-[10px] text-emerald-400">Go Live</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Click "Approve & Unlock Public Launch" in Stage 5. This removes tester restrictions and publishes your production service URL.
                  </p>
                  <div className="bg-[#121216] p-2 rounded-lg font-mono text-[11px] text-emerald-400 flex justify-between items-center">
                    <span className="truncate">{guardrailState.public_launch_url}</span>
                    <a
                      href={guardrailState.public_launch_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] text-teal-400 hover:underline flex items-center gap-1 shrink-0"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Current Selected Stage Detail View */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Column: Stage Overview & Checklist (7 Cols) */}
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-[#0D0D10] border border-subtle rounded-xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{currentStage.icon}</span>
                      <h3 className="text-base sm:text-lg font-bold text-white tracking-wide">
                        {currentStage.title}
                      </h3>
                    </div>
                    <p className="text-xs text-teal-400 font-mono font-medium">
                      {currentStage.subtitle}
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed pt-1">
                      {currentStage.description}
                    </p>
                  </div>

                  <span
                    className={`text-[10px] font-mono font-bold uppercase px-2.5 py-1 rounded-full border shrink-0 ${
                      currentStage.is_approved
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                        : "bg-amber-500/10 text-amber-400 border-amber-500/30"
                    }`}
                  >
                    {currentStage.is_approved ? "Stage Approved" : "Gate Incomplete"}
                  </span>
                </div>

                {/* Checklist Items */}
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-xs font-mono text-slate-400 pb-1">
                    <span className="uppercase tracking-wider font-bold">
                      Stage Requirements Checklist ({currentStage.checklist.filter((i) => i.is_completed).length}/{currentStage.checklist.length} Completed):
                    </span>
                    <button
                      onClick={() => handleSignOffStage(currentStage.id)}
                      className="text-teal-400 hover:text-teal-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Mark All Passed</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {currentStage.checklist.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => handleToggleChecklistItem(currentStage.id, item.id)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                          item.is_completed
                            ? "bg-emerald-500/5 border-emerald-500/30 text-slate-200"
                            : "bg-[#08080A] border-subtle text-slate-400 hover:border-slate-700"
                        }`}
                      >
                        <button
                          type="button"
                          className={`w-5 h-5 rounded-md border flex items-center justify-center mt-0.5 transition-colors shrink-0 ${
                            item.is_completed
                              ? "bg-emerald-500 border-emerald-400 text-black"
                              : "border-slate-600 bg-transparent hover:border-teal-400"
                          }`}
                        >
                          {item.is_completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </button>

                        <div className="space-y-0.5 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-xs font-medium ${item.is_completed ? "text-white font-semibold" : "text-slate-300"}`}>
                              {item.title}
                            </span>
                            {item.required && (
                              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20">
                                Required Gate
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 leading-snug">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Assigned Quality Inspector & Tester Email Guardrails (5 Cols) */}
            <div className="lg:col-span-5 space-y-4">
              {/* Assigned Quality Inspector Card */}
              <div className="bg-[#0D0D10] border border-subtle rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-subtle pb-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                    <ShieldCheck className="w-4 h-4 text-teal-400" />
                    <span>Assigned Quality Inspector:</span>
                  </div>
                  <span
                    className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${
                      currentStage.inspector.verdict === "approved"
                        ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                        : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                    }`}
                  >
                    Verdict: {currentStage.inspector.verdict}
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-xl shrink-0">
                    {currentStage.inspector.avatar_icon}
                  </div>
                  <div className="space-y-0.5 min-w-0">
                    <h4 className="text-xs font-bold text-white truncate">
                      {currentStage.inspector.name}
                    </h4>
                    <p className="text-[11px] text-teal-400 font-mono">
                      {currentStage.inspector.role}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Focus: {currentStage.inspector.focus_area}
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-[#08080A] rounded-xl border border-subtle text-[11px] text-slate-300 space-y-1">
                  <span className="text-[10px] font-mono text-slate-500 block uppercase font-bold">
                    Inspector Evaluation & Review Notes:
                  </span>
                  <p className="italic text-slate-300 leading-relaxed">
                    "{currentStage.inspector.critique_notes || "All stage criteria are continuously audited against specifications."}"
                  </p>
                  {currentStage.inspector.checked_at && (
                    <span className="text-[9px] font-mono text-slate-500 block pt-1">
                      Last Audited: {new Date(currentStage.inspector.checked_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  )}
                </div>

                <button
                  onClick={() => handleSignOffStage(currentStage.id)}
                  className="w-full bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 rounded-xl py-2 text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FileCheck className="w-3.5 h-3.5" />
                  <span>Grant Inspector Sign-Off for Stage</span>
                </button>
              </div>

              {/* Guardrail: Beta Tester Access Control (Email Whitelist) */}
              <div className="bg-[#0D0D10] border border-subtle rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-subtle pb-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-amber-300 uppercase tracking-wider">
                    <Users className="w-4 h-4 text-amber-400" />
                    <span>Beta Tester Email Whitelist:</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 bg-white/5 px-2 py-0.5 rounded border border-subtle">
                    {guardrailState.eligible_tester_emails.length} Authorized Emails
                  </span>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  While testing requirements are in progress, apps cannot be deployed to the general public—access is strictly locked to testers with emails attached to the project.
                </p>

                {/* Whitelisted Emails Pills */}
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-1 bg-[#08080A] rounded-xl border border-subtle">
                  {guardrailState.eligible_tester_emails.map((email) => (
                    <span
                      key={email}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-500/10 border border-teal-500/20 text-teal-300 text-[11px] font-mono"
                    >
                      <Mail className="w-3 h-3 text-teal-400" />
                      <span>{email}</span>
                      <button
                        onClick={() => handleRemoveTesterEmail(email)}
                        className="text-slate-400 hover:text-rose-400 ml-1 cursor-pointer"
                        title="Remove email from tester whitelist"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>

                {/* Add Tester Form */}
                <form onSubmit={handleAddTesterEmail} className="flex gap-2">
                  <input
                    type="email"
                    value={newTesterEmail}
                    onChange={(e) => setNewTesterEmail(e.target.value)}
                    placeholder="Add tester email (e.g. user@domain.com)..."
                    className="flex-1 bg-[#121216] border border-subtle rounded-xl px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-500/50 font-mono"
                  />
                  <button
                    type="submit"
                    className="bg-amber-500 hover:bg-amber-400 text-black px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-colors cursor-pointer shrink-0"
                  >
                    + Add Tester
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>

        {/* Footer with Deploy Action & Stage Navigation */}
        <div className="p-4 sm:p-5 border-t border-subtle bg-[#0D0D10] flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-slate-400">Current Guardrail Mode:</span>
            <span
              className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                guardrailState.is_public_deploy_locked
                  ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                  : "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
              }`}
            >
              {guardrailState.is_public_deploy_locked ? "🔒 Locked (Tester Sandbox Only)" : "🌐 Public Production Ready"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {selectedStageId !== "deployment" ? (
              <button
                onClick={() => {
                  const stageKeys: PipelineStageId[] = ["planning", "developing", "branding", "testing", "deployment"];
                  const currentIdx = stageKeys.indexOf(selectedStageId);
                  if (currentIdx < stageKeys.length - 1) {
                    setSelectedStageId(stageKeys[currentIdx + 1]);
                  }
                }}
                className="bg-teal-500 hover:bg-teal-400 text-black px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
              >
                <span>Proceed to Next Stage</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={() => {
                  if (guardrailState.is_public_deploy_locked) {
                    // Force complete all testing requirements if user chooses to unlock now
                    handleSignOffStage("testing");
                    handleSignOffStage("deployment");
                  }
                  setShowDeploymentWalkthrough(true);
                }}
                className={`px-5 py-2.5 rounded-xl text-xs font-mono font-bold flex items-center gap-2 transition-all cursor-pointer ${
                  guardrailState.is_public_deploy_locked
                    ? "bg-amber-500 hover:bg-amber-400 text-black shadow-[0_0_20px_rgba(245,158,11,0.3)]"
                    : "bg-emerald-500 hover:bg-emerald-400 text-black shadow-[0_0_20px_rgba(16,185,129,0.4)]"
                }`}
              >
                <Rocket className="w-4 h-4 fill-black" />
                <span>
                  {guardrailState.is_public_deploy_locked
                    ? "Complete Checklist & Unlock Public Deploy"
                    : "🚀 Launch Public Production App"}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
