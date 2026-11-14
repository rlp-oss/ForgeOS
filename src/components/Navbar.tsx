import React, { useEffect, useMemo, useRef, useState } from "react";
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
  LogIn,
  LogOut,
  Cpu,
  Search,
  X,
  FolderGit2,
  ArrowUpRight,
} from "lucide-react";
import {
  NavigationTab,
  AuthUser,
  Tester,
  FeedbackItem,
  GlobalSearchProjectItem,
} from "../types";

interface NavbarProps {
  activeTab: NavigationTab;
  onTabChange?: (tab: NavigationTab) => void;
  setActiveTab?: (tab: NavigationTab) => void;
  testerCount: number;
  feedbackCount?: number;
  testers?: Tester[];
  feedbackItems?: FeedbackItem[];
  projects?: GlobalSearchProjectItem[];
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  onSelectProject?: (project: GlobalSearchProjectItem) => void;
  currentUser?: AuthUser | null;
  onOpenSignIn?: () => void;
  onSignOut?: () => void;
  onOpenOnboarding?: () => void;
  openOnboardingModal?: () => void;
  openCodeEnhancerModal?: () => void;
  openDatabaseModal?: () => void;
  openMultiEngineModal?: () => void;
}

type SearchResultEntry =
  | { kind: "project"; item: GlobalSearchProjectItem }
  | { kind: "tester"; item: Tester }
  | { kind: "feedback"; item: FeedbackItem };

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  setActiveTab,
  testerCount,
  feedbackCount = 0,
  testers = [],
  feedbackItems = [],
  projects = [],
  searchQuery = "",
  onSearchChange,
  onSelectProject,
  currentUser,
  onOpenSignIn,
  onSignOut,
  onOpenOnboarding,
  openOnboardingModal,
  openCodeEnhancerModal,
  openDatabaseModal,
  openMultiEngineModal,
}) => {
  const [localQuery, setLocalQuery] = useState(searchQuery);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLocalQuery(searchQuery);
  }, [searchQuery]);

  const effectiveQuery = onSearchChange ? searchQuery : localQuery;
  const trimmedQuery = effectiveQuery.trim().toLowerCase();

  const updateQuery = (value: string) => {
    setLocalQuery(value);
    onSearchChange?.(value);
    setActiveIndex(0);
    if (value.trim().length > 0) {
      setIsSearchOpen(true);
    }
  };

  const handleTab = (tab: NavigationTab) => {
    if (onTabChange) onTabChange(tab);
    if (setActiveTab) setActiveTab(tab);
  };

  const handleOpenOnboarding = () => {
    if (onOpenOnboarding) onOpenOnboarding();
    if (openOnboardingModal) openOnboardingModal();
  };

  // Filtered matches across Projects, Testers, and Feedback
  const matchedProjects = useMemo(() => {
    if (!trimmedQuery) return projects.slice(0, 3);
    return projects
      .filter((p) => {
        const haystack = [
          p.name,
          p.description,
          p.prompt,
          p.targetPlatform || "",
          p.stage || "",
          p.status || "",
          (p.ossPackages || []).join(" "),
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(trimmedQuery);
      })
      .slice(0, 5);
  }, [projects, trimmedQuery]);

  const matchedTesters = useMemo(() => {
    if (!trimmedQuery) return testers.slice(0, 3);
    return testers
      .filter((t) => {
        const haystack = [
          t.name,
          t.email,
          t.omega_contributor_id,
          t.contributor_role || "",
          t.current_subscription_status,
          t.notes || "",
          (t.app_access_list || []).join(" "),
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(trimmedQuery);
      })
      .slice(0, 5);
  }, [testers, trimmedQuery]);

  const matchedFeedback = useMemo(() => {
    if (!trimmedQuery) return feedbackItems.slice(0, 3);
    return feedbackItems
      .filter((f) => {
        const haystack = [
          f.app_name,
          f.tester_name,
          f.tester_email,
          f.category,
          f.status,
          f.message,
          f.admin_reply || "",
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(trimmedQuery);
      })
      .slice(0, 5);
  }, [feedbackItems, trimmedQuery]);

  const flattenedResults = useMemo<SearchResultEntry[]>(() => {
    return [
      ...matchedProjects.map((item) => ({ kind: "project" as const, item })),
      ...matchedTesters.map((item) => ({ kind: "tester" as const, item })),
      ...matchedFeedback.map((item) => ({ kind: "feedback" as const, item })),
    ];
  }, [matchedProjects, matchedTesters, matchedFeedback]);

  const totalMatches = matchedProjects.length + matchedTesters.length + matchedFeedback.length;

  const handleActivateEntry = (entry: SearchResultEntry) => {
    if (entry.kind === "project") {
      onSelectProject?.(entry.item);
      handleTab("builder");
    } else if (entry.kind === "tester") {
      updateQuery(trimmedQuery ? effectiveQuery : entry.item.name);
      handleTab("testers");
    } else if (entry.kind === "feedback") {
      updateQuery(trimmedQuery ? effectiveQuery : entry.item.app_name);
      handleTab("feedback");
    }
    setIsSearchOpen(false);
  };

  // Global Cmd/Ctrl+K or '/' shortcut and outside-click dismissal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsSearchOpen(true);
      } else if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsSearchOpen(true);
      }
    };

    const onClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setIsSearchOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setIsSearchOpen(false);
      searchInputRef.current?.blur();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIsSearchOpen(true);
      setActiveIndex((prev) =>
        flattenedResults.length > 0 ? (prev + 1) % flattenedResults.length : 0
      );
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setIsSearchOpen(true);
      setActiveIndex((prev) =>
        flattenedResults.length > 0
          ? (prev - 1 + flattenedResults.length) % flattenedResults.length
          : 0
      );
      return;
    }
    if (e.key === "Enter" && isSearchOpen && flattenedResults[activeIndex]) {
      e.preventDefault();
      handleActivateEntry(flattenedResults[activeIndex]);
    }
  };

  return (
    <header className="h-16 border-b border-subtle bg-[#0F0F11] sticky top-0 z-40 px-4 sm:px-6 lg:px-6 flex items-center justify-between gap-3">
      {/* Brand & Logo */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="w-7 h-7 bg-teal-500 rounded-sm rotate-45 flex items-center justify-center shadow-[0_0_12px_rgba(45,212,191,0.3)] shrink-0">
          <div className="w-3.5 h-3.5 bg-[#0A0A0B] rounded-xs -rotate-45 flex items-center justify-center">
            <Layers className="w-2.5 h-2.5 text-teal-400" />
          </div>
        </div>
        <div className="whitespace-nowrap">
          <div className="flex items-center gap-2">
            <span className="font-serif italic text-xl tracking-wide text-white">ForgeOS</span>
            <span className="hidden 2xl:inline text-[9px] uppercase font-mono tracking-widest px-1.5 py-0.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
              v3.0.0-cleanroom
            </span>
          </div>
          <p className="hidden 2xl:block text-[10px] text-slate-500 font-mono tracking-tight">
            FT-ETHIC-FORGEOS-APPBUILDER-2026 • H.U.M.A.N. FLEET
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="hidden lg:flex items-center gap-1 bg-[#080809] p-1 rounded-lg border border-subtle overflow-x-auto min-w-0">
        <button
          id="tab-builder-btn"
          onClick={() => handleTab("builder")}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs tracking-wide transition-all cursor-pointer font-medium whitespace-nowrap shrink-0 ${
            activeTab === "builder"
              ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
          }`}
        >
          <Code2 className="w-3.5 h-3.5 shrink-0" />
          <span>App Builder</span>
        </button>

        <button
          id="tab-forge-ops-btn"
          onClick={() => handleTab("forge-ops")}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs tracking-wide transition-all cursor-pointer font-medium whitespace-nowrap shrink-0 ${
            activeTab === "forge-ops"
              ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
          }`}
        >
          <Cpu className="w-3.5 h-3.5 shrink-0" />
          <span>ForgeOS</span>
        </button>

        <button
          id="tab-testers-btn"
          onClick={() => handleTab("testers")}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs tracking-wide transition-all cursor-pointer font-medium whitespace-nowrap shrink-0 ${
            activeTab === "testers"
              ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
          }`}
        >
          <Users className="w-3.5 h-3.5 shrink-0" />
          <span>Testers</span>
          <span className="text-[10px] font-mono tabular-nums text-slate-400">
            {testerCount}
          </span>
        </button>

        <button
          id="tab-broadcast-btn"
          onClick={() => handleTab("broadcast")}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs tracking-wide transition-all cursor-pointer font-medium whitespace-nowrap shrink-0 ${
            activeTab === "broadcast"
              ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
          }`}
        >
          <Radio className="w-3.5 h-3.5 shrink-0" />
          <span>Broadcast</span>
        </button>

        <button
          id="tab-feedback-btn"
          onClick={() => handleTab("feedback")}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs tracking-wide transition-all cursor-pointer font-medium whitespace-nowrap shrink-0 ${
            activeTab === "feedback"
              ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
          }`}
        >
          <MessageSquareText className="w-3.5 h-3.5 shrink-0" />
          <span>Feedback</span>
          {feedbackCount > 0 && (
            <span className="text-[10px] font-mono tabular-nums text-teal-400">
              {feedbackCount}
            </span>
          )}
        </button>

        <button
          id="tab-sovereign-rail-btn"
          onClick={() => handleTab("sovereign-rail")}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs tracking-wide transition-all cursor-pointer font-medium whitespace-nowrap shrink-0 ${
            activeTab === "sovereign-rail"
              ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
          }`}
        >
          <CreditCard className="w-3.5 h-3.5 shrink-0" />
          <span>Rail</span>
        </button>

        <button
          id="tab-compliance-btn"
          onClick={() => handleTab("compliance")}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs tracking-wide transition-all cursor-pointer font-medium whitespace-nowrap shrink-0 ${
            activeTab === "compliance"
              ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>OSPO</span>
        </button>

        <button
          id="tab-royalties-btn"
          onClick={() => handleTab("royalties")}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs tracking-wide transition-all cursor-pointer font-medium whitespace-nowrap shrink-0 ${
            activeTab === "royalties"
              ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
          }`}
        >
          <Coins className="w-3.5 h-3.5 shrink-0" />
          <span>Royalties</span>
        </button>
      </nav>

      {/* Global Search + Right Actions */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Global Search Bar */}
        <div ref={searchContainerRef} className="relative">
          <div className="relative flex items-center">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              id="global-navbar-search"
              type="text"
              role="combobox"
              aria-expanded={isSearchOpen}
              aria-controls="global-search-results"
              aria-label="Search testers, feedback items, and projects"
              value={effectiveQuery}
              onFocus={() => setIsSearchOpen(true)}
              onChange={(e) => updateQuery(e.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder="Search testers, feedback, projects..."
              className="w-44 sm:w-56 xl:w-64 bg-[#080809] border border-subtle focus:border-teal-500/60 focus:ring-1 focus:ring-teal-500/40 text-xs text-slate-100 placeholder:text-slate-500 rounded-lg pl-8 pr-12 py-1.5 outline-none transition-all"
            />
            {effectiveQuery ? (
              <button
                type="button"
                id="btn-clear-global-search"
                onClick={() => {
                  updateQuery("");
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear global search"
                className="absolute right-2 p-0.5 text-slate-400 hover:text-white rounded cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-block absolute right-2 text-[10px] font-mono text-slate-500 pointer-events-none select-none">
                ⌘K
              </kbd>
            )}
          </div>

          {/* Categorized Instant Search Dropdown */}
          {isSearchOpen && (
            <div
              id="global-search-results"
              role="listbox"
              className="absolute right-0 mt-2 w-[340px] sm:w-[440px] max-w-[92vw] bg-[#0F0F12] border border-slate-800 rounded-xl shadow-2xl overflow-hidden z-50"
            >
              <div className="px-3.5 py-2 border-b border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  {trimmedQuery
                    ? `Matches for "${effectiveQuery.trim()}"`
                    : "Quick Jump · Projects, Testers & Feedback"}
                </span>
                <span className="font-mono tabular-nums text-slate-500">
                  {totalMatches} shown
                </span>
              </div>

              <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-800/60">
                {totalMatches === 0 ? (
                  <div className="px-4 py-8 text-center space-y-2">
                    <p className="text-xs text-slate-300 font-medium">
                      No matching testers, feedback, or projects
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Try another name, email, app title, or keyword from feedback content.
                    </p>
                    <button
                      type="button"
                      onClick={() => updateQuery("")}
                      className="mt-1 px-3 py-1.5 text-xs font-medium text-teal-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg cursor-pointer"
                    >
                      Clear Search
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Projects Section */}
                    {matchedProjects.length > 0 && (
                      <div className="py-1.5">
                        <div className="px-3.5 py-1 flex items-center justify-between text-[11px] font-medium text-slate-400">
                          <span className="flex items-center gap-1.5">
                            <FolderGit2 className="w-3.5 h-3.5 text-teal-400" />
                            <span>Projects</span>
                          </span>
                          <span className="font-mono tabular-nums text-slate-500">
                            {matchedProjects.length}
                          </span>
                        </div>
                        {matchedProjects.map((project, idx) => {
                          const flatIdx = idx;
                          const isHighlighted = activeIndex === flatIdx;
                          return (
                            <button
                              key={`${project.source}-${project.id}`}
                              type="button"
                              onMouseEnter={() => setActiveIndex(flatIdx)}
                              onClick={() => handleActivateEntry({ kind: "project", item: project })}
                              className={`w-full text-left px-3.5 py-2 flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                                isHighlighted ? "bg-teal-500/10" : "hover:bg-white/5"
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-medium text-slate-100 truncate">
                                  {project.name}
                                </div>
                                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                  {project.description || project.prompt}
                                </div>
                                <div className="text-[10px] text-slate-500 font-mono mt-0.5 flex items-center gap-1.5">
                                  <span>{project.source}</span>
                                  {project.stage && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span>{project.stage}</span>
                                    </>
                                  )}
                                  {project.targetPlatform && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="truncate">{project.targetPlatform}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                              <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Testers Section */}
                    {matchedTesters.length > 0 && (
                      <div className="py-1.5">
                        <div className="px-3.5 py-1 flex items-center justify-between text-[11px] font-medium text-slate-400">
                          <span className="flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-teal-400" />
                            <span>Testers</span>
                          </span>
                          <span className="font-mono tabular-nums text-slate-500">
                            {matchedTesters.length}
                          </span>
                        </div>
                        {matchedTesters.map((tester, idx) => {
                          const flatIdx = matchedProjects.length + idx;
                          const isHighlighted = activeIndex === flatIdx;
                          return (
                            <button
                              key={tester.id}
                              type="button"
                              onMouseEnter={() => setActiveIndex(flatIdx)}
                              onClick={() => handleActivateEntry({ kind: "tester", item: tester })}
                              className={`w-full text-left px-3.5 py-2 flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                                isHighlighted ? "bg-teal-500/10" : "hover:bg-white/5"
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-medium text-slate-100 truncate">
                                  {tester.name}
                                </div>
                                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                  {tester.email}
                                  {tester.notes ? ` · ${tester.notes}` : ""}
                                </div>
                                <div className="text-[10px] text-slate-500 font-mono mt-0.5 flex items-center gap-1.5">
                                  <span>{tester.current_subscription_status}</span>
                                  {tester.app_access_list.length > 0 && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="truncate">
                                        {tester.app_access_list.join(", ")}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                              <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Feedback Section */}
                    {matchedFeedback.length > 0 && (
                      <div className="py-1.5">
                        <div className="px-3.5 py-1 flex items-center justify-between text-[11px] font-medium text-slate-400">
                          <span className="flex items-center gap-1.5">
                            <MessageSquareText className="w-3.5 h-3.5 text-teal-400" />
                            <span>Feedback</span>
                          </span>
                          <span className="font-mono tabular-nums text-slate-500">
                            {matchedFeedback.length}
                          </span>
                        </div>
                        {matchedFeedback.map((fb, idx) => {
                          const flatIdx = matchedProjects.length + matchedTesters.length + idx;
                          const isHighlighted = activeIndex === flatIdx;
                          return (
                            <button
                              key={fb.id}
                              type="button"
                              onMouseEnter={() => setActiveIndex(flatIdx)}
                              onClick={() => handleActivateEntry({ kind: "feedback", item: fb })}
                              className={`w-full text-left px-3.5 py-2 flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                                isHighlighted ? "bg-teal-500/10" : "hover:bg-white/5"
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-medium text-slate-100 truncate">
                                  {fb.app_name} · {fb.tester_name}
                                </div>
                                <div className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                                  {fb.message}
                                </div>
                                <div className="text-[10px] text-slate-500 font-mono mt-0.5 flex items-center gap-1.5">
                                  <span>{fb.category}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>{fb.status}</span>
                                </div>
                              </div>
                              <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Footer Quick Tab Filters */}
              <div className="px-3.5 py-2 border-t border-slate-800/80 bg-[#0A0A0D] flex items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      handleTab("testers");
                      setIsSearchOpen(false);
                    }}
                    className="text-slate-300 hover:text-teal-300 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Filter Testers
                  </button>
                  <span className="text-slate-700" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      handleTab("feedback");
                      setIsSearchOpen(false);
                    }}
                    className="text-slate-300 hover:text-teal-300 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Filter Feedback
                  </button>
                  <span className="text-slate-700" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      handleTab("builder");
                      setIsSearchOpen(false);
                    }}
                    className="text-slate-300 hover:text-teal-300 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Filter Projects
                  </button>
                </div>
                <span className="text-slate-500 font-mono hidden sm:inline whitespace-nowrap">
                  Enter to open
                </span>
              </div>
            </div>
          )}
        </div>

        {openMultiEngineModal && (
          <button
            id="btn-open-multi-ai-studio"
            onClick={openMultiEngineModal}
            className="hidden xl:flex items-center gap-1.5 border border-teal-500/30 bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 text-xs font-mono font-medium px-2.5 py-1.5 rounded transition-all cursor-pointer whitespace-nowrap shrink-0"
            title="Dual-Model Local Inference Studio (DeepSeek-R1 + Llama-3.2 @ 127.0.0.1:11434)"
          >
            <Users className="w-3.5 h-3.5 text-teal-400 shrink-0" />
            <span>Local AI</span>
          </button>
        )}

        {openDatabaseModal && (
          <button
            id="btn-open-database-console"
            onClick={openDatabaseModal}
            className="flex items-center gap-1.5 border border-teal-500/30 bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 text-xs font-mono font-medium px-2.5 py-1.5 rounded transition-all cursor-pointer whitespace-nowrap shrink-0"
            title="Firebase Firestore & Google Drive Cloud Hub"
          >
            <Database className="w-3.5 h-3.5 text-teal-400 shrink-0" />
            <span className="hidden 2xl:inline">DB & Drive</span>
          </button>
        )}

        {openCodeEnhancerModal && (
          <button
            id="btn-open-code-enhancer"
            onClick={openCodeEnhancerModal}
            className="hidden 2xl:flex items-center gap-1.5 border border-subtle bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-medium px-2.5 py-1.5 rounded transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-teal-400 shrink-0" />
            <span>AST Optimizer</span>
          </button>
        )}

        <button
          id="btn-onboard-tester-top"
          onClick={handleOpenOnboarding}
          className="flex items-center gap-1.5 bg-teal-500 hover:bg-teal-400 text-black text-xs font-bold px-3 py-1.5 rounded shadow-[0_0_15px_rgba(45,212,191,0.25)] transition-all cursor-pointer tracking-wide whitespace-nowrap shrink-0"
        >
          <UserPlus className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Onboard</span>
        </button>

        {currentUser?.is_logged_in ? (
          <div className="flex items-center gap-2 pl-2 border-l border-subtle shrink-0">
            <div className="text-right hidden 2xl:block">
              <div className="text-xs font-bold text-white leading-tight whitespace-nowrap">
                {currentUser.name}
              </div>
              <div className="text-[9px] text-teal-400 font-mono whitespace-nowrap">
                {currentUser.role === "maintainer" ? "OSS MAINTAINER" : "APP CREATOR"}
              </div>
            </div>
            <button
              onClick={onSignOut}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
              title="Sign Out / Switch Account"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={onOpenSignIn}
            className="flex items-center gap-1.5 border border-teal-500/30 bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 text-xs font-mono font-medium px-2.5 py-1.5 rounded transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogIn className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
};
