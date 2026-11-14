import React, { useState } from "react";
import { Tester } from "../../types";
import { resetContributorSession } from "../../services/api";
import { RotateCcw, ShieldCheck, AlertCircle, CheckCircle2, Terminal } from "lucide-react";

interface ContributorResetModalProps {
  tester: Tester | null;
  isOpen: boolean;
  onClose: () => void;
  onResetCompleted: (updatedTester: Tester, audit: any) => void;
}

export const ContributorResetModal: React.FC<ContributorResetModalProps> = ({
  tester,
  isOpen,
  onClose,
  onResetCompleted,
}) => {
  const [targetStatus, setTargetStatus] = useState<
    "active" | "trialing" | "past_due" | "canceled" | "incomplete"
  >("active");
  const [isResetting, setIsResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [auditLog, setAuditLog] = useState<any | null>(null);

  if (!isOpen || !tester) return null;

  const handleReset = async () => {
    setIsResetting(true);
    setError(null);
    try {
      const res = await resetContributorSession(tester.id, targetStatus);
      if (res.success) {
        setAuditLog(res.reset_audit);
        onResetCompleted(res.tester, res.reset_audit);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || "Failed to reset contributor session");
    } finally {
      setIsResetting(false);
    }
  };

  const handleDone = () => {
    setAuditLog(null);
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-teal-500/20 text-teal-400">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Reset Omega Contributor Session</h3>
              <p className="text-xs text-slate-400 font-mono">
                Contributor: {tester.omega_contributor_id} ({tester.contributor_role || "Developer"})
              </p>
            </div>
          </div>
          <button onClick={handleDone} className="text-slate-400 hover:text-white cursor-pointer">
            ✕
          </button>
        </div>

        <div className="py-4 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-950/50 border border-red-800 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {auditLog ? (
            <div className="space-y-3">
              <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-xl text-xs text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  Omega contributor session for <strong>{tester.name}</strong> successfully reset to <strong>{targetStatus}</strong>.
                </span>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-[11px] font-mono text-slate-300 space-y-1">
                <div className="text-slate-500 text-[10px] flex items-center gap-1">
                  <Terminal className="w-3 h-3 text-teal-400" /> Omega Contributor Reset Audit:
                </div>
                <div className="text-emerald-400 font-semibold">OPERATION: {auditLog.operation}</div>
                <div>Contributor ID: {auditLog.contributor_id}</div>
                <div>Target Status: {auditLog.new_status}</div>
                <div>Rail: {auditLog.rail}</div>
                <div>Hub Sync: {auditLog.remote_sync}</div>
                <div className="text-slate-500">Timestamp: {auditLog.timestamp}</div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-300">
                Dispatches a contributor session reset via <code>/api/omega/contributors/:id/reset</code> for <strong>{tester.name}</strong> and logs a verified ledger entry.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Select Target Contributor Session State:
                </label>
                <select
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:border-teal-500 outline-none"
                >
                  <option value="active">Active (Verified Covenant Tier)</option>
                  <option value="trialing">Trialing (14-Day Cohort Window)</option>
                  <option value="past_due">Past Due (Pending Direct-Rail Settlement)</option>
                  <option value="canceled">Canceled (Deactivated Session)</option>
                  <option value="incomplete">Incomplete (Awaiting Hub Verification)</option>
                </select>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-[11px] text-slate-400 space-y-1">
                <div className="font-semibold text-slate-200 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-400" /> Sovereign Hub Delegation:
                </div>
                <p>
                  Requests route through server-side Omega Hub resolvers (<code>OMEGA_APP_URL</code>) with zero client-side secrets.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
          {auditLog ? (
            <button
              onClick={handleDone}
              className="px-5 py-2 bg-teal-500 hover:bg-teal-400 text-black text-xs font-bold rounded-xl cursor-pointer"
            >
              Done
            </button>
          ) : (
            <>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="btn-confirm-contributor-reset"
                onClick={handleReset}
                disabled={isResetting}
                className="px-5 py-2 bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-black text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                {isResetting ? (
                  <span>Resetting Omega Session...</span>
                ) : (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Contributor Session</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
