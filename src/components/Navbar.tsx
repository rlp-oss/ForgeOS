import React from "react";
import {
  Code2,
  Users,
  Radio,
  MessageSquareText,
  CreditCard,
  UserPlus,
  Sparkles,
  Layers,
  ShieldCheck,
  Coins,
  Database,
  Cloud,
  LogIn,
  LogOut,
  User,
  Cpu,
} from "lucide-react";
import { NavigationTab, AuthUser } from "../types";

interface NavbarProps {
  activeTab: NavigationTab;
  onTabChange?: (tab: NavigationTab) => void;
  setActiveTab?: (tab: NavigationTab) => void;
  testerCount: number;
  feedbackCount?: number;
  currentUser?: AuthUser | null;
  onOpenSignIn?: () => void;
  onSignOut?: () => void;
  onOpenOnboarding?: () => void;
  openOnboardingModal?: () => void;
  openCodeEnhancerModal?: () => void;
  openDatabaseModal?: () => void;
  openMultiEngineModal?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  setActiveTab,
  testerCount,
  feedbackCount = 0,
  currentUser,
  onOpenSignIn,
  onSignOut,
  onOpenOnboarding,
  openOnboardingModal,
  openCodeEnhancerModal,
  openDatabaseModal,
  openMultiEngineModal,
}) => {

  const handleTab = (tab: NavigationTab) => {
    if (onTabChange) onTabChange(tab);
    if (setActiveTab) setActiveTab(tab);
  };

  const handleOpenOnboarding = () => {
    if (onOpenOnboarding) onOpenOnboarding();
    if (openOnboardingModal) openOnboardingModal();
  };

  return (
    <header className="h-16 border-b border-subtle bg-[#0F0F11] sticky top-0 z-40 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
      {/* Brand & Logo */}
      <div className="flex items-center gap-3.5">
        <div className="w-7 h-7 bg-teal-500 rounded-sm rotate-45 flex items-center justify-center shadow-[0_0_12px_rgba(45,212,191,0.3)]">
          <div className="w-3.5 h-3.5 bg-[#0A0A0B] rounded-xs -rotate-45 flex items-center justify-center">
            <Layers className="w-2.5 h-2.5 text-teal-400" />
          </div>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-serif italic text-xl tracking-wide text-white">ReForgeOS</span>
            <span className="text-[9px] uppercase font-mono tracking-widest px-1.5 py-0.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
              v3.0.0-cleanroom
            </span>
          </div>
          <p className="hidden sm:block text-[10px] text-slate-500 font-mono tracking-tight">
            FT-ETHIC-FORGEOS-2026 • H.U.M.A.N. FLEET
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="hidden lg:flex items-center gap-1 bg-[#080809] p-1 rounded-lg border border-subtle">
        <button
          id="tab-builder-btn"
          onClick={() => handleTab("builder")}
          className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs tracking-wide transition-all cursor-pointer font-medium ${
            activeTab === "builder"
              ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
          }`}
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>App & OSS Builder</span>
        </button>

        <button
          id="tab-forge-ops-btn"
          onClick={() => handleTab("forge-ops")}
          className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs tracking-wide transition-all cursor-pointer font-medium ${
            activeTab === "forge-ops"
              ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
          }`}
        >
          <Cpu className="w-3.5 h-3.5" />
          <span>ForgeOS Engine</span>
        </button>

        <button
          id="tab-testers-btn"
          onClick={() => handleTab("testers")}
          className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs tracking-wide transition-all cursor-pointer font-medium ${
            activeTab === "testers"
              ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Beta Testers</span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/10 text-slate-300">
            {testerCount}
          </span>
        </button>

        <button
          id="tab-broadcast-btn"
          onClick={() => handleTab("broadcast")}
          className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs tracking-wide transition-all cursor-pointer font-medium ${
            activeTab === "broadcast"
              ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
          }`}
        >
          <Radio className="w-3.5 h-3.5" />
          <span>Broadcast</span>
        </button>

        <button
          id="tab-feedback-btn"
          onClick={() => handleTab("feedback")}
          className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs tracking-wide transition-all cursor-pointer font-medium ${
            activeTab === "feedback"
              ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
          }`}
        >
          <MessageSquareText className="w-3.5 h-3.5" />
          <span>Feedback</span>
          {feedbackCount > 0 && (
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-teal-500/20 text-teal-400 border border-teal-500/30">
              {feedbackCount}
            </span>
          )}
        </button>

        <button
          id="tab-sovereign-rail-btn"
          onClick={() => handleTab("sovereign-rail")}
          className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs tracking-wide transition-all cursor-pointer font-medium ${
            activeTab === "sovereign-rail"
              ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Sovereign Rail</span>
        </button>

        <button
          id="tab-compliance-btn"
          onClick={() => handleTab("compliance")}
          className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs tracking-wide transition-all cursor-pointer font-medium ${
            activeTab === "compliance"
              ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>OSPO & Legal</span>
        </button>

        <button
          id="tab-royalties-btn"
          onClick={() => handleTab("royalties")}
          className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs tracking-wide transition-all cursor-pointer font-medium ${
            activeTab === "royalties"
              ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
          }`}
        >
          <Coins className="w-3.5 h-3.5" />
          <span>OSS Royalties</span>
        </button>
      </nav>

      {/* Right Telemetry & Actions */}
      <div className="flex items-center gap-3">
        {openMultiEngineModal && (
          <button
            id="btn-open-multi-ai-studio"
            onClick={openMultiEngineModal}
            className="flex items-center gap-1.5 border border-teal-500/30 bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 text-xs font-mono font-medium px-3 py-1.5 rounded transition-all cursor-pointer"
            title="Dual-Model Local Inference Studio (DeepSeek-R1 + Llama-3.2 @ 127.0.0.1:11434)"
          >
            <Users className="w-3.5 h-3.5 text-teal-400" />
            <span className="hidden sm:inline">Local AI Studio</span>
          </button>
        )}

        {openDatabaseModal && (
          <button
            id="btn-open-database-console"
            onClick={openDatabaseModal}
            className="flex items-center gap-1.5 border border-teal-500/30 bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 text-xs font-mono font-medium px-3 py-1.5 rounded transition-all cursor-pointer"
            title="Firebase Firestore & Google Drive Cloud Hub"
          >
            <Database className="w-3.5 h-3.5 text-teal-400" />
            <span className="hidden sm:inline">DB & Cloud Drive</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          </button>
        )}


        {openCodeEnhancerModal && (
          <button
            id="btn-open-code-enhancer"
            onClick={openCodeEnhancerModal}
            className="hidden xl:flex items-center gap-1.5 border border-subtle bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-medium px-3 py-1.5 rounded transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-teal-400" />
            <span>AST Optimizer</span>
          </button>
        )}

        <button
          id="btn-onboard-tester-top"
          onClick={handleOpenOnboarding}
          className="flex items-center gap-1.5 bg-teal-500 hover:bg-teal-400 text-black text-xs font-bold px-3.5 py-1.5 rounded shadow-[0_0_15px_rgba(45,212,191,0.25)] transition-all cursor-pointer tracking-wide"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Onboard Tester</span>
        </button>

        {currentUser?.is_logged_in ? (
          <div className="flex items-center gap-2 pl-2 border-l border-subtle">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold text-white leading-tight">
                {currentUser.name}
              </div>
              <div className="text-[9px] text-teal-400 font-mono">
                {currentUser.role === "maintainer" ? "OSS MAINTAINER" : "APP CREATOR"}
              </div>
            </div>
            <button
              onClick={onSignOut}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
              title="Sign Out / Switch Account"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={onOpenSignIn}
            className="flex items-center gap-1.5 border border-teal-500/30 bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 text-xs font-mono font-medium px-3 py-1.5 rounded transition-all cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign In</span>
          </button>
        )}

        <div className="hidden 2xl:flex items-center gap-2 pl-2 border-l border-subtle">
          <div className="text-right">
            <div className="text-[9px] text-slate-500 uppercase font-mono font-bold tracking-wider">
              Sandbox Status
            </div>
            <div className="text-[10px] text-teal-400 font-mono flex items-center justify-end gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse"></span>
              <span>SYNTHESIS_ONLINE</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};


