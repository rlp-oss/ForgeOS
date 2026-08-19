import React, { useState, useEffect } from "react";
import { Tester, TestClockState, SimulatedWebhook } from "../../types";
import {
  resetStripeSandbox,
  advanceTestClock,
  getStripeMetrics,
  getSimulatedWebhooks,
} from "../../services/api";
import {
  CreditCard,
  RotateCcw,
  ShieldCheck,
  Terminal,
  Key,
  CheckCircle2,
  AlertTriangle,
  Clock,
  FastForward,
  TrendingUp,
  Activity,
  ArrowRight,
  Sparkles,
} from "lucide-react";

interface StripeSandboxConsoleProps {
  testers: Tester[];
  onTesterUpdated: (updated: Tester) => void;
}

export const StripeSandboxConsole: React.FC<StripeSandboxConsoleProps> = ({
  testers,
  onTesterUpdated,
}) => {
  const [selectedTesterId, setSelectedTesterId] = useState<string>(testers[0]?.id || "");
  const [targetStatus, setTargetStatus] = useState<
    "active" | "trialing" | "past_due" | "canceled" | "incomplete"
  >("active");
  const [isResetting, setIsResetting] = useState(false);
  const [isAdvancingClock, setIsAdvancingClock] = useState(false);
  const [lastAudit, setLastAudit] = useState<any | null>(null);
  const [metrics, setMetrics] = useState<TestClockState | null>(null);
  const [webhooks, setWebhooks] = useState<SimulatedWebhook[]>([]);
  const [clockNotice, setClockNotice] = useState<string | null>(null);

  const currentTester = testers.find((t) => t.id === selectedTesterId) || testers[0];

  const fetchStripeData = async () => {
    try {
      const [m, w] = await Promise.all([getStripeMetrics(), getSimulatedWebhooks()]);
      setMetrics(m);
      setWebhooks(w);
    } catch (err) {
      console.error("Error fetching stripe state", err);
    }
  };

  useEffect(() => {
    fetchStripeData();
  }, [testers]);

  const handleTriggerReset = async () => {
    if (!currentTester) return;
    setIsResetting(true);
    try {
      const res = await resetStripeSandbox(currentTester.id, targetStatus);
      if (res.success) {
        setLastAudit(res.stripe_audit);
        onTesterUpdated(res.tester);
        fetchStripeData();
      }
    } catch (err) {
      console.error("Failed to reset sandbox", err);
    } finally {
      setIsResetting(false);
    }
  };

  const handleAdvanceClock = async (days: number, simulation?: string) => {
    setIsAdvancingClock(true);
    try {
      const res = await advanceTestClock(days, simulation);
      if (res.success) {
        setClockNotice(res.message);
        fetchStripeData();
        setTimeout(() => setClockNotice(null), 5000);
      }
    } catch (err) {
      console.error("Failed to advance test clock", err);
    } finally {
      setIsAdvancingClock(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Financial & Test Clock Telemetry Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[#0F0F12] border border-subtle p-4 rounded-xl">
          <div className="text-[10px] uppercase font-mono text-slate-500 tracking-wider flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-teal-400" />
            <span>Simulated Sandbox MRR</span>
          </div>
          <div className="mt-2 text-2xl font-serif font-bold text-teal-400">
            ${metrics?.simulated_mrr || 196}.00
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Active: {metrics?.active_sub_count || 0} ($49/mo) | Trialing: {metrics?.trialing_count || 0}
          </p>
        </div>

        <div className="bg-[#0F0F12] border border-subtle p-4 rounded-xl">
          <div className="text-[10px] uppercase font-mono text-slate-500 tracking-wider flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-teal-400" />
            <span>Stripe Test Clock</span>
          </div>
          <div className="mt-2 text-sm font-mono font-bold text-white">
            +{metrics?.days_advanced || 0} Days Advanced
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-mono text-[10px]">
            {metrics?.current_simulated_time || "Synchronized with UTC"}
          </p>
        </div>

        <div className="bg-[#0F0F12] border border-subtle p-4 rounded-xl">
          <div className="text-[10px] uppercase font-mono text-slate-500 tracking-wider flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-teal-400" />
            <span>Dunning Recovery Rate</span>
          </div>
          <div className="mt-2 text-2xl font-serif font-bold text-white">
            {metrics?.recovery_rate_pct || 88}%
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Past due automated retry efficiency
          </p>
        </div>

        <div className="bg-[#0F0F12] border border-subtle p-4 rounded-xl">
          <div className="text-[10px] uppercase font-mono text-slate-500 tracking-wider flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
            <span>Key Isolation Mode</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-teal-300 font-mono">
            <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse"></span>
            <span>SERVER_ONLY_PROXY</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Zero client-side Stripe secret leakage.
          </p>
        </div>
      </div>

      {clockNotice && (
        <div className="p-3 bg-teal-500/10 border border-teal-500/30 rounded text-xs text-teal-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
          <span>{clockNotice}</span>
        </div>
      )}

      {/* Interactive Time Accelerator & Edge Scenarios */}
      <div className="bg-[#0F0F12] border border-subtle rounded-xl p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-subtle">
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <FastForward className="w-4 h-4 text-teal-400" />
              <span>Stripe Test Clock Time Accelerator & Billing Simulation</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Instantly advance time to test subscription lifecycle events, trial expirations, invoice renewals, and 3DS friction.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 mt-4">
          <button
            id="btn-advance-7d"
            onClick={() => handleAdvanceClock(7)}
            disabled={isAdvancingClock}
            className="px-3 py-2 rounded bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-mono font-medium transition-all cursor-pointer border border-subtle flex flex-col items-center gap-1"
          >
            <span className="text-teal-400 font-bold">+7 Days</span>
            <span className="text-[10px] text-slate-500">Mid-Trial Check</span>
          </button>

          <button
            id="btn-advance-14d"
            onClick={() => handleAdvanceClock(14)}
            disabled={isAdvancingClock}
            className="px-3 py-2 rounded bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-mono font-medium transition-all cursor-pointer border border-subtle flex flex-col items-center gap-1"
          >
            <span className="text-teal-400 font-bold">+14 Days</span>
            <span className="text-[10px] text-slate-500">Trial End & Bill</span>
          </button>

          <button
            id="btn-advance-30d"
            onClick={() => handleAdvanceClock(30)}
            disabled={isAdvancingClock}
            className="px-3 py-2 rounded bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-mono font-medium transition-all cursor-pointer border border-subtle flex flex-col items-center gap-1"
          >
            <span className="text-teal-400 font-bold">+30 Days</span>
            <span className="text-[10px] text-slate-500">Monthly Renewal</span>
          </button>

          <button
            id="btn-advance-60d"
            onClick={() => handleAdvanceClock(60)}
            disabled={isAdvancingClock}
            className="px-3 py-2 rounded bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-mono font-medium transition-all cursor-pointer border border-subtle flex flex-col items-center gap-1"
          >
            <span className="text-teal-400 font-bold">+60 Days</span>
            <span className="text-[10px] text-slate-500">Cohort Retention</span>
          </button>

          <button
            id="btn-sim-failed-pay"
            onClick={() => handleAdvanceClock(1, "simulate_failed_payment")}
            disabled={isAdvancingClock}
            className="px-3 py-2 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-mono font-medium transition-all cursor-pointer border border-rose-500/20 flex flex-col items-center gap-1"
          >
            <span className="text-rose-400 font-bold">Simulate Failed Pay</span>
            <span className="text-[10px] text-rose-400/80">Trigger Dunning</span>
          </button>

          <button
            id="btn-sim-3ds"
            onClick={() => handleAdvanceClock(1, "simulate_3ds_challenge")}
            disabled={isAdvancingClock}
            className="px-3 py-2 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-mono font-medium transition-all cursor-pointer border border-amber-500/20 flex flex-col items-center gap-1"
          >
            <span className="text-amber-400 font-bold">Simulate 3DS SCA</span>
            <span className="text-[10px] text-amber-400/80">European Auth</span>
          </button>
        </div>
      </div>

      {/* Grid: Tester Reset Controls & Real-time Webhook Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Sandbox Reset Controls */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-[#0F0F12] border border-subtle rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-subtle">
              <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <RotateCcw className="w-3.5 h-3.5 text-teal-400" />
                <span>Tester Stripe Sandbox State Injector</span>
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {testers.length} Customers
              </span>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Select Beta Tester
                </label>
                <select
                  id="select-stripe-tester"
                  value={selectedTesterId}
                  onChange={(e) => setSelectedTesterId(e.target.value)}
                  className="w-full bg-[#08080A] border border-subtle rounded px-3 py-2 text-xs text-slate-200 focus:border-teal-500 outline-none"
                >
                  {testers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.email}) - Current: {t.current_subscription_status}
                    </option>
                  ))}
                </select>
              </div>

              {currentTester && (
                <div className="p-3 bg-[#08080A] rounded border border-subtle space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between text-slate-400">
                    <span>Customer ID:</span>
                    <span className="text-teal-400">{currentTester.stripe_customer_id}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Current Status:</span>
                    <span className="text-teal-300 uppercase font-bold">
                      {currentTester.current_subscription_status}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Assigned Apps:</span>
                    <span className="text-slate-200">{currentTester.app_access_list.join(", ")}</span>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Target Sandbox Status to Force
                </label>
                <select
                  id="select-target-status"
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value as any)}
                  className="w-full bg-[#08080A] border border-subtle rounded px-3 py-2 text-xs text-slate-200 focus:border-teal-500 outline-none"
                >
                  <option value="active">Active (Paid Pro Sandbox Tier - $49/mo)</option>
                  <option value="trialing">Trialing (Reset 14-Day Free Beta Access)</option>
                  <option value="past_due">Past Due (Trigger Dunning Cycle Retries)</option>
                  <option value="canceled">Canceled (Simulate Account Churn)</option>
                  <option value="incomplete">Incomplete (Simulate 3DS SCA Pending)</option>
                </select>
              </div>

              <button
                id="btn-reset-stripe-sandbox"
                onClick={handleTriggerReset}
                disabled={isResetting}
                className="w-full bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-black font-bold py-2.5 rounded text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {isResetting ? (
                  <span>Executing Stripe API Test Clock Reset...</span>
                ) : (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Stripe Sandbox for {currentTester?.name}</span>
                  </>
                )}
              </button>
            </div>

            {/* Audit Log Display */}
            {lastAudit && (
              <div className="mt-3 p-3 bg-[#08080A] border border-subtle rounded space-y-1 text-[11px] font-mono text-slate-300">
                <div className="text-[10px] text-slate-500 flex items-center gap-1">
                  <Terminal className="w-3 h-3 text-teal-400" /> Audit Log Event:
                </div>
                <div className="text-teal-400">OPERATION: {lastAudit.operation}</div>
                <div>Customer: {lastAudit.customer_id}</div>
                <div>Status: {lastAudit.previous_status} → {lastAudit.new_status}</div>
                <div className="text-slate-500">{lastAudit.timestamp}</div>
              </div>
            )}
          </div>

          {/* Test Cards Reference Table */}
          <div className="bg-[#0F0F12] border border-subtle rounded-xl p-5 space-y-3">
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-teal-400" />
              <span>Standard Stripe Sandbox Test Cards</span>
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center p-2 rounded bg-[#08080A] border border-subtle font-mono">
                <span className="text-slate-300">4242 4242 4242 4242</span>
                <span className="text-teal-400 text-[11px]">Instant Success</span>
              </div>
              <div className="flex justify-between items-center p-2 rounded bg-[#08080A] border border-subtle font-mono">
                <span className="text-slate-300">4000 0027 6000 3184</span>
                <span className="text-amber-400 text-[11px]">Requires 3DS Auth</span>
              </div>
              <div className="flex justify-between items-center p-2 rounded bg-[#08080A] border border-subtle font-mono">
                <span className="text-slate-300">4000 0000 0000 0002</span>
                <span className="text-rose-400 text-[11px]">Declined (Card Expired)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Real-time Webhook Stream */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-[#0F0F12] border border-subtle rounded-xl p-5 space-y-3 flex flex-col h-full">
            <div className="flex items-center justify-between pb-3 border-b border-subtle">
              <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-teal-400" />
                <span>Simulated Stripe Webhook Stream</span>
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
                LIVE_EVENT_BUS
              </span>
            </div>

            <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[420px]">
              {webhooks.map((evt) => (
                <div
                  key={evt.id}
                  className="p-3 rounded bg-[#08080A] border border-subtle text-xs font-mono space-y-1 hover:border-slate-700 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-teal-400 font-semibold">{evt.event_type}</span>
                    <span className="text-[10px] text-slate-500">{evt.timestamp}</span>
                  </div>
                  <div className="text-slate-300 text-[11px]">{evt.payload_summary}</div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-subtle/50">
                    <span>Tester: {evt.tester_name}</span>
                    <span className="text-teal-500">HTTP 200 OK</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3 bg-teal-500/5 border border-teal-500/20 rounded text-xs text-slate-300 space-y-1">
              <div className="font-semibold text-teal-400 flex items-center gap-1 text-[11px]">
                <Key className="w-3.5 h-3.5" /> Production Stripe Security Best Practice:
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Stripe webhooks in production should verify signatures via <code>stripe.webhooks.constructEvent(rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET)</code> to prevent payload replay tampering.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

