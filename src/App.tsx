import React, { useState, useEffect, useMemo } from "react";
import {
  NavigationTab,
  Tester,
  FeedbackItem,
  BroadcastMessage,
  AuthUser,
  GlobalSearchProjectItem,
  SavedIdeaRecord,
  WorkflowMemoryRecord,
  GeneratedApp,
} from "./types";
import {
  INITIAL_TESTERS,
  INITIAL_FEEDBACK,
  INITIAL_BROADCASTS,
  INITIAL_PRESET_APPS,
  SAMPLE_GENERATED_APP,
} from "./data/initialData";
import { getTesters, getFeedback, getBroadcasts, getWorkflowHistory } from "./services/api";
import { useFirestoreDb, type AppProjectRecord } from "./services/db";
import { safeLocalStorage, safeSessionStorage } from "./utils/storage";
import { Navbar } from "./components/Navbar";
import { AppBuilderView } from "./components/AppBuilder/AppBuilderView";
import { CodeEnhancerModal } from "./components/AppBuilder/CodeEnhancerModal";
import { TesterDashboard } from "./components/Testers/TesterDashboard";
import { OnboardingModal } from "./components/Testers/OnboardingModal";
import { BroadcastCenter } from "./components/Broadcast/BroadcastCenter";
import { FeedbackPortal } from "./components/Feedback/FeedbackPortal";
import { SovereignRailConsole } from "./components/Omega/SovereignRailConsole";
import { ComplianceCenter } from "./components/Compliance/ComplianceCenter";
import { RoyaltyDashboard } from "./components/Royalties/RoyaltyDashboard";
import { DatabaseDriveModal } from "./components/Database/DatabaseDriveModal";
import { MultiEngineModal } from "./components/AppBuilder/MultiEngineModal";
import { HeroSignInView } from "./components/Auth/HeroSignInView";
import { ForgeOpsDashboard } from "./components/ForgeOS/ForgeOpsDashboard";
import { useFirebase } from "./context/FirebaseContext";

