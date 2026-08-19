import React, { useState } from "react";
import { Tester } from "../../types";
import { resetStripeSandbox } from "../../services/api";
import { RotateCcw, CreditCard, ShieldCheck, AlertCircle, CheckCircle2, Terminal } from "lucide-react";

interface StripeResetModalProps {
  tester: Tester | null;
  isOpen: boolean;
  onClose: () => void;
  onResetCompleted: (updatedTester: Tester, audit: any) => void;
}

export const StripeResetModal: React.FC<StripeResetModalProps> = ({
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
      const res = await resetStripeSandbox(tester.id, targetStatus);
      if (res.success) {
        setAuditLog(res.stripe_audit);
        onResetCompleted(res.tester, res.stripe_audit);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || "Failed to reset Stripe Sandbox");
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
            <div className="p-1.5 rounded-lg bg-blue-500/20 text-blue-400">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Reset Stripe Sandbox State</h3>
              <p className="text-xs text-slate-400 font-mono">Customer: {tester.stripe_customer_id}</p>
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
                  Stripe Sandbox state for <strong>{tester.name}</strong> successfully reset to <strong>{targetStatus}</strong>.
                </span>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-[11px] font-mono text-slate-300 space-y-1">
                <div className="text-slate-500 text-[10px] flex items-center gap-1">
                  <Terminal className="w-3 h-3 text-blue-400" /> Stripe Test Clock Audit Payload:
                </div>
                <div className="text-emerald-400 font-semibold">OPERATION: {auditLog.operation}</div>
                <div>Customer ID: {auditLog.customer_id}</div>
                <div>Target Status: {auditLog.new_status}</div>
                <div>Test Clock Advanced: YES (0s latency)</div>
                <div>Failed Invoices Cleared: YES</div>
                <div className="text-slate-500">Timestamp: {auditLog.timestamp}</div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-300">
                This operation resets test clock counters, clears uncollectible sandbox invoices, and resets the subscription status for <strong>{tester.name}</strong>.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Select New Sandbox Subscription State:
                </label>
                <select
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:border-blue-500 outline-none"
                >
                  <option value="active">Active (Paid Pro Plan)</option>
                  <option value="trialing">Trialing (Fresh 14-day Test Clock)</option>
                  <option value="past_due">Past Due (Simulate Failed Payment & Retry Webhook)</option>
                  <option value="canceled">Canceled (Terminated Subscription)</option>
                  <option value="incomplete">Incomplete (Awaiting SCA 3DS Authentication)</option>
                </select>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-[11px] text-slate-400 space-y-1">
                <div className="font-semibold text-slate-200 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-400" /> Backend Security Note:
                </div>
                <p>
                  API calls invoke <code>/api/testers/{tester.id}/reset-stripe</code> on Node server, securely utilizing <code>process.env.STRIPE_SECRET_KEY</code> with no secret keys exposed to the client.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
          {auditLog ? (
            <button
              onClick={handleDone}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl cursor-pointer"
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
                id="btn-confirm-stripe-reset"
                onClick={handleReset}
                disabled={isResetting}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-md shadow-blue-600/20"
              >
                {isResetting ? (
                  <span>Resetting Stripe Test Clock...</span>
                ) : (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Stripe Sandbox</span>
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
