import React, { useState, useEffect } from "react";
import { Tester, OmegaRailMetrics, OmegaWebhookEvent } from "../../types";
import {
  getOmegaTelemetry,
  createOmegaCheckoutSession,
  simulateSignedOmegaWebhook,
  resetContributorSession,
} from "../../services/api";
import {
  OMEGA_APP_ID,
  OMEGA_CLEANROOM_CODE,
  OMEGA_SDK_VERSION,
  DEFAULT_CORRIDOR,
  DIRECT_RAIL_ID,
  COMPUTE_PARITY_NOTE,
  computeCovenantSplit,
  resolveOmegaHubUrl,
} from "../../utils/omega";
import {
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  RotateCcw,
  Terminal,
  ExternalLink,
  Key,
  HeartHandshake,
  Cpu,
  Zap,
  ArrowUpRight,
} from "lucide-react";

interface SovereignRailConsoleProps {
  testers: Tester[];
  onTesterUpdated: (tester: Tester) => void;
}

const PLAN_OPTIONS = [
  { id: "pro_covenant", label: "Pro Covenant Tier ($49.00/mo)", amount_cents: 4900 },
  { id: "studio_fleet", label: "Fleet Studio License ($149.00/mo)", amount_cents: 14900 },
  { id: "pool_c_boost", label: "Pool C Humanitarian Boost ($25.00)", amount_cents: 2500 },
];

