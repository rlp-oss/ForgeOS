import React, { useState } from "react";
import { AuthUser } from "../../types";
import { useFirebase } from "../../context/FirebaseContext";
import {
  Sparkles,
  Coins,
  ShieldCheck,
  Zap,
  ArrowRight,
  Github,
  Heart,
  Scale,
  Play,
  Lock,
  Layers,
  Terminal,
  Code2,
  CheckCircle2,
  Users,
  Award,
  DollarSign,
  TrendingUp,
  Cpu,
  Globe,
  Star,
  Check,
  Eye,
  LogIn,
  ChevronRight,
  Flame,
} from "lucide-react";

interface HeroSignInViewProps {
  onSignIn: (user: AuthUser) => void;
  onEnterAsGuest: () => void;
}

export const HeroSignInView: React.FC<HeroSignInViewProps> = ({
  onSignIn,
  onEnterAsGuest,
}) => {
  const { signInWithGoogle } = useFirebase();
  const [emailInput, setEmailInput] = useState("codygermain032@gmail.com");
  const [nameInput, setNameInput] = useState("Cody Germain");
  const [githubInput, setGithubInput] = useState("codygermain");
  const [selectedRole, setSelectedRole] = useState<"creator" | "maintainer">("creator");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeCompareTab, setActiveCompareTab] = useState<"why_we_reign" | "maintainer_economy">("why_we_reign");

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setIsSubmitting(true);
    try {
      const fbUser = await signInWithGoogle();
      onSignIn({
        id: fbUser.uid,
        email: fbUser.email || emailInput,
        name: fbUser.displayName || nameInput,
        avatar_url: fbUser.photoURL || undefined,
        github_handle: githubInput || "codygermain",
        role: selectedRole,
        created_oss_count: 3,
        total_royalties_earned: 482.5,
        rail_connected: true,
        is_logged_in: true,
      });
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : "Google Sign-In failed or popup closed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      onSignIn({
        id: "user_" + Date.now(),
        email: emailInput || "codygermain032@gmail.com",
        name: nameInput || "Cody Germain",
        github_handle: githubInput || "codygermain",
        role: selectedRole,
        created_oss_count: 3,
        total_royalties_earned: 482.50,
        rail_connected: true,
        is_logged_in: true,
      });
      setIsSubmitting(false);
    }, 400);
  };

  const COMPARISON_MATRIX = [
    {
      feature: "Open Source Creator Compensation",
      reforgeos: "Automated 50% People's Covenant payouts via Sovereign Direct-Rail (canada-rtr)",
      others: "Extracts OSS without attribution or creator compensation",
      winner: "reforgeos",
    },
    {
      feature: "Runtime Self-Healing Loop",
      reforgeos: "Headless virtual runner detects crashes & auto-patches code before preview",
      others: "Dumps raw console errors for user to debug",
      winner: "reforgeos",
    },
    {
      feature: "Beta Tester Whitelist Guardrail",
      reforgeos: "5-Stage Quality Pipeline: Apps locked to authorized tester emails until audited",
      others: "No staging guardrails; accidental public deploys",
      winner: "reforgeos",
    },
    {
      feature: "Cleanroom Dual-Model Consensus",
      reforgeos: "Local loopback AST & prose synthesis (DeepSeek-R1 + Llama-3.2 @ 127.0.0.1:11434)",
      others: "Cloud model lock-in with silent training ingestion",
      winner: "reforgeos",
    },
    {
      feature: "Legal & OSPO Compliance",
      reforgeos: "Zero Copyleft Quarantine, GDPR Purge & Auto NOTICE.txt Generator",
      others: "Risks license infection and copyright litigation",
      winner: "reforgeos",
    },
    {
      feature: "1-Click GitHub & Cloud Run Export",
      reforgeos: "Generates full repository with Dockerfile, GitHub Actions & Port 3000 strict ingress",
      others: "Walled garden hosting lock-in",
      winner: "reforgeos",
    },
  ];

  const UNDERVALUED_OSS_SHOWCASE = [
    {
      name: "tone.js / WebAudio DSP",
      stars: "14.2k",
      category: "Audio Synthesis",
      payoutRate: "$0.04 / synthesis run",
      whyUndervalued: "Powers thousands of interactive musical web apps, yet maintained by an indie dev collective on part-time donations.",
    },
    {
      name: "zustand / immer",
      stars: "45.8k",
      category: "State Management",
      payoutRate: "$0.02 / state mutation stream",
      whyUndervalued: "The bedrock of modern performant React apps with zero boilerplate, sustained on community micro-patronage.",
    },
    {
      name: "lucide-react & Radix",
      stars: "22.5k",
      category: "Accessible UI",
      payoutRate: "$0.01 / component render",
      whyUndervalued: "Industry-standard accessible primitives used by Fortune 500s without direct corporate foundation backing.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#070709] text-slate-100 flex flex-col font-sans selection:bg-teal-500 selection:text-black">
      {/* Top Brand Bar */}
      <header className="border-b border-subtle bg-[#0A0A0D]/90 backdrop-blur-md sticky top-0 z-50 px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-teal-500 rounded-md rotate-45 flex items-center justify-center shadow-[0_0_15px_rgba(45,212,191,0.4)]">
            <div className="w-4 h-4 bg-[#070709] rounded-xs -rotate-45 flex items-center justify-center">
              <Layers className="w-2.5 h-2.5 text-teal-400" />
            </div>
          </div>
          <div>
            <span className="font-serif italic text-xl text-white font-bold tracking-wide">
              ForgeOS
            </span>
            <span className="ml-2 text-[9px] font-mono uppercase bg-teal-500/10 text-teal-400 border border-teal-500/20 px-2 py-0.5 rounded-full font-bold">
              FT-ETHIC-FORGEOS-APPBUILDER-2026
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onEnterAsGuest}
            className="text-xs text-slate-400 hover:text-white px-3 py-1.5 rounded-lg border border-subtle hover:bg-white/5 font-mono transition-colors cursor-pointer"
          >
            Explore as Guest →
          </button>
          <a
            href="#signin-section"
            className="text-xs font-mono font-bold bg-teal-500 hover:bg-teal-400 text-black px-4 py-1.5 rounded-lg transition-all shadow-[0_0_15px_rgba(45,212,191,0.25)]"
          >
            Sign In / Join
          </a>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-16 px-4 sm:px-8 max-w-7xl mx-auto w-full">
        {/* Subtle Background Glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-teal-500/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-1/3 right-10 w-[300px] h-[200px] bg-amber-500/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="relative z-10 text-center max-w-4xl mx-auto space-y-6">
          {/* Mission Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono tracking-wide uppercase font-bold shadow-[0_0_20px_rgba(245,158,11,0.15)] animate-in fade-in duration-300">
            <Coins className="w-4 h-4 text-amber-400 animate-pulse" />
            <span>It's Time to Pay the Brilliance That Created This</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-serif italic text-white tracking-tight leading-[1.15]">
            Build Apps with AI. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 via-emerald-400 to-amber-300">
              Pay the Open-Source Coders
            </span>{" "}
            Behind the Libraries.
          </h1>

          <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed font-light">
            Every time an app is synthesized and deployed on ForgeOS, a micro-patronage royalty is streamed directly to the open-source authors whose packages power the code. <strong className="text-white font-medium">No more uncredited scraping. Real compensation for real craft.</strong>
          </p>

          {/* Value Stat Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto pt-4">
            <div className="p-3 bg-[#0E0E12] border border-subtle rounded-xl text-center">
              <div className="text-2xl font-serif font-bold text-teal-400">$128,450+</div>
              <div className="text-[10px] font-mono text-slate-400 uppercase mt-0.5">Streamed to OSS Authors</div>
            </div>
            <div className="p-3 bg-[#0E0E12] border border-subtle rounded-xl text-center">
              <div className="text-2xl font-serif font-bold text-amber-400">100%</div>
              <div className="text-[10px] font-mono text-slate-400 uppercase mt-0.5">Creator IP Ownership</div>
            </div>
            <div className="p-3 bg-[#0E0E12] border border-subtle rounded-xl text-center">
              <div className="text-2xl font-serif font-bold text-emerald-400">0 Copyleft</div>
              <div className="text-[10px] font-mono text-slate-400 uppercase mt-0.5">Strict OSPO Licensing</div>
            </div>
            <div className="p-3 bg-[#0E0E12] border border-subtle rounded-xl text-center">
              <div className="text-2xl font-serif font-bold text-teal-300">5-Stage</div>
              <div className="text-[10px] font-mono text-slate-400 uppercase mt-0.5">Testing Guardrails</div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Interactive Sign-In & Why We Reign Section */}
      <section id="signin-section" className="px-4 sm:px-8 max-w-7xl mx-auto w-full pb-20 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Sign-In & Join Creator Economy Card (5 Cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[#0C0C10] border border-teal-500/30 rounded-2xl p-6 sm:p-7 shadow-[0_0_40px_rgba(0,0,0,0.8)] relative overflow-hidden">
              <div className="space-y-2 mb-6">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20">
                    <LogIn className="w-5 h-5" />
                  </span>
                  <h2 className="text-xl font-serif font-bold text-white tracking-wide">
                    Claim Your Creator Access
                  </h2>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Sign in to synthesize applications, attach your open-source packages to receive royalties, and manage your beta tester cohorts.
                </p>
              </div>

              <form onSubmit={handleFormSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1 font-semibold">
                    Developer Name
                  </label>
                  <input
                    type="text"
                    required
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="e.g. Cody Germain"
                    className="w-full bg-[#121216] border border-subtle rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1 font-semibold">
                    Primary Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="e.g. codygermain032@gmail.com"
                    className="w-full bg-[#121216] border border-subtle rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-teal-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1 font-semibold">
                    GitHub Profile / Organization
                  </label>
                  <div className="relative">
                    <Github className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={githubInput}
                      onChange={(e) => setGithubInput(e.target.value)}
                      placeholder="github.com/your-username"
                      className="w-full bg-[#121216] border border-subtle rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-teal-500 font-mono"
                    />
                  </div>
                  <span className="text-[10px] text-teal-400/80 font-mono block mt-1">
                    *Used to route Sovereign Direct-Rail (canada-rtr) micro-patronage if you maintain OSS libraries.
                  </span>
                </div>

                {/* Account Type Selector */}
                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1.5 font-semibold">
                    Select Platform Role
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedRole("creator")}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        selectedRole === "creator"
                          ? "bg-teal-500/15 border-teal-500/50 text-teal-300 shadow-[0_0_15px_rgba(45,212,191,0.2)]"
                          : "bg-[#121216] border-subtle text-slate-400 hover:border-slate-700"
                      }`}
                    >
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                        <span>App Creator</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Build & deploy apps with 5-stage guardrails
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedRole("maintainer")}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        selectedRole === "maintainer"
                          ? "bg-amber-500/15 border-amber-500/50 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.2)]"
                          : "bg-[#121216] border-subtle text-slate-400 hover:border-slate-700"
                      }`}
                    >
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Coins className="w-3.5 h-3.5 text-amber-400" />
                        <span>OSS Maintainer</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Claim packages & receive Direct-Rail royalties
                      </div>
                    </button>
                  </div>
                </div>

                {authError && (
                  <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
                    {authError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSubmitting}
                  className="w-full bg-white hover:bg-slate-200 text-black font-mono font-bold py-3 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{isSubmitting ? "Authenticating..." : "Sign In with Google (Firebase)"}</span>
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-teal-500 hover:bg-teal-400 text-black font-mono font-bold py-3 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-[0_0_25px_rgba(45,212,191,0.3)] mt-2"
                >
                  {isSubmitting ? (
                    <span>Authenticating Workspace...</span>
                  ) : (
                    <>
                      <span>Continue with Profile</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-4 pt-4 border-t border-subtle text-center">
                <button
                  type="button"
                  onClick={onEnterAsGuest}
                  className="text-xs text-slate-400 hover:text-teal-400 font-mono transition-colors cursor-pointer"
                >
                  Skip for now: Continue with sample beta sandbox →
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Why We Reign & Maintainer Royalty Economy (7 Cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Tab Selector */}
            <div className="flex items-center justify-between border-b border-subtle pb-3 flex-wrap gap-2">
              <div className="flex items-center gap-1 bg-[#0D0D10] p-1 rounded-xl border border-subtle">
                <button
                  onClick={() => setActiveCompareTab("why_we_reign")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeCompareTab === "why_we_reign"
                      ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  <span>Why ForgeOS Reigns</span>
                </button>

                <button
                  onClick={() => setActiveCompareTab("maintainer_economy")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeCompareTab === "maintainer_economy"
                      ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Coins className="w-3.5 h-3.5 text-teal-400" />
                  <span>Pay-The-Coders Engine</span>
                </button>
              </div>

              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>Enterprise Verified</span>
              </span>
            </div>

            {/* TAB 1: WHY WE REIGN (Competitive Comparison Matrix) */}
            {activeCompareTab === "why_we_reign" && (
              <div className="bg-[#0C0C10] border border-subtle rounded-2xl p-5 space-y-4">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-white font-serif tracking-wide flex items-center gap-2">
                    <span>The Unfair Advantage: ForgeOS vs Conventional AI Builders</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Why developers, enterprises, and open-source creators choose our audited, self-healing pipeline over hallucinated one-shot generators.
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-sans">
                    <thead>
                      <tr className="border-b border-subtle font-mono text-[10px] uppercase text-slate-500">
                        <th className="pb-2.5 font-semibold w-1/3">Capability</th>
                        <th className="pb-2.5 font-semibold text-teal-400 w-1/3">ForgeOS (Us)</th>
                        <th className="pb-2.5 font-semibold text-slate-500 w-1/3">Others (v0, Bolt, Lovable)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-subtle/50">
                      {COMPARISON_MATRIX.map((row, idx) => (
                        <tr key={idx} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3 font-semibold text-white">
                            {row.feature}
                          </td>
                          <td className="py-3 text-teal-300 font-medium bg-teal-500/[0.03] px-2 rounded">
                            <div className="flex items-start gap-1.5">
                              <Check className="w-3.5 h-3.5 text-teal-400 shrink-0 mt-0.5" />
                              <span>{row.reforgeos}</span>
                            </div>
                          </td>
                          <td className="py-3 text-slate-400 pl-2">
                            {row.others}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 2: MAINTAINER ECONOMY (We Pay The Coders) */}
            {activeCompareTab === "maintainer_economy" && (
              <div className="bg-[#0C0C10] border border-subtle rounded-2xl p-5 space-y-4">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-white font-serif tracking-wide flex items-center gap-2">
                    <span>Spotlight on Undervalued Open Source</span>
                    <span className="text-[10px] font-mono bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded">
                      DIRECT ROYALTIES
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Have an open-source library that hasn't received the love or financial support it deserves? As users synthesize apps using your packages, our automated Sovereign Direct-Rail (canada-rtr) pipeline routes 50% People's Covenant royalties straight to your account.
                  </p>
                </div>

                <div className="space-y-3">
                  {UNDERVALUED_OSS_SHOWCASE.map((pkg, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 bg-[#070709] border border-subtle rounded-xl space-y-2 hover:border-teal-500/30 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-teal-300 text-xs">
                            {pkg.name}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400 bg-white/5 px-2 py-0.5 rounded">
                            ★ {pkg.stars}
                          </span>
                          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                            {pkg.category}
                          </span>
                        </div>
                        <span className="text-xs font-mono font-bold text-amber-300">
                          {pkg.payoutRate}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        {pkg.whyUndervalued}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-between text-xs font-mono text-amber-200">
                  <div className="flex items-center gap-2">
                    <Heart className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <span>Want your package featured in ForgeOS stack recommendations?</span>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedRole("maintainer");
                      const el = document.getElementById("signin-section");
                      if (el) el.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="underline hover:text-white cursor-pointer"
                  >
                    Claim Your Package →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-subtle bg-[#08080A] py-6 px-4 sm:px-8 text-center text-xs font-mono text-slate-500">
        <p>
          ForgeOS (FT-ETHIC-FORGEOS-APPBUILDER-2026) • Cleanroom AI Builder &amp; Execution Gateway • Protected by 5-Stage Verification Guardrails
        </p>
      </footer>
    </div>
  );
};
