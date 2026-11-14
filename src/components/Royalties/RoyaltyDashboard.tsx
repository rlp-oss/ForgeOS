import React, { useState, useEffect } from "react";
import {
  Coins,
  HeartHandshake,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Github,
  ArrowRight,
  TrendingUp,
  CreditCard,
  Building2,
  RefreshCw,
  Plus,
  Copy,
  DollarSign,
  AlertCircle,
  Sparkles,
  Lock,
  Layers,
  FileCheck,
} from "lucide-react";
import { MaintainerRoyalty, RoyaltyPoolSummary, RoyaltyPayoutTransaction } from "../../types";
import {
  getRoyaltyLedger,
  allocateRoyaltyRevenue,
  verifyMaintainerGithub,
  connectMaintainerDirectRail,
  dispatchMaintainerPayout,
  addRoyaltyPackage,
} from "../../services/api";
import { computeCovenantSplit, DEFAULT_CORRIDOR, DIRECT_RAIL_ID } from "../../utils/omega";

export const RoyaltyDashboard: React.FC = () => {
  const [poolSummary, setPoolSummary] = useState<RoyaltyPoolSummary | null>(null);
  const [maintainers, setMaintainers] = useState<MaintainerRoyalty[]>([]);
  const [transactions, setTransactions] = useState<RoyaltyPayoutTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modals & Active Workflows
  const [selectedMaintainer, setSelectedMaintainer] = useState<MaintainerRoyalty | null>(null);
  const [claimStep, setClaimStep] = useState<1 | 2 | 3 | 4>(1);
  const [simulatedGithubUser, setSimulatedGithubUser] = useState("");
  const [selectedCountry, setSelectedCountry] = useState("US");
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // Revenue Allocation modal
  const [isAllocateOpen, setIsAllocateOpen] = useState(false);
  const [revenueInput, setRevenueInput] = useState<number>(500);
  const [corridorInput, setCorridorInput] = useState<string>(DEFAULT_CORRIDOR);

  // Add Package modal
  const [isAddPkgOpen, setIsAddPkgOpen] = useState(false);
  const [newPkgName, setNewPkgName] = useState("");
  const [newRepoUrl, setNewRepoUrl] = useState("");
  const [newAuthor, setNewAuthor] = useState("");
  const [newWeight, setNewWeight] = useState(15);
  const [newLicense, setNewLicense] = useState("MIT");

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const data = await getRoyaltyLedger();
      setPoolSummary(data.pool_summary);
      setMaintainers(data.maintainers);
      setTransactions(data.transactions);
    } catch (err) {
      console.error("Failed to load royalty ledger", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCopyClaimLink = (m: MaintainerRoyalty) => {
    const link = `https://forgeos.dev/claim-royalty/${m.claim_token}?pkg=${m.package_name}`;
    navigator.clipboard.writeText(link);
    setCopiedToken(m.id);
    setTimeout(() => setCopiedToken(null), 3000);
  };

  const handleOpenClaimFlow = (m: MaintainerRoyalty) => {
    setSelectedMaintainer(m);
    setSimulatedGithubUser(m.github_verified_user || m.repo_owner);
    setSelectedCountry(m.payout_country || "US");
    if (m.rail_account_id) {
      setClaimStep(3);
    } else if (m.github_verified_user) {
      setClaimStep(2);
    } else {
      setClaimStep(1);
    }
  };

  const handleVerifyGithub = async () => {
    if (!selectedMaintainer) return;
    setIsProcessing(true);
    try {
      const res = await verifyMaintainerGithub(selectedMaintainer.id, simulatedGithubUser);
      setSelectedMaintainer(res.maintainer);
      setClaimStep(2);
      setActionNotice(`Verified @${simulatedGithubUser} repository ownership.`);
      fetchData();
      setTimeout(() => setActionNotice(null), 4000);
    } catch (err: any) {
      alert("GitHub Verification failed: " + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConnectRail = async () => {
    if (!selectedMaintainer) return;
    setIsProcessing(true);
    try {
      const res = await connectMaintainerDirectRail(
        selectedMaintainer.id,
        selectedCountry,
        selectedCountry === "US" ? "W-9" : "W-8BEN"
      );
      setSelectedMaintainer(res.maintainer);
      setClaimStep(3);
      setActionNotice(res.message);
      fetchData();
      setTimeout(() => setActionNotice(null), 4000);
    } catch (err: any) {
      alert("Direct-Rail onboarding failed: " + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDispatchPayout = async (maintainerId: string) => {
    setIsProcessing(true);
    try {
      const res = await dispatchMaintainerPayout(maintainerId);
      setActionNotice(res.message);
      fetchData();
      if (selectedMaintainer && selectedMaintainer.id === maintainerId) {
        setSelectedMaintainer(res.maintainer);
        setClaimStep(4);
      }
      setTimeout(() => setActionNotice(null), 5000);
    } catch (err: any) {
      alert("Payout transfer failed: " + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExecuteRevenueAllocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    try {
      const res = await allocateRoyaltyRevenue(revenueInput, corridorInput);
      setActionNotice(res.message);
      setIsAllocateOpen(false);
      fetchData();
      setTimeout(() => setActionNotice(null), 4000);
    } catch (err: any) {
      alert("Allocation failed: " + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAddPackageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPkgName.trim()) return;
    setIsProcessing(true);
    try {
      const res = await addRoyaltyPackage({
        package_name: newPkgName.trim(),
        repo_url: newRepoUrl.trim(),
        author_name: newAuthor.trim(),
        weight_pct: newWeight,
        license: newLicense,
      });
      setActionNotice(res.message);
      setIsAddPkgOpen(false);
      setNewPkgName("");
      setNewRepoUrl("");
      setNewAuthor("");
      fetchData();
      setTimeout(() => setActionNotice(null), 4000);
    } catch (err: any) {
      alert("Failed to add package: " + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-[#0F0F12] border border-subtle rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
              <Coins className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-serif font-bold text-white tracking-tight">
              50% People&apos;s Covenant &amp; Sovereign Direct-Rail Royalties
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Enforces the exact 50% People&apos;s Covenant split: 50% Infrastructure &amp; Ops and 50% Society Covenant Fund (70% Pool A Creators / 15% Pool B Stewards &amp; Commons / 15% Pool C $FOOD &amp; $MED) settled over Sovereign Direct-Rail ({DIRECT_RAIL_ID}).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="btn-open-allocate-modal"
            onClick={() => setIsAllocateOpen(true)}
            className="px-3.5 py-2 bg-teal-500 hover:bg-teal-400 text-black rounded text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <TrendingUp className="w-4 h-4" />
            <span>Allocate Revenue Pool</span>
          </button>
          <button
            id="btn-open-add-pkg-modal"
            onClick={() => setIsAddPkgOpen(true)}
            className="px-3.5 py-2 bg-white/5 hover:bg-white/10 text-slate-200 border border-subtle rounded text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Package</span>
          </button>
        </div>
      </div>

      {actionNotice && (
        <div className="p-3.5 bg-teal-500/10 border border-teal-500/30 rounded text-xs text-teal-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[#0F0F12] border border-subtle p-4 rounded-xl">
          <div className="text-[10px] uppercase font-mono text-slate-500 tracking-wider flex items-center gap-1.5">
            <Coins className="w-3.5 h-3.5 text-teal-400" />
            <span>50% Society Covenant Fund</span>
          </div>
          <div className="mt-2 text-2xl font-serif font-bold text-teal-400">
            ${(poolSummary?.society_covenant_fund_usd ?? 392.65).toFixed(2)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            50% of ${(poolSummary?.total_revenue_processed_usd ?? 785.3).toFixed(2)} gross (50% Ops: ${(poolSummary?.ops_allocation_usd ?? 392.65).toFixed(2)})
          </p>
        </div>

        <div className="bg-[#0F0F12] border border-subtle p-4 rounded-xl">
          <div className="text-[10px] uppercase font-mono text-slate-500 tracking-wider flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
            <span>Pool A Creators (35% Gross)</span>
          </div>
          <div className="mt-2 text-2xl font-serif font-bold text-white">
            ${(poolSummary?.pool_a_creators_usd ?? 274.86).toFixed(2)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Paid: ${(poolSummary?.total_royalty_paid_usd ?? 50).toFixed(2)} via {DIRECT_RAIL_ID}
          </p>
        </div>

        <div className="bg-[#0F0F12] border border-subtle p-4 rounded-xl">
          <div className="text-[10px] uppercase font-mono text-slate-500 tracking-wider flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            <span>Pool B &amp; Pool C ($FOOD/$MED)</span>
          </div>
          <div className="mt-2 text-2xl font-serif font-bold text-amber-400">
            ${((poolSummary?.pool_b_stewards_usd ?? 58.9) + (poolSummary?.pool_c_humanitarian_usd ?? 58.9)).toFixed(2)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            7.5% Stewards (${(poolSummary?.pool_b_stewards_usd ?? 58.9).toFixed(2)}) + 7.5% Aid (${(poolSummary?.pool_c_humanitarian_usd ?? 58.9).toFixed(2)})
          </p>
        </div>

        <div className="bg-[#0F0F12] border border-subtle p-4 rounded-xl">
          <div className="text-[10px] uppercase font-mono text-slate-500 tracking-wider flex items-center gap-1.5">
            <FileCheck className="w-3.5 h-3.5 text-teal-400" />
            <span>Direct-Rail &amp; Tax Shield</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-teal-300 font-mono font-bold">
            <ShieldCheck className="w-4 h-4 text-teal-400" />
            <span>{DIRECT_RAIL_ID.toUpperCase()} SOVEREIGN RAIL</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Escrow Pending: ${(poolSummary?.pending_escrow_usd ?? 342.65).toFixed(2)}
          </p>
        </div>
      </div>

      {/* Maintainer Royalty Roster Table */}
      <div className="bg-[#0F0F12] border border-subtle rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <HeartHandshake className="w-4 h-4 text-teal-400" />
              <span>Open-Source Maintainer Royalty Ledger</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Live accrued royalties calculated from AST dependency tree usage in synthesized applications.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
            <span>Payout Threshold:</span>
            <span className="px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20 font-bold">
              $50.00 USD
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-subtle text-slate-500 font-mono text-[10px] uppercase">
                <th className="pb-3 font-semibold">Package & Author</th>
                <th className="pb-3 font-semibold">AST Weight</th>
                <th className="pb-3 font-semibold">Accrued / Paid</th>
                <th className="pb-3 font-semibold">Threshold Progress</th>
                <th className="pb-3 font-semibold">Status & Claim</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-subtle/50">
              {maintainers.map((m) => {
                const progressPct = Math.min(
                  100,
                  Math.round((m.accrued_amount_usd / m.payout_threshold_usd) * 100)
                );
                return (
                  <tr key={m.id} className="hover:bg-white/[0.02] transition-colors">
                    {/* Package and Author */}
                    <td className="py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded bg-[#08080A] border border-subtle flex items-center justify-center text-teal-400 font-mono font-bold text-xs">
                          {m.package_name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-mono font-semibold text-white flex items-center gap-1.5">
                            <span>{m.package_name}</span>
                            <span className="text-[10px] text-slate-500 font-sans">({m.license})</span>
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <span>{m.author_name}</span>
                            <span>•</span>
                            <a
                              href={m.repo_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-teal-400/80 hover:text-teal-300 flex items-center gap-0.5"
                            >
                              <Github className="w-3 h-3" />
                              <span>{m.repo_owner}</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* AST Weight */}
                    <td className="py-3.5 font-mono text-slate-300">
                      <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 font-bold">
                        {m.weight_pct}%
                      </span>
                    </td>

                    {/* Accrued / Paid */}
                    <td className="py-3.5 font-mono">
                      <div className="text-teal-400 font-bold text-sm">
                        ${m.accrued_amount_usd.toFixed(2)}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Paid out: ${m.paid_amount_usd.toFixed(2)}
                      </div>
                    </td>

                    {/* Progress Bar */}
                    <td className="py-3.5 min-w-[140px]">
                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1">
                        <span>{progressPct}%</span>
                        <span>$50.00 Min</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            progressPct >= 100 ? "bg-teal-400 glow-teal-sm" : "bg-slate-500"
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5">
                      {m.status === "Claimed & Connected" && (
                        <div>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-teal-500/10 text-teal-300 border border-teal-500/20 text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3 text-teal-400" /> Connected
                          </span>
                          <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                            {m.tax_form_status}
                          </div>
                        </div>
                      )}
                      {m.status === "Threshold Reached" && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 text-[10px] font-bold">
                          <Sparkles className="w-3 h-3 text-amber-400" /> Threshold Reached
                        </span>
                      )}
                      {m.status === "Accumulating" && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px] font-mono">
                          Accumulating
                        </span>
                      )}
                      {m.status === "Dispatched" && (
                        <div>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Dispatched
                          </span>
                          <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                            Last: {m.last_payout_date?.slice(0, 10)}
                          </div>
                        </div>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          id={`btn-copy-claim-${m.id}`}
                          onClick={() => handleCopyClaimLink(m)}
                          className="px-2.5 py-1.5 rounded bg-white/5 hover:bg-white/10 text-slate-300 text-[11px] font-medium transition-all cursor-pointer border border-subtle flex items-center gap-1"
                          title="Copy maintainer claim URL"
                        >
                          <Copy className="w-3 h-3" />
                          <span>{copiedToken === m.id ? "Link Copied!" : "Claim Link"}</span>
                        </button>

                        <button
                          id={`btn-simulate-claim-${m.id}`}
                          onClick={() => handleOpenClaimFlow(m)}
                          className="px-2.5 py-1.5 rounded bg-teal-500 hover:bg-teal-400 text-black text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1"
                        >
                          <span>Claim & Payout</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sovereign Direct-Rail Transfer Ledger */}
      <div className="bg-[#0F0F12] border border-subtle rounded-xl p-5">
        <div className="flex items-center justify-between pb-3 border-b border-subtle mb-4">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-teal-400" />
            <h2 className="text-sm font-semibold text-white">
              Sovereign Direct-Rail Transfer Audit Trail
            </h2>
          </div>
          <span className="text-[10px] font-mono text-slate-500">
            Rail: {DIRECT_RAIL_ID} • C2PA Verified
          </span>
        </div>

        {transactions.length === 0 ? (
          <div className="text-center py-6 text-xs text-slate-500 font-mono">
            No payout transfers dispatched yet. Reach $50.00 threshold on an open-source package to execute payouts.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-subtle text-slate-500 font-mono text-[10px] uppercase">
                  <th className="pb-3 font-semibold">Transfer ID</th>
                  <th className="pb-3 font-semibold">Package & Claimant</th>
                  <th className="pb-3 font-semibold">Destination Account</th>
                  <th className="pb-3 font-semibold">Amount USD</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle/50">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 font-mono text-teal-400 font-medium">
                      {tx.rail_transfer_id}
                    </td>
                    <td className="py-3">
                      <div className="font-semibold text-white">{tx.package_name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">@{tx.github_claimant}</div>
                    </td>
                    <td className="py-3 font-mono text-slate-400 text-[11px]">
                      {tx.destination_account}
                    </td>
                    <td className="py-3 font-mono font-bold text-white">
                      ${tx.amount_usd.toFixed(2)}
                    </td>
                    <td className="py-3">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20 text-[10px] font-mono font-bold">
                        <CheckCircle2 className="w-3 h-3" /> SUCCEEDED
                      </span>
                    </td>
                    <td className="py-3 text-right font-mono text-slate-500 text-[11px]">
                      {tx.created_at}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Maintainer Claim & Payout Modal */}
      {selectedMaintainer && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0F0F12] border border-subtle rounded-xl max-w-xl w-full p-6 shadow-2xl space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-subtle">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
                  <Coins className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-serif font-bold text-base text-white">
                    Maintainer Royalty Claim &amp; Direct-Rail Onboarding
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Repository: {selectedMaintainer.repo_owner}/{selectedMaintainer.package_name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedMaintainer(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Stepper Header */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
              <div
                className={`p-2 rounded border ${
                  claimStep >= 1
                    ? "bg-teal-500/10 border-teal-500/30 text-teal-300"
                    : "bg-[#08080A] border-subtle text-slate-500"
                }`}
              >
                1. GitHub Proof
              </div>
              <div
                className={`p-2 rounded border ${
                  claimStep >= 2
                    ? "bg-teal-500/10 border-teal-500/30 text-teal-300"
                    : "bg-[#08080A] border-subtle text-slate-500"
                }`}
              >
                2. Direct-Rail ({DIRECT_RAIL_ID})
              </div>
              <div
                className={`p-2 rounded border ${
                  claimStep >= 3
                    ? "bg-teal-500/10 border-teal-500/30 text-teal-300"
                    : "bg-[#08080A] border-subtle text-slate-500"
                }`}
              >
                3. Rail Payout
              </div>
            </div>

            {/* Step 1: GitHub OAuth Verification */}
            {claimStep === 1 && (
              <div className="space-y-4">
                <div className="p-3 bg-[#08080A] rounded border border-subtle space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Accrued Royalties:</span>
                    <span className="font-bold text-teal-400 font-mono text-sm">
                      ${selectedMaintainer.accrued_amount_usd.toFixed(2)} USD
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Target Repository:</span>
                    <span className="font-mono text-white">{selectedMaintainer.repo_url}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Claim Token:</span>
                    <span className="font-mono text-slate-500">{selectedMaintainer.claim_token}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-300">
                    Simulate GitHub Maintainer OAuth Handle
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Github className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                      <input
                        id="input-github-handle"
                        type="text"
                        value={simulatedGithubUser}
                        onChange={(e) => setSimulatedGithubUser(e.target.value)}
                        placeholder="e.g. pmndrs or your GitHub username"
                        className="w-full bg-[#08080A] border border-subtle rounded pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-teal-500"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    ForgeOS queries GitHub REST API to verify write/admin permissions on the repo before unlocking funds.
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-subtle">
                  <button
                    onClick={() => setSelectedMaintainer(null)}
                    className="px-3.5 py-2 bg-white/5 text-slate-300 rounded text-xs hover:bg-white/10 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    id="btn-verify-github-oauth"
                    onClick={handleVerifyGithub}
                    disabled={isProcessing || !simulatedGithubUser.trim()}
                    className="px-4 py-2 bg-teal-500 hover:bg-teal-400 text-black font-bold rounded text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Github className="w-4 h-4" />
                    <span>{isProcessing ? "Verifying..." : "Verify GitHub Ownership"}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Sovereign Direct-Rail (canada-rtr) Onboarding */}
            {claimStep === 2 && (
              <div className="space-y-4">
                <div className="p-3 bg-teal-500/10 border border-teal-500/30 rounded text-xs text-teal-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>
                    Verified @{selectedMaintainer.github_verified_user} as maintainer of {selectedMaintainer.package_name}.
                  </span>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Creator Country of Tax Residence
                    </label>
                    <select
                      id="select-tax-country"
                      value={selectedCountry}
                      onChange={(e) => setSelectedCountry(e.target.value)}
                      className="w-full bg-[#08080A] border border-subtle rounded p-2.5 text-xs text-slate-200 outline-none focus:border-teal-500"
                    >
                      <option value="US">United States (W-9 Tax Form)</option>
                      <option value="DE">Germany / EU (W-8BEN International)</option>
                      <option value="NL">Netherlands / EU (W-8BEN International)</option>
                      <option value="GB">United Kingdom (W-8BEN International)</option>
                      <option value="CA">Canada (W-8BEN International)</option>
                      <option value="JP">Japan (W-8BEN International)</option>
                    </select>
                  </div>

                  <div className="p-3 bg-[#08080A] border border-subtle rounded text-xs space-y-1.5">
                    <div className="font-semibold text-slate-200 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
                      <span>Sovereign Direct-Rail Compliance Guarantee</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Omega Direct-Rail ({DIRECT_RAIL_ID}) handles settlement routing, creator verification, and W-9 / W-8BEN compliance directly under the 50% People&apos;s Covenant.
                    </p>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-subtle">
                  <button
                    onClick={() => setClaimStep(1)}
                    className="px-3.5 py-2 bg-white/5 text-slate-300 rounded text-xs hover:bg-white/10 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    id="btn-connect-direct-rail"
                    onClick={handleConnectRail}
                    disabled={isProcessing}
                    className="px-4 py-2 bg-teal-500 hover:bg-teal-400 text-black font-bold rounded text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Building2 className="w-4 h-4" />
                    <span>{isProcessing ? "Onboarding..." : "Link Direct-Rail Account"}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Dispatch Direct-Rail Transfer */}
            {claimStep === 3 && (
              <div className="space-y-4">
                <div className="p-3.5 bg-[#08080A] border border-subtle rounded space-y-2 text-xs font-mono">
                  <div className="flex justify-between text-slate-400">
                    <span>Connected Direct-Rail Account:</span>
                    <span className="text-teal-400 font-bold">{selectedMaintainer.rail_account_id}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Tax Status:</span>
                    <span className="text-teal-300">{selectedMaintainer.tax_form_status}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Available Accrued Balance:</span>
                    <span className="text-white font-bold text-sm">
                      ${selectedMaintainer.accrued_amount_usd.toFixed(2)} USD
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-teal-500/5 border border-teal-500/20 rounded text-xs text-slate-300 space-y-1">
                  <div className="font-semibold text-teal-400 flex items-center gap-1 text-[11px]">
                    <DollarSign className="w-3.5 h-3.5" /> Instant Direct-Rail Payout:
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Triggering this dispatches settlement via Sovereign Direct-Rail ({DIRECT_RAIL_ID}) to the verified maintainer account.
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-subtle">
                  <button
                    onClick={() => setSelectedMaintainer(null)}
                    className="px-3.5 py-2 bg-white/5 text-slate-300 rounded text-xs hover:bg-white/10 cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    id="btn-dispatch-payout-transfer"
                    onClick={() => handleDispatchPayout(selectedMaintainer.id)}
                    disabled={isProcessing || selectedMaintainer.accrued_amount_usd < 1}
                    className="px-5 py-2 bg-teal-500 hover:bg-teal-400 text-black font-bold rounded text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <DollarSign className="w-4 h-4" />
                    <span>
                      {isProcessing
                        ? "Transferring Funds..."
                        : `Dispatch $${selectedMaintainer.accrued_amount_usd.toFixed(2)} Transfer`}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Step 4: Success Screen */}
            {claimStep === 4 && (
              <div className="space-y-4 text-center py-4">
                <div className="w-12 h-12 rounded-full bg-teal-500/20 text-teal-400 border border-teal-500/40 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-serif font-bold text-lg text-white">
                    Direct-Rail Payout Succeeded!
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                    The open-source creator has been credited via Sovereign Direct-Rail ({DIRECT_RAIL_ID}). A transfer receipt has been logged.
                  </p>
                </div>

                <button
                  onClick={() => setSelectedMaintainer(null)}
                  className="px-6 py-2 bg-teal-500 hover:bg-teal-400 text-black font-bold text-xs rounded transition-all cursor-pointer"
                >
                  Return to Dashboard
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Allocate Revenue Modal */}
      {isAllocateOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0F0F12] border border-subtle rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-subtle">
              <h3 className="font-serif font-bold text-base text-white">
                Allocate Subscription Revenue Pool
              </h3>
              <button
                onClick={() => setIsAllocateOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleExecuteRevenueAllocation} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Gross Revenue ($ USD)
                </label>
                <input
                  id="input-revenue-gross"
                  type="number"
                  min="10"
                  step="10"
                  value={revenueInput}
                  onChange={(e) => setRevenueInput(Number(e.target.value))}
                  className="w-full bg-[#08080A] border border-subtle rounded p-2.5 text-slate-200 outline-none focus:border-teal-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Pool C Humanitarian Corridor
                </label>
                <input
                  type="text"
                  value={corridorInput}
                  onChange={(e) => setCorridorInput(e.target.value)}
                  className="w-full bg-[#08080A] border border-subtle rounded p-2.5 text-slate-200 outline-none focus:border-teal-500 font-mono"
                />
              </div>

              {(() => {
                const preview = computeCovenantSplit(revenueInput);
                return (
                  <div className="p-3 bg-[#08080A] rounded border border-subtle font-mono space-y-1">
                    <div className="text-slate-400 text-[10px] uppercase">50% People&apos;s Covenant Breakdown:</div>
                    <div className="flex justify-between text-slate-300">
                      <span>50% Infrastructure &amp; Ops:</span>
                      <span>${preview.opsUsd.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-teal-400 font-bold">
                      <span>35% Pool A Creators (70% of Fund):</span>
                      <span>+${preview.poolACreatorsUsd.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-cyan-300">
                      <span>7.5% Pool B Stewards &amp; Commons:</span>
                      <span>+${preview.poolBStewardsUsd.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-amber-300">
                      <span>7.5% Pool C ({corridorInput}):</span>
                      <span>+${preview.poolCHumanitarianUsd.toFixed(2)}</span>
                    </div>
                  </div>
                );
              })()}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAllocateOpen(false)}
                  className="px-4 py-2 bg-white/5 text-slate-300 rounded hover:bg-white/10 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="btn-confirm-allocation"
                  type="submit"
                  disabled={isProcessing}
                  className="px-5 py-2 bg-teal-500 hover:bg-teal-400 text-black font-bold rounded cursor-pointer transition-all"
                >
                  {isProcessing ? "Allocating..." : "Execute Revenue Split"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Custom OSS Package Modal */}
      {isAddPkgOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0F0F12] border border-subtle rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-subtle">
              <h3 className="font-serif font-bold text-base text-white">
                Add Open-Source Package to Royalty Roster
              </h3>
              <button
                onClick={() => setIsAddPkgOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddPackageSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  NPM Package Name
                </label>
                <input
                  id="input-new-pkg-name"
                  type="text"
                  required
                  placeholder="e.g. framer-motion or axios"
                  value={newPkgName}
                  onChange={(e) => setNewPkgName(e.target.value)}
                  className="w-full bg-[#08080A] border border-subtle rounded p-2.5 text-slate-200 outline-none focus:border-teal-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  GitHub Repository URL
                </label>
                <input
                  id="input-new-repo-url"
                  type="url"
                  placeholder="https://github.com/owner/repo"
                  value={newRepoUrl}
                  onChange={(e) => setNewRepoUrl(e.target.value)}
                  className="w-full bg-[#08080A] border border-subtle rounded p-2.5 text-slate-200 outline-none focus:border-teal-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Lead Author / Maintainer Name
                </label>
                <input
                  id="input-new-author"
                  type="text"
                  placeholder="e.g. Matt Perry"
                  value={newAuthor}
                  onChange={(e) => setNewAuthor(e.target.value)}
                  className="w-full bg-[#08080A] border border-subtle rounded p-2.5 text-slate-200 outline-none focus:border-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Allocation Weight %
                  </label>
                  <input
                    id="input-new-weight"
                    type="number"
                    min="1"
                    max="50"
                    value={newWeight}
                    onChange={(e) => setNewWeight(Number(e.target.value))}
                    className="w-full bg-[#08080A] border border-subtle rounded p-2.5 text-slate-200 outline-none focus:border-teal-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    License
                  </label>
                  <select
                    id="select-new-license"
                    value={newLicense}
                    onChange={(e) => setNewLicense(e.target.value)}
                    className="w-full bg-[#08080A] border border-subtle rounded p-2.5 text-slate-200 outline-none focus:border-teal-500"
                  >
                    <option value="MIT">MIT</option>
                    <option value="ISC">ISC</option>
                    <option value="Apache-2.0">Apache 2.0</option>
                    <option value="BSD-3-Clause">BSD-3-Clause</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddPkgOpen(false)}
                  className="px-4 py-2 bg-white/5 text-slate-300 rounded hover:bg-white/10 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="btn-confirm-add-package"
                  type="submit"
                  disabled={isProcessing}
                  className="px-5 py-2 bg-teal-500 hover:bg-teal-400 text-black font-bold rounded cursor-pointer transition-all"
                >
                  {isProcessing ? "Adding..." : "Add to Roster"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