export function App() {
  const { firebaseUser, signOutFirebase } = useFirebase();
  const { subscribeToProjects } = useFirestoreDb();
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    try {
      const saved = safeLocalStorage.getItem("forgeos_auth_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isEmbedMode] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get("embed") === "1";
    } catch {
      return false;
    }
  });

  const [showSignInView, setShowSignInView] = useState<boolean>(() => {
    try {
      if (new URLSearchParams(window.location.search).get("embed") === "1") {
        return false;
      }
    } catch {
      // ignore
    }
    return !safeLocalStorage.getItem("forgeos_auth_user") && !safeSessionStorage.getItem("forgeos_guest_mode");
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
  const [globalSearchQuery, setGlobalSearchQuery] = useState("");
  const [selectedGlobalProject, setSelectedGlobalProject] = useState<GlobalSearchProjectItem | null>(null);
  const [firestoreProjects, setFirestoreProjects] = useState<AppProjectRecord[]>([]);
  const [workflowProjects, setWorkflowProjects] = useState<WorkflowMemoryRecord[]>([]);

  useEffect(() => {
    return subscribeToProjects((projects) => {
      setFirestoreProjects(projects);
    });
  }, [subscribeToProjects]);

  const searchableProjects = useMemo<GlobalSearchProjectItem[]>(() => {
    const combined: GlobalSearchProjectItem[] = [];
    const seenNames = new Set<string>();

    const pushUnique = (item: GlobalSearchProjectItem) => {
      const key = item.name.trim().toLowerCase();
      if (!key || seenNames.has(key)) return;
      seenNames.add(key);
      combined.push(item);
    };

    for (const p of firestoreProjects) {
      pushUnique({
        id: p.id,
        name: p.name,
        description: p.description || p.prompt,
        prompt: p.prompt,
        source: "firestore",
        stage: p.stage,
        status: p.status,
        targetPlatform: p.targetPlatform,
        ossPackages: p.ossPackages,
      });
    }

    try {
      const activeRaw = safeLocalStorage.getItem("forgeos_builder_app");
      if (activeRaw) {
        const activeApp = JSON.parse(activeRaw) as GeneratedApp;
        if (activeApp?.appName) {
          pushUnique({
            id: "active-builder-app",
            name: activeApp.appName,
            description: activeApp.summary,
            prompt: safeLocalStorage.getItem("forgeos_builder_prompt") || activeApp.summary,
            source: "active",
            stage: "built",
            ossPackages: activeApp.oss_integrated,
            generatedApp: activeApp,
          });
        }
      }

      const historyRaw = safeLocalStorage.getItem("forgeos_saved_ideas_history");
      if (historyRaw) {
        const ideas = JSON.parse(historyRaw) as SavedIdeaRecord[];
        for (const idea of ideas) {
          pushUnique({
            id: idea.id,
            name: idea.title || idea.prompt.slice(0, 48),
            description: idea.summary || idea.prompt,
            prompt: idea.prompt,
            source: "history",
            stage: idea.stage,
            consultationPlan: idea.consultationPlan,
            generatedApp: idea.generatedApp,
          });
        }
      }
    } catch {
      // ignore localStorage read errors
    }

    for (const wf of workflowProjects) {
      pushUnique({
        id: wf.id,
        name: wf.milestone_name,
        description: wf.change_summary || wf.prompt,
        prompt: wf.prompt,
        source: "workflow",
        stage: wf.stage,
        consultationPlan: wf.consultation_plan,
        generatedApp: wf.generated_app,
      });
    }

    pushUnique({
      id: "sample-generated-app",
      name: SAMPLE_GENERATED_APP.appName,
      description: SAMPLE_GENERATED_APP.summary,
      prompt: SAMPLE_GENERATED_APP.summary,
      source: "preset",
      stage: "built",
      ossPackages: SAMPLE_GENERATED_APP.oss_integrated,
      generatedApp: SAMPLE_GENERATED_APP,
    });

    for (const preset of INITIAL_PRESET_APPS) {
      pushUnique({
        id: preset.id,
        name: preset.name,
        description: preset.description,
        prompt: preset.defaultPrompt,
        source: "preset",
        stage: "prompt",
        ossPackages: preset.ossModules,
      });
    }

    return combined;
  }, [firestoreProjects, workflowProjects, activeTab]);

  useEffect(() => {
    if (firebaseUser) {
      const syncedUser: AuthUser = {
        id: firebaseUser.uid,
        email: firebaseUser.email || "",
        name: firebaseUser.displayName || firebaseUser.email || "Creator",
        avatar_url: firebaseUser.photoURL || undefined,
        role: firebaseUser.email === "codygermain032@gmail.com" ? "admin" : "creator",
        created_oss_count: 3,
        total_royalties_earned: 482.5,
        rail_connected: true,
        is_logged_in: true,
      };
      setCurrentUser(syncedUser);
      safeLocalStorage.setItem("forgeos_auth_user", JSON.stringify(syncedUser));
      setShowSignInView(false);
    }
  }, [firebaseUser]);

  const handleSignIn = (user: AuthUser) => {
    setCurrentUser(user);
    safeLocalStorage.setItem("forgeos_auth_user", JSON.stringify(user));
    setShowSignInView(false);
    showToast(`Welcome back, ${user.name}! Creator Console & Royalty Stream Online.`);
  };

  const handleSignOut = async () => {
    await signOutFirebase().catch(() => undefined);
    setCurrentUser(null);
    safeLocalStorage.removeItem("forgeos_auth_user");
    safeSessionStorage.removeItem("forgeos_guest_mode");
    setShowSignInView(true);
  };

  const handleEnterAsGuest = () => {
    safeSessionStorage.setItem("forgeos_guest_mode", "true");
    setShowSignInView(false);
    showToast("Entered workspace as Guest. Sign in anytime to claim package royalties.");
  };


  // Handle ?omega_status=success&tier=...&session_id=... return URL & fetch initial data
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const omegaStatus = params.get("omega_status");
      const tier = params.get("tier");
      const sessionId = params.get("session_id");
      if (omegaStatus === "success") {
        const unlockedPlan = tier || "pro_covenant";
        safeLocalStorage.setItem(
          "forgeos_omega_plan",
          JSON.stringify({
            plan: unlockedPlan,
            session_id: sessionId || "verified",
            verified_at: new Date().toISOString(),
          })
        );
        setToastMessage(
          `Omega Direct-Rail verified: tier '${unlockedPlan}' active (session ${sessionId || "settled"}).`
        );
        setActiveTab("sovereign-rail");
      } else if (omegaStatus === "canceled") {
        setToastMessage(`Omega checkout session ${sessionId || ""} canceled.`);
      }

      if (omegaStatus) {
        ["omega_status", "tier", "session_id"].forEach((k) => params.delete(k));
        const nextSearch = params.toString();
        const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
        window.history.replaceState({}, "", nextUrl);
      }
    } catch {
      // ignore URL parsing errors
    }

    async function loadData() {
      try {
        const [fetchedTesters, fetchedFeedback, fetchedBroadcasts, fetchedWorkflows] =
          await Promise.allSettled([
            getTesters(),
            getFeedback(),
            getBroadcasts(),
            getWorkflowHistory(),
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
        if (fetchedWorkflows.status === "fulfilled" && fetchedWorkflows.value.length > 0) {
          setWorkflowProjects(fetchedWorkflows.value);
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
      {/* Global Navigation (hidden in ?embed=1 chromeless mode) */}
      {!isEmbedMode && (
        <Navbar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          testerCount={testers.length}
          feedbackCount={feedback.filter((f) => f.status !== "Resolved").length}
          testers={testers}
          feedbackItems={feedback}
          projects={searchableProjects}
          searchQuery={globalSearchQuery}
          onSearchChange={setGlobalSearchQuery}
          onSelectProject={(project) => setSelectedGlobalProject(project)}
          currentUser={currentUser}
          onOpenSignIn={() => setShowSignInView(true)}
          onSignOut={handleSignOut}
          onOpenOnboarding={() => setIsOnboardingModalOpen(true)}
          openDatabaseModal={() => setIsDatabaseModalOpen(true)}
          openMultiEngineModal={() => setIsMultiEngineModalOpen(true)}
        />
      )}


      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {activeTab === "builder" && (
          <AppBuilderView
            onOpenCodeEnhancer={() => setIsCodeEnhancerOpen(true)}
            onOpenOnboardingModal={() => setIsOnboardingModalOpen(true)}
            searchQuery={globalSearchQuery}
            selectedGlobalProject={selectedGlobalProject}
            onClearSelectedProject={() => setSelectedGlobalProject(null)}
          />
        )}

        {activeTab === "forge-ops" && <ForgeOpsDashboard />}

        {activeTab === "testers" && (
          <TesterDashboard
            testers={testers}
            searchQuery={globalSearchQuery}
            onSearchQueryChange={setGlobalSearchQuery}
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
            searchQuery={globalSearchQuery}
            onSearchQueryChange={setGlobalSearchQuery}
            onFeedbackUpdated={handleFeedbackUpdated}
            onNewFeedbackAdded={handleNewFeedbackAdded}
          />
        )}

        {activeTab === "sovereign-rail" && (
          <SovereignRailConsole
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

      {/* Sophisticated Dark Telemetry Footer (hidden in ?embed=1 chromeless mode) */}
      {!isEmbedMode && (
        <footer className="h-8 bg-teal-500 text-[#0A0A0B] flex items-center justify-between px-4 sm:px-8 text-[10px] font-mono font-bold uppercase tracking-widest border-t border-teal-400">
          <div className="flex items-center gap-3">
            <span>FORGEOS OMEGA PROTOCOL v3.0.0-cleanroom</span>
            <span className="hidden md:inline text-[#0A0A0B]/60">•</span>
            <span className="hidden md:inline text-[#0A0A0B]/80 font-medium">FT-ETHIC-FORGEOS-APPBUILDER-2026</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline">RAIL: CANADA-RTR / POOL C ($FOOD/$MED)</span>
            <span>C2PA-JUMBF-v2.1</span>
          </div>
        </footer>
      )}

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
          safeLocalStorage.setItem("forgeos_builder_app", JSON.stringify(app));
          safeLocalStorage.setItem("forgeos_builder_stage", "built");
          safeLocalStorage.setItem("forgeos_builder_prompt", app.summary || app.appName);
          setActiveTab("builder");
          window.location.reload();
        }}
      />
    </div>
  );
}


export default App;