export const SovereignRailConsole: React.FC<SovereignRailConsoleProps> = ({
  testers,
  onTesterUpdated,
}) => {
  const [metrics, setMetrics] = useState<OmegaRailMetrics | null>(null);
  const [webhooks, setWebhooks] = useState<OmegaWebhookEvent[]>([]);
  const [selectedTesterId, setSelectedTesterId] = useState<string>(testers[0]?.id || "");
  const [targetStatus, setTargetStatus] = useState<Tester["current_subscription_status"]>("active");
  const [selectedPlan, setSelectedPlan] = useState(PLAN_OPTIONS[0].id);
  const [corridor, setCorridor] = useState(DEFAULT_CORRIDOR);
  const [signedCheckoutUrl, setSignedCheckoutUrl] = useState<string | null>(null);
  const [signedSig, setSignedSig] = useState<string | null>(null);
  const [isLaunchingCheckout, setIsLaunchingCheckout] = useState(false);
  const [isSimulatingWebhook, setIsSimulatingWebhook] = useState(false);
  const [isResettingTester, setIsResettingTester] = useState(false);
  const [lastAudit, setLastAudit] = useState<any | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const hubUrl = metrics?.omega_hub_url || resolveOmegaHubUrl();
  const activePlanObj = PLAN_OPTIONS.find((p) => p.id === selectedPlan) || PLAN_OPTIONS[0];
  const previewSplit = computeCovenantSplit(activePlanObj.amount_cents / 100);

  const fetchTelemetry = async () => {
    try {
      const res = await getOmegaTelemetry();
      if (res.success) {
        setMetrics(res.metrics);
        setWebhooks(res.webhooks || []);
      }
    } catch (err) {
      console.error("Failed to fetch Omega Direct-Rail telemetry", err);
    }
  };

  useEffect(() => {
    fetchTelemetry();
  }, [testers]);

  const currentTester = testers.find((t) => t.id === selectedTesterId) || testers[0];

  const handleLaunchCheckout = async () => {
    setIsLaunchingCheckout(true);
    setActionMsg(null);
    try {
      const res = await createOmegaCheckoutSession({
        plan: activePlanObj.id,
        target: `${OMEGA_APP_ID}-upgrade`,
        amount_cents: activePlanObj.amount_cents,
        email: currentTester?.email || "contributor@reforgeos.org",
        user_id: currentTester?.omega_contributor_id || "contrib_guest",
        corridor,
      });
      if (res.success) {
        setSignedCheckoutUrl(res.checkoutUrl);
        setSignedSig(res.sig);
        setActionMsg(`HMAC-SHA256 /pay session ${res.session_id} signed for ${DIRECT_RAIL_ID}.`);
      }
    } catch (err: any) {
      setActionMsg(err?.message || "Failed to generate signed checkout link.");
    } finally {
      setIsLaunchingCheckout(false);
    }
  };

  const handleSimulateWebhook = async () => {
    setIsSimulatingWebhook(true);
    try {
      const res = await simulateSignedOmegaWebhook({
        amount_cents: activePlanObj.amount_cents,
        email: currentTester?.email,
        user_id: currentTester?.omega_contributor_id,
        corridor,
      });
      if (res.success) {
        setActionMsg(res.message);
        await fetchTelemetry();
      }
    } finally {
      setIsSimulatingWebhook(false);
    }
  };

  const handleQuickReset = async () => {
    if (!currentTester) return;
    setIsResettingTester(true);
    try {
      const res = await resetContributorSession(currentTester.id, targetStatus);
      if (res.success) {
        onTesterUpdated(res.tester);
        setLastAudit(res.reset_audit);
        setActionMsg(res.message);
        await fetchTelemetry();
      }
    } finally {
      setIsResettingTester(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Covenant Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Direct-Rail Volume ({DIRECT_RAIL_ID})</span>
            <Zap className="w-4 h-4 text-teal-400" />
          </div>
          <p className="text-lg font-mono font-bold text-white mt-1.5">
            ${(metrics?.processed_volume_usd ?? 785.3).toFixed(2)} USD
          </p>
          <p className="text-[11px] text-teal-400 mt-0.5 font-mono">
            50% Ops (${(metrics?.ops_allocation_usd ?? 392.65).toFixed(2)})
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Pool A: OSS Creators (35%)</span>
            <HeartHandshake className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-xl font-bold text-emerald-400 mt-1.5">
            ${(metrics?.pool_a_creators_usd ?? 274.86).toFixed(2)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">70% of Society Covenant Fund</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Pool B & Pool C Aid (15% total)</span>
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-xl font-bold text-cyan-400 mt-1.5">
            ${((metrics?.pool_b_stewards_usd ?? 58.9) + (metrics?.pool_c_humanitarian_usd ?? 58.9)).toFixed(2)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            7.5% Stewards + 7.5% {corridor}
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Omega Protocol Identity</span>
            <Cpu className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-sm font-mono font-bold text-white mt-1.5 truncate">
            {OMEGA_CLEANROOM_CODE}
          </p>
          <p className="text-[11px] text-emerald-400 mt-0.5 font-mono">
            SDK {OMEGA_SDK_VERSION} • {metrics?.active_contributor_count ?? 0} Active
          </p>
        </div>
      </div>

      {actionMsg && (
        <div className="p-3 bg-teal-950/50 border border-teal-500/40 rounded-xl text-xs text-teal-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
            <span>{actionMsg}</span>
          </div>
          <button onClick={() => setActionMsg(null)} className="text-slate-400 hover:text-white cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Sovereign Direct-Rail /pay Checkout Signer & 50% Covenant Calculator */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Zap className="w-4 h-4 text-teal-400" />
              <span>Sovereign Direct-Rail Checkout ({DIRECT_RAIL_ID})</span>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-500/10 text-teal-300 border border-teal-500/30">
              HMAC-SHA256 /pay
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Active Omega Hub Target</label>
              <div className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 font-mono text-[11px] text-cyan-300 truncate">
                {hubUrl}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Plan / License Target</label>
                <select
                  value={selectedPlan}
                  onChange={(e) => setSelectedPlan(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-teal-500"
                >
                  {PLAN_OPTIONS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Humanitarian Corridor</label>
                <input
                  type="text"
                  value={corridor}
                  onChange={(e) => setCorridor(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-teal-500"
                />
              </div>
            </div>

            {/* Live 50% Covenant Split Preview */}
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-[11px] space-y-1.5">
              <div className="text-slate-400 font-bold uppercase text-[10px]">
                Exact 50% People&apos;s Covenant Split (${previewSplit.grossUsd.toFixed(2)})
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Infrastructure &amp; Ops (50%):</span>
                <span className="text-white font-semibold">${previewSplit.opsUsd.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-emerald-300">
                <span>Pool A — OSS Creators (35% gross / 70% fund):</span>
                <span className="font-semibold">${previewSplit.poolACreatorsUsd.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-cyan-300">
                <span>Pool B — Stewards &amp; Commons (7.5% gross / 15% fund):</span>
                <span className="font-semibold">${previewSplit.poolBStewardsUsd.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-amber-300">
                <span>Pool C — Humanitarian {corridor} (7.5% gross / 15% fund):</span>
                <span className="font-semibold">${previewSplit.poolCHumanitarianUsd.toFixed(2)}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                id="btn-sign-omega-checkout"
                onClick={handleLaunchCheckout}
                disabled={isLaunchingCheckout}
                className="flex-1 bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-black font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                <span>{isLaunchingCheckout ? "Signing Checkout..." : "Generate Signed /pay Checkout"}</span>
              </button>

              <button
                id="btn-test-omega-webhook"
                onClick={handleSimulateWebhook}
                disabled={isSimulatingWebhook}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSimulatingWebhook ? "animate-spin" : ""}`} />
                <span>Verify HMAC Webhook</span>
              </button>
            </div>

            {signedCheckoutUrl && (
              <div className="p-3 bg-emerald-950/30 border border-emerald-500/40 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-emerald-300">
                  <span>Signed Omega Pay Target</span>
                  <span>sig: {signedSig?.slice(0, 16)}...</span>
                </div>
                <div className="text-[10px] font-mono text-slate-300 break-all bg-slate-950 p-2 rounded border border-slate-800">
                  {signedCheckoutUrl}
                </div>
                <a
                  href={signedCheckoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-lg text-xs"
                >
                  <span>Proceed to Omega /pay Settlement</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Right: Contributor Session Control & Verified HMAC Webhook Stream */}
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <RotateCcw className="w-4 h-4 text-cyan-400" />
                <span>Contributor Session State &amp; Reset</span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">/api/omega/contributors/:id/reset</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Contributor</label>
                <select
                  value={currentTester?.id || ""}
                  onChange={(e) => setSelectedTesterId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-slate-200 outline-none"
                >
                  {testers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.contributor_role || "Developer"} — {t.current_subscription_status})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Target Status</label>
                <select
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-slate-200 outline-none"
                >
                  <option value="active">Active (Settled)</option>
                  <option value="trialing">Trialing (14d)</option>
                  <option value="past_due">Past Due</option>
                  <option value="canceled">Canceled</option>
                </select>
              </div>
            </div>

            {currentTester && (
              <div className="text-[11px] font-mono text-slate-400 flex justify-between bg-slate-950 px-3 py-2 rounded-xl border border-slate-800">
                <span>ID: {currentTester.omega_contributor_id}</span>
                <span className="text-teal-400">Role: {currentTester.contributor_role || "Developer"}</span>
              </div>
            )}

            <button
              id="btn-reset-contributor-session"
              onClick={handleQuickReset}
              disabled={isResettingTester || !currentTester}
              className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold py-2 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isResettingTester ? "animate-spin" : ""}`} />
              <span>Reset Contributor Session</span>
            </button>

            {lastAudit && (
              <div className="p-2.5 bg-slate-950 border border-emerald-500/30 rounded-xl font-mono text-[10px] text-emerald-300">
                <div>{lastAudit.operation} • Sync: {lastAudit.remote_sync}</div>
              </div>
            )}
          </div>

          {/* Webhook Stream */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col max-h-[340px]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Terminal className="w-4 h-4 text-teal-400" />
                <span>Verified Omega Webhook Stream</span>
              </div>
              <button
                onClick={fetchTelemetry}
                className="text-xs text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {webhooks.map((wh) => (
                <div
                  key={wh.id}
                  className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 text-xs space-y-1 font-mono"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-teal-400">{wh.event_type}</span>
                    <span className="text-[10px] text-slate-500">{wh.timestamp}</span>
                  </div>
                  <div className="text-[11px] text-slate-300 font-sans">{wh.payload_summary}</div>
                  <div className="text-[10px] text-slate-500 flex justify-between">
                    <span>Contributor: {wh.contributor_id}</span>
                    <span className="text-emerald-400">
                      {wh.signature_verified ? "HMAC SHA-256 Verified" : wh.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-[10px] text-slate-400 space-y-1">
              <div className="font-semibold text-teal-400 flex items-center gap-1">
                <Key className="w-3 h-3" /> Compute &amp; Signature Parity:
              </div>
              <p>
                <code>POST /api/omega/webhook</code> verifies <code>X-Omega-Signature: sha256=&lt;hmac&gt;</code> with <code>OMEGA_GATEWAY_SECRET</code>. {COMPUTE_PARITY_NOTE}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
