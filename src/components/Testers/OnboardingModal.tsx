import React, { useState } from "react";
import { onboardTester } from "../../services/api";
import { saveContributorToFirestore } from "../../services/firebase";
import { Tester, ContributorRole } from "../../types";
import { CONTRIBUTOR_ROLES, DEFAULT_CORRIDOR } from "../../utils/omega";
import {
  UserPlus,
  Mail,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Layers,
  Send,
  Sparkles,
  Key,
  Shield,
} from "lucide-react";

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTesterAdded: (tester: Tester) => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  onClose,
  onTesterAdded,
}) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [contributorRole, setContributorRole] = useState<ContributorRole>("Developer");
  const [selectedApps, setSelectedApps] = useState<string[]>(["ShareShop Pro"]);
  const [initialTier, setInitialTier] = useState<"trialing" | "active" | "past_due">("trialing");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ message: string; email_dispatched: any } | null>(null);

  if (!isOpen) return null;

  const toggleApp = (appName: string) => {
    setSelectedApps((prev) =>
      prev.includes(appName) ? prev.filter((a) => a !== appName) : [...prev, appName]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setError("Name and Email are required.");
      return;
    }
    if (selectedApps.length === 0) {
      setError("Please select at least one app for access.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await onboardTester({
        name: name.trim(),
        email: email.trim(),
        app_access_list: selectedApps,
        initial_tier: initialTier,
        notes: notes.trim(),
        contributor_role: contributorRole,
        corridor: DEFAULT_CORRIDOR,
      });

      if (res.success) {
        saveContributorToFirestore(res.tester).catch((e) => console.warn("Firestore contributors sync skipped:", e));
        setSuccessInfo({
          message: res.message,
          email_dispatched: res.email_dispatched,
        });
        onTesterAdded(res.tester);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || "Failed to register contributor");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setName("");
    setEmail("");
    setSelectedApps(["ShareShop Pro"]);
    setNotes("");
    setError(null);
    setSuccessInfo(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-3xl w-full p-6 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Register Omega Contributor</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 font-mono">
                  contributors / {contributorRole}
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Registers contributor via Omega Hub (/api/v1/register-contributor) and provisions cohort credentials.
              </p>
            </div>
          </div>
          <button
            onClick={resetAndClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg text-lg cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {error && (
            <div className="p-3 rounded-xl bg-red-950/50 border border-red-800 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successInfo ? (
            <div className="p-6 bg-slate-950 border border-emerald-500/40 rounded-2xl text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-lg font-bold text-white">Tester Successfully Onboarded!</h4>
              <p className="text-xs text-slate-300 max-w-md mx-auto">{successInfo.message}</p>

              {/* Email payload preview */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-left font-mono text-xs text-slate-300 space-y-2 max-w-xl mx-auto">
                <div className="flex justify-between text-slate-400 border-b border-slate-800 pb-2">
                  <span className="flex items-center gap-1.5 text-teal-400">
                    <Mail className="w-3.5 h-3.5" /> Omega Contributor Welcome
                  </span>
                  <span>{successInfo.email_dispatched.variables.contributor_id}</span>
                </div>
                <div>
                  <span className="text-slate-500">To: </span>
                  <span className="text-slate-200">{successInfo.email_dispatched.to}</span>
                </div>
                <div>
                  <span className="text-slate-500">Subject: </span>
                  <span className="text-emerald-400">{successInfo.email_dispatched.subject}</span>
                </div>
                <div>
                  <span className="text-slate-500">Apps &amp; Role: </span>
                  <span className="text-teal-300">
                    {successInfo.email_dispatched.variables.apps.join(", ")} ({successInfo.email_dispatched.variables.contributor_role})
                  </span>
                </div>
                <div className="pt-2 text-[11px] text-slate-400">
                  <span className="text-slate-500">Corridor: </span>
                  <span className="text-cyan-400 truncate block">
                    {successInfo.email_dispatched.variables.corridor}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex justify-center gap-3">
                <button
                  onClick={resetAndClose}
                  className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-5 py-2.5 rounded-xl cursor-pointer shadow-md shadow-blue-600/20"
                >
                  Done & View Dashboard
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Form Side */}
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Tester Full Name *
                  </label>
                  <input
                    id="tester-name-input"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Jordan Miller"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl px-3.5 py-2 text-xs text-slate-200 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Email Address *
                  </label>
                  <input
                    id="tester-email-input"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jordan.miller@company.io"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl px-3.5 py-2 text-xs text-slate-200 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    App Access Permissions *
                  </label>
                  <div className="space-y-2">
                    {[
                      { name: "ShareShop Pro", desc: "Social Commerce & Sandbox Checkout" },
                      { name: "Lyria Studio", desc: "Neural Audio DAW & Synth Sandbox" },
                      { name: "ForgeOS Core", desc: "Autonomous App Generation Engine" },
                    ].map((app) => (
                      <label
                        key={app.name}
                        className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition-all cursor-pointer ${
                          selectedApps.includes(app.name)
                            ? "bg-blue-950/30 border-blue-600/60"
                            : "bg-slate-950/60 border-slate-800 hover:border-slate-700"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selectedApps.includes(app.name)}
                          onChange={() => toggleApp(app.name)}
                          className="mt-0.5 accent-blue-600 cursor-pointer"
                        />
                        <div>
                          <div className="text-xs font-bold text-white">{app.name}</div>
                          <div className="text-[11px] text-slate-400">{app.desc}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Contributor Role (Omega Hub)
                    </label>
                    <select
                      value={contributorRole}
                      onChange={(e) => setContributorRole(e.target.value as ContributorRole)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-200 outline-none focus:border-teal-500"
                    >
                      {CONTRIBUTOR_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Initial Direct-Rail Status
                    </label>
                    <select
                      value={initialTier}
                      onChange={(e) => setInitialTier(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-200 outline-none focus:border-teal-500"
                    >
                      <option value="trialing">Trialing (14-Day Cohort Window)</option>
                      <option value="active">Active (Covenant Tier)</option>
                      <option value="past_due">Past Due (Settlement Pending)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Cohort Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. VIP Enterprise beta tester, testing checkout latency"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-200 outline-none"
                  />
                </div>
              </form>

              {/* Live Welcome Email Template Preview */}
              <div className="space-y-2 flex flex-col">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-blue-400" />
                  <span>Welcome Email Live Preview</span>
                </span>

                <div className="flex-1 bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs font-sans text-slate-300 flex flex-col justify-between shadow-inner">
                  <div className="space-y-3">
                    <div className="border-b border-slate-800 pb-2">
                      <div className="text-[10px] text-slate-500 font-mono">FROM: noreply@forgeos.dev</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        TO: {email || "tester@example.com"}
                      </div>
                      <div className="text-xs font-bold text-slate-100 mt-1">
                        Welcome to Beta Access: {selectedApps.join(", ") || "ShareShop Pro"}
                      </div>
                    </div>

                    <p className="text-slate-300 leading-relaxed text-xs">
                      Hi <strong className="text-white">{name || "Beta Tester"}</strong>,
                    </p>

                    <p className="text-slate-400 text-xs leading-relaxed">
                      You have been granted exclusive access to test our newest builds of{" "}
                      <span className="text-blue-400 font-semibold">
                        {selectedApps.join(" & ") || "our suite"}
                      </span>
                      .
                    </p>

                    <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-200 flex items-center gap-1">
                        <Key className="w-3 h-3 text-amber-400" /> Contributor Cohort Credentials:
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        Role &amp; Tier: <span className="text-emerald-400">{contributorRole} / {initialTier}</span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        Contributor Collection: <span className="text-cyan-400">contributors</span>
                      </div>
                    </div>

                    <div className="p-2.5 bg-blue-950/30 border border-blue-900/40 rounded-lg text-[11px] text-blue-300">
                      Please report UX feedback or bugs using the in-app Feedback Portal.
                    </div>
                  </div>

                  <div className="pt-3 text-[10px] text-slate-500 text-center border-t border-slate-800/80">
                    Relayed to Omega Hub /api/v1/register-contributor &amp; Firestore contributors collection
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {!successInfo && (
          <div className="pt-4 border-t border-slate-800 flex justify-between items-center">
            <span className="text-[11px] text-slate-500 font-mono">
              Omega Protocol v3.0.0-cleanroom • Rail: canada-rtr
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={resetAndClose}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="btn-submit-onboard-tester"
                onClick={handleSubmit}
                disabled={isSubmitting || !name.trim() || !email.trim()}
                className="px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md shadow-blue-600/20 cursor-pointer"
              >
                {isSubmitting ? (
                  <span>Dispatching Welcome Email...</span>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Onboard & Send Welcome Email</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
