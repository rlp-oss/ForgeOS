import React, { useState, useEffect } from "react";
import { NavigationTab, Tester, FeedbackItem, BroadcastMessage, AuthUser } from "./types";
import {
  INITIAL_TESTERS,
  INITIAL_FEEDBACK,
  INITIAL_BROADCASTS,
} from "./data/initialData";
import { getTesters, getFeedback, getBroadcasts } from "./services/api";
import { Navbar } from "./components/Navbar";
import { AppBuilderView } from "./components/AppBuilder/AppBuilderView";
import { CodeEnhancerModal } from "./components/AppBuilder/CodeEnhancerModal";
import { TesterDashboard } from "./components/Testers/TesterDashboard";
import { OnboardingModal } from "./components/Testers/OnboardingModal";
import { BroadcastCenter } from "./components/Broadcast/BroadcastCenter";
import { FeedbackPortal } from "./components/Feedback/FeedbackPortal";
import { StripeSandboxConsole } from "./components/Stripe/StripeSandboxConsole";
import { ComplianceCenter } from "./components/Compliance/ComplianceCenter";
import { RoyaltyDashboard } from "./components/Royalties/RoyaltyDashboard";
import { DatabaseDriveModal } from "./components/Database/DatabaseDriveModal";
import { MultiEngineModal } from "./components/AppBuilder/MultiEngineModal";
import { HeroSignInView } from "./components/Auth/HeroSignInView";

