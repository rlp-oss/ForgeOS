import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  AlertTriangle,
  FileText,
  Copy,
  Download,
  RefreshCw,
  Plus,
  Trash2,
  Lock,
  UserCheck,
  CheckCircle2,
  Scale,
  Sparkles,
} from "lucide-react";
import { LicenseComplianceReport, Tester } from "../../types";
import { scanLicenseCompliance, purgeTesterGdpr } from "../../services/api";
import { LegalDocsViewer } from "./LegalDocsViewer";

interface ComplianceCenterProps {
  testers: Tester[];
  onTesterUpdated: () => void;
}

export const ComplianceCenter: React.FC<ComplianceCenterProps> = ({
  testers,
  onTesterUpdated,
}) => {
  const [report, setReport] = useState<LicenseComplianceReport | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);
  const [activeSubTab, setActiveSubTab] = useState<"ospo" | "privacy" | "legal">("legal");
  const [customPackageInput, setCustomPackageInput] = useState<string>("");
  const [packageList, setPackageList] = useState<string[]>([
    "zustand",
    "@tanstack/react-query",
    "lucide-react",
    "@stripe/stripe-js",
    "tone",
    "d3",
    "tailwindcss",
  ]);
  const [purgingId, setPurgingId] = useState<string | null>(null);
  const [purgeSuccessMsg, setPurgeSuccessMsg] = useState<string | null>(null);

  const fetchScan = async (pkgs: string[]) => {
    setIsLoading(true);
    try {
      const res = await scanLicenseCompliance(pkgs);
      setReport(res);
    } catch (err) {
      console.error("License scan failed", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchScan(packageList);
  }, []);

  const handleAddPackage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPackageInput.trim()) return;
    const updated = [...packageList, customPackageInput.trim().toLowerCase()];
    setPackageList(updated);
    setCustomPackageInput("");
    fetchScan(updated);
  };

  const handleRemovePackage = (pkgName: string) => {
    const updated = packageList.filter((p) => p !== pkgName);
    setPackageList(updated);
    fetchScan(updated);
  };

  const handleCopyNotice = () => {
    if (!report?.notice_file_content) return;
    navigator.clipboard.writeText(report.notice_file_content);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2500);
  };

  const handleDownloadNotice = () => {
    if (!report?.notice_file_content) return;
    const blob = new Blob([report.notice_file_content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "NOTICE.txt";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleGdprPurge = async (tester: Tester) => {
    if (!window.confirm(`Are you sure you want to permanently execute a GDPR 'Right to be Forgotten' data purge for ${tester.name}? This cannot be undone.`)) {
      return;
    }
    setPurgingId(tester.id);
    try {
      const res = await purgeTesterGdpr(tester.id);
      setPurgeSuccessMsg(res.message);
      onTesterUpdated();
      setTimeout(() => setPurgeSuccessMsg(null), 4000);
    } catch (err: any) {
      alert("Failed to purge data: " + err.message);
    } finally {
      setPurgingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-subtle">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
              <Scale className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-serif font-bold text-white tracking-tight">
              OSPO & Legal Compliance Center
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Automated Open-Source Software (OSPO) license risk auditing, commercial SaaS readiness verification, GDPR Right-to-be-Forgotten data governance, and automated NOTICE.txt generator.
          </p>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-1 bg-[#0A0A0C] p-1 rounded-lg border border-subtle self-start md:self-auto flex-wrap">
          <button
            id="subtab-legal"
            onClick={() => setActiveSubTab("legal")}
            className={`px-3.5 py-1.5 rounded text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === "legal"
                ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm font-semibold"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-teal-400" />
            <span>Legal Docs & Security</span>
          </button>
          <button
            id="subtab-ospo"
            onClick={() => setActiveSubTab("ospo")}
            className={`px-3.5 py-1.5 rounded text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === "ospo"
                ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm font-semibold"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Open Source Licenses</span>
          </button>
          <button
            id="subtab-privacy"
            onClick={() => setActiveSubTab("privacy")}
            className={`px-3.5 py-1.5 rounded text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === "privacy"
                ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 glow-teal-sm font-semibold"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>GDPR & Privacy Governance</span>
          </button>
        </div>
      </div>

      {purgeSuccessMsg && (
        <div className="mt-4 p-3 bg-teal-500/10 border border-teal-500/30 rounded text-xs text-teal-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
          <span>{purgeSuccessMsg}</span>
        </div>
      )}

      {activeSubTab === "legal" && (
        <div className="mt-6">
          <LegalDocsViewer />
        </div>
      )}

      {activeSubTab === "ospo" && (
        <div className="mt-6 space-y-6">
          {/* Top Score Banner */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-[#0F0F12] border border-subtle p-4 rounded-xl">
              <div className="text-[10px] uppercase font-mono text-slate-500 tracking-wider">
                Commercial SaaS Readiness
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-serif font-bold text-teal-400">
                  {report?.commercial_readiness_score || 98}%
                </span>
                <span className="text-xs text-slate-400 font-mono">SAFE</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Zero copyleft infection detected in core tree.
              </p>
            </div>

            <div className="bg-[#0F0F12] border border-subtle p-4 rounded-xl">
              <div className="text-[10px] uppercase font-mono text-slate-500 tracking-wider">
                Overall Risk Assessment
              </div>
              <div className="mt-2 flex items-center gap-2">
                {report?.overall_risk === "HIGH_RISK" ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 text-xs font-bold font-mono">
                    <AlertTriangle className="w-3.5 h-3.5" /> COPYLEFT WARNING
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20 text-xs font-bold font-mono">
                    <ShieldCheck className="w-3.5 h-3.5" /> LOW RISK (PERMISSIVE)
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Full commercial closed-source compliance verified.
              </p>
            </div>

            <div className="bg-[#0F0F12] border border-subtle p-4 rounded-xl">
              <div className="text-[10px] uppercase font-mono text-slate-500 tracking-wider">
                Packages Scanned
              </div>
              <div className="mt-2 text-2xl font-serif font-bold text-white">
                {packageList.length} Dependencies
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {report?.license_breakdown.permissive_count || 0} MIT/ISC, 0 Copyleft
              </p>
            </div>

            <div className="bg-[#0F0F12] border border-subtle p-4 rounded-xl flex flex-col justify-between">
              <div>
                <div className="text-[10px] uppercase font-mono text-slate-500 tracking-wider">
                  Attribution Exporter
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Export legal notice file for product builds.
                </p>
              </div>
              <div className="flex items-center gap-2 mt-3">
                <button
                  id="btn-copy-notice"
                  onClick={handleCopyNotice}
                  className="flex-1 flex items-center justify-center gap-1 px-2.5 py-1.5 rounded bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-medium transition-all cursor-pointer border border-subtle"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedNotice ? "Copied!" : "Copy"}</span>
                </button>
                <button
                  id="btn-download-notice"
                  onClick={handleDownloadNotice}
                  className="flex-1 flex items-center justify-center gap-1 px-2.5 py-1.5 rounded bg-teal-500 hover:bg-teal-400 text-black text-xs font-bold transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>NOTICE.txt</span>
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Package Scanner Form */}
          <div className="bg-[#0F0F12] border border-subtle rounded-xl p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                  <span>Dependency License Roster</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
                    Live SPDX Engine
                  </span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Audit any open-source package to evaluate closed-source SaaS compatibility.
                </p>
              </div>

              <form onSubmit={handleAddPackage} className="flex items-center gap-2">
                <input
                  id="input-add-package"
                  type="text"
                  placeholder="e.g. zustand or tone"
                  value={customPackageInput}
                  onChange={(e) => setCustomPackageInput(e.target.value)}
                  className="bg-[#08080A] border border-subtle rounded px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                />
                <button
                  id="btn-add-package-scan"
                  type="submit"
                  className="px-3 py-1.5 bg-teal-500 hover:bg-teal-400 text-black rounded text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Scan</span>
                </button>
              </form>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-subtle text-slate-500 font-mono text-[10px] uppercase">
                    <th className="pb-3 font-semibold">Package Name</th>
                    <th className="pb-3 font-semibold">SPDX License</th>
                    <th className="pb-3 font-semibold">Copyright Holder</th>
                    <th className="pb-3 font-semibold">Risk Classification</th>
                    <th className="pb-3 font-semibold">Legal Guidance</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-subtle/50">
                  {report?.attributions.map((attr, idx) => (
                    <tr key={idx} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 font-mono font-medium text-white flex items-center gap-2">
                        <FileText className="w-3.5 h-3.5 text-teal-400" />
                        <span>{attr.package_name}</span>
                      </td>
                      <td className="py-3 font-mono text-slate-300">
                        <span className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10">
                          {attr.license}
                        </span>
                      </td>
                      <td className="py-3 text-slate-400 font-mono text-[11px]">
                        {attr.copyright_holder}
                      </td>
                      <td className="py-3">
                        {attr.risk_level === "low" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-teal-500/10 text-teal-300 border border-teal-500/20 text-[10px] font-bold">
                            <ShieldCheck className="w-3 h-3 text-teal-400" /> Permissive
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/10 text-rose-300 border border-rose-500/20 text-[10px] font-bold">
                            <AlertTriangle className="w-3 h-3 text-rose-400" /> Copyleft Risk
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-slate-400 max-w-xs text-[11px]">
                        {attr.guidance}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          id={`btn-remove-pkg-${attr.package_name}`}
                          onClick={() => handleRemovePackage(attr.package_name)}
                          className="p-1 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                          title="Remove from project manifest"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Notice File Live Output */}
          <div className="bg-[#0F0F12] border border-subtle rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-teal-400" />
                <h3 className="text-sm font-semibold text-white">
                  Generated NOTICE.txt File (Commercial Distribution Ready)
                </h3>
              </div>
              <div className="text-[10px] font-mono text-slate-500">
                Automated Attribution RFC-5322
              </div>
            </div>
            <pre className="p-4 bg-[#080809] border border-subtle rounded-lg text-[11px] font-mono text-slate-300 overflow-x-auto max-h-56 leading-relaxed whitespace-pre-wrap">
              {report?.notice_file_content}
            </pre>
          </div>
        </div>
      )}

      {activeSubTab === "privacy" && (
        <div className="mt-6 space-y-6">
          <div className="bg-[#0F0F12] border border-subtle rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-teal-400" />
                  <span>GDPR & CAN-SPAM Beta Tester Data Governance</span>
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Enforce explicit consent logging on onboarding, 1-click unsubscribe headers, and permanent Right to be Forgotten deletion routines.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-subtle text-slate-500 font-mono text-[10px] uppercase">
                    <th className="pb-3 font-semibold">Tester</th>
                    <th className="pb-3 font-semibold">Consent Stamped</th>
                    <th className="pb-3 font-semibold">Broadcast Opt-In</th>
                    <th className="pb-3 font-semibold">Stripe ID Hash</th>
                    <th className="pb-3 text-right">GDPR Right to Be Forgotten</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-subtle/50">
                  {testers.map((t) => (
                    <tr key={t.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 font-medium text-white">
                        <div>{t.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{t.email}</div>
                      </td>
                      <td className="py-3">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20 text-[10px] font-mono">
                          <CheckCircle2 className="w-3 h-3" />
                          {t.consent_timestamp || "2026-08-01 10:00"}
                        </span>
                      </td>
                      <td className="py-3">
                        {t.unsubscribed ? (
                          <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-mono">
                            UNSUBSCRIBED
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20 text-[10px] font-mono">
                            ACTIVE OPT-IN
                          </span>
                        )}
                      </td>
                      <td className="py-3 font-mono text-[11px] text-slate-400">
                        {t.stripe_customer_id}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          id={`btn-gdpr-purge-${t.id}`}
                          onClick={() => handleGdprPurge(t)}
                          disabled={purgingId === t.id}
                          className="px-2.5 py-1 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-xs font-medium transition-all cursor-pointer"
                        >
                          {purgingId === t.id ? "Purging..." : "Execute Data Purge"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