export function App() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem("forgeos_auth_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [showSignInView, setShowSignInView] = useState<boolean>(() => {
    // If not logged in and no guest bypass, show Hero Sign In view
    return !localStorage.getItem("forgeos_auth_user") && !sessionStorage.getItem("forgeos_guest_mode");
  });

  const [activeTab, setActiveTab] = useState<NavigationTab>("builder");
  const [testers, setTesters] = useState<Tester[]>(INITIAL_TESTERS);
  const [feedback, setFeedback] = useState<FeedbackItem[]>(INITIAL_FEEDBACK);
  const [broadcasts, setBroadcasts] = useState<BroadcastMessage[]>(INITIAL_BROADCASTS);
  const [isOnboardingModalOpen, setIsOnboardingModalOpen] = useState(false);
  const [isCodeEnhancerOpen, setIsCodeEnhancerOpen] = useState(false);
  const [isDatabaseModalOpen, setIsDatabaseModalOpen] = useState(false);
  const [isMultiEngineModalOpen, setIsMultiEngineModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleSignIn = (user: AuthUser) => {
    setCurrentUser(user);
    localStorage.setItem("forgeos_auth_user", JSON.stringify(user));
    setShowSignInView(false);
    showToast(`Welcome back, ${user.name}! Creator Console & Royalty Stream Online.`);
  };

  const handleSignOut = () => {
    setCurrentUser(null);
    localStorage.removeItem("forgeos_auth_user");
    sessionStorage.removeItem("forgeos_guest_mode");
    setShowSignInView(true);
  };

  const handleEnterAsGuest = () => {
    sessionStorage.setItem("forgeos_guest_mode", "true");
    setShowSignInView(false);
    showToast("Entered workspace as Guest. Sign in anytime to claim package royalties.");
  };


  // Fetch initial data from server API on mount
  useEffect(() => {
    async function loadData() {
      try {
        const [fetchedTesters, fetchedFeedback, fetchedBroadcasts] = await Promise.allSettled([
          getTesters(),
          getFeedback(),
          getBroadcasts(),
        ]);

        if (fetchedTesters.status === "fulfilled" && fetchedTesters.value.length > 0) {
          setTesters(fetchedTesters.value);
        }
        if (fetchedFeedback.status === "fulfilled" && fetchedFeedback.value.length > 0) {
          setFeedback(fetchedFeedback.value);
        }
        if (fetchedBroadcasts.status === "fulfilled" && fetchedBroadcasts.value.length > 0) {
          setBroadcasts(fetchedBroadcasts.value);
        }
      } catch (err) {
        console.warn("Using fallback initial seed data", err);
      }
    }
    loadData();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Tester Handlers
  const handleTesterAdded = (newTester: Tester) => {
    setTesters((prev) => [newTester, ...prev]);
    showToast(`Tester ${newTester.name} successfully onboarded with Welcome Email sent.`);
  };

  const handleTesterUpdated = (updatedTester: Tester) => {
    setTesters((prev) =>
      prev.map((t) => (t.id === updatedTester.id ? updatedTester : t))
    );
    showToast(`Updated profile & sandbox status for ${updatedTester.name}.`);
  };

  const handleTesterDeleted = (id: string) => {
    setTesters((prev) => prev.filter((t) => t.id !== id));
    showToast("Tester removed from active beta cohort.");
  };

  // Feedback Handlers
  const handleFeedbackUpdated = (updated: FeedbackItem) => {
    setFeedback((prev) =>
      prev.map((f) => (f.id === updated.id ? updated : f))
    );
    showToast(`Feedback from ${updated.tester_name} updated to ${updated.status}.`);
  };

  const handleNewFeedbackAdded = (newFb: FeedbackItem) => {
    setFeedback((prev) => [newFb, ...prev]);
    showToast(`New feedback registered for ${newFb.app_name}.`);
  };

  // Broadcast Handler
  const handleBroadcastSent = (newBc: BroadcastMessage) => {
    setBroadcasts((prev) => [newBc, ...prev]);
    showToast(`Broadcast '${newBc.subject}' dispatched to ${newBc.recipients_count} testers.`);
  };

  const handleRefreshTesters = async () => {
    try {
      const fetched = await getTesters();
      if (fetched) setTesters(fetched);
    } catch (err) {
      console.error(err);
    }
  };

  if (showSignInView) {
    return (
      <HeroSignInView
        onSignIn={handleSignIn}
        onEnterAsGuest={handleEnterAsGuest}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col selection:bg-teal-500 selection:text-black">
      {/* Global Navigation */}
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        testerCount={testers.length}
        feedbackCount={feedback.filter((f) => f.status !== "Resolved").length}
        currentUser={currentUser}
        onOpenSignIn={() => setShowSignInView(true)}
        onSignOut={handleSignOut}
        onOpenOnboarding={() => setIsOnboardingModalOpen(true)}
        openDatabaseModal={() => setIsDatabaseModalOpen(true)}
        openMultiEngineModal={() => setIsMultiEngineModalOpen(true)}
      />


      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {activeTab === "builder" && (
          <AppBuilderView
            onOpenCodeEnhancer={() => setIsCodeEnhancerOpen(true)}
            onOpenOnboardingModal={() => setIsOnboardingModalOpen(true)}
          />
        )}

        {activeTab === "testers" && (
          <TesterDashboard
            testers={testers}
            onOpenOnboarding={() => setIsOnboardingModalOpen(true)}
            onTesterUpdated={handleTesterUpdated}
            onTesterDeleted={handleTesterDeleted}
          />
        )}

        {activeTab === "broadcast" && (
          <BroadcastCenter
            testers={testers}
            broadcasts={broadcasts}
            onBroadcastSent={handleBroadcastSent}
          />
        )}

        {activeTab === "feedback" && (
          <FeedbackPortal
            feedback={feedback}
            testers={testers}
            onFeedbackUpdated={handleFeedbackUpdated}
            onNewFeedbackAdded={handleNewFeedbackAdded}
          />
        )}

        {activeTab === "stripe" && (
          <StripeSandboxConsole
            testers={testers}
            onTesterUpdated={handleTesterUpdated}
          />
        )}

        {activeTab === "compliance" && (
          <ComplianceCenter
            testers={testers}
            onTesterUpdated={handleRefreshTesters}
          />
        )}

        {activeTab === "royalties" && (
          <RoyaltyDashboard />
        )}
      </main>

      {/* Sophisticated Dark Telemetry Footer */}
      <footer className="h-8 bg-teal-500 text-[#0A0A0B] flex items-center justify-between px-4 sm:px-8 text-[10px] font-mono font-bold uppercase tracking-widest border-t border-teal-400">
        <div className="flex items-center gap-3">
          <span>FORGE.OS RECURSIVE SYNTHESIZER V2.6.0</span>
          <span className="hidden md:inline text-[#0A0A0B]/60">•</span>
          <span className="hidden md:inline text-[#0A0A0B]/80 font-medium">STRIPE SANDBOX: SIMULATOR ACTIVE</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden sm:inline">UPTIME: 1,442 HRS</span>
          <span>NETWORK: DECENTRALIZED</span>
        </div>
      </footer>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-12 right-6 z-50 bg-[#0D0D0F] border border-teal-500/40 text-slate-200 text-xs px-4 py-3 rounded-lg shadow-2xl glow-teal flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse"></span>
          <span className="font-mono text-[11px]">{toastMessage}</span>
        </div>
      )}

      {/* Onboarding Modal */}
      <OnboardingModal
        isOpen={isOnboardingModalOpen}
        onClose={() => setIsOnboardingModalOpen(false)}
        onTesterAdded={handleTesterAdded}
      />

      {/* Code Enhancer AST Modal */}
      <CodeEnhancerModal
        isOpen={isCodeEnhancerOpen}
        onClose={() => setIsCodeEnhancerOpen(false)}
      />

      {/* Cloud Database & Google Drive Console Modal */}
      <DatabaseDriveModal
        isOpen={isDatabaseModalOpen}
        onClose={() => setIsDatabaseModalOpen(false)}
      />

      {/* Global Multi-AI Co-Production Studio Modal */}
      <MultiEngineModal
        isOpen={isMultiEngineModalOpen}
        onClose={() => setIsMultiEngineModalOpen(false)}
        onAppCoProduced={(app) => {
          localStorage.setItem("forgeos_builder_app", JSON.stringify(app));
          localStorage.setItem("forgeos_builder_stage", "built");
          localStorage.setItem("forgeos_builder_prompt", app.description || app.name);
          setActiveTab("builder");
          window.location.reload();
        }}
      />
    </div>
  );
}


export default App;
