import React, { useState } from "react";
import { BroadcastMessage, Tester } from "../../types";
import { sendBroadcast } from "../../services/api";
import {
  Radio,
  Send,
  Users,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Layers,
  Clock,
  Mail,
  Zap,
  Tag,
} from "lucide-react";

interface BroadcastCenterProps {
  testers: Tester[];
  broadcasts: BroadcastMessage[];
  onBroadcastSent: (broadcast: BroadcastMessage) => void;
}

const TEMPLATE_PRESETS = [
  {
    title: "Feature Update Drop",
    targetApp: "ShareShop Pro",
    subject: "ShareShop Pro v2.5 Beta: Stripe Payment Element & Cart Hydration",
    priority: "Feature Update" as const,
    content:
      "Hi Testers! We just released a major update to ShareShop Pro. You can now test instant 1-click tokenized checkout via Stripe Elements and test persistent cart state across browser sessions. Please test with cards 4242 and report any edge cases in the Feedback Portal!",
  },
  {
    title: "Urgent Test Clock Reset",
    targetApp: "Lyria Studio",
    subject: "Lyria Studio: 48kHz WebAudio Stem Synthesis Beta Live",
    priority: "Urgent" as const,
    content:
      "Attention Audio Testers: New WebAudio neural synthesizer modules and stem separation filters are ready for load testing in Lyria Studio. Try triggering chord presets and export high-resolution stems. We want to test latency on various browser audio drivers.",
  },
  {
    title: "Stripe Sandbox Billing Notice",
    targetApp: "All Apps",
    subject: "Beta Sandbox Alert: Simulated Dunning & Retry Webhooks",
    priority: "Sandbox Notice" as const,
    content:
      "Notice for all active beta cohorts: We are simulating Stripe invoice renewal retries and 3DS authentication. If your account shows Past Due in the console, you can test our automated email recovery flow or click 'Reset Stripe Sandbox' to refresh.",
  },
];

export const BroadcastCenter: React.FC<BroadcastCenterProps> = ({
  testers,
  broadcasts,
  onBroadcastSent,
}) => {
  const [targetApp, setTargetApp] = useState<string>("All Apps");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [priority, setPriority] = useState<"Normal" | "Urgent" | "Feature Update" | "Sandbox Notice">("Normal");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Dynamic recipient calculation
  const targetTesters =
    targetApp === "All Apps"
      ? testers
      : testers.filter((t) => t.app_access_list.includes(targetApp));

  const handleApplyPreset = (preset: typeof TEMPLATE_PRESETS[0]) => {
    setTargetApp(preset.targetApp);
    setSubject(preset.subject);
    setContent(preset.content);
    setPriority(preset.priority);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !content.trim()) {
      setError("Subject and Message content are required.");
      return;
    }

    setIsSending(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await sendBroadcast({
        target_app: targetApp,
        subject: subject.trim(),
        content: content.trim(),
        priority,
      });

      if (res.success) {
        onBroadcastSent(res.broadcast);
        setSuccessMessage(res.message);
        setSubject("");
        setContent("");
        setTimeout(() => setSuccessMessage(null), 5000);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || "Failed to dispatch broadcast");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Radio className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-white">Targeted Broadcast Communication Hub</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Dispatch announcements, beta update notes, and Stripe Sandbox testing instructions to all testers currently assigned to a specific app.
          </p>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono text-slate-300">
          <Users className="w-4 h-4 text-blue-400" />
          <span>Audience: </span>
          <strong className="text-white">{targetTesters.length} Testers</strong>
        </div>
      </div>

      {/* Main Composer & History Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Broadcast Composer */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Send className="w-3.5 h-3.5 text-blue-400" />
                <span>Compose Message</span>
              </span>

              {/* Template Presets */}
              <div className="flex items-center gap-1">
                <span className="text-[11px] text-slate-500 font-semibold mr-1">Presets:</span>
                {TEMPLATE_PRESETS.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleApplyPreset(p)}
                    className="text-[10px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    {p.title}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-950/50 border border-red-800 text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {successMessage && (
              <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{successMessage}</span>
              </div>
            )}

            <form onSubmit={handleSend} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Target Application Audience *
                  </label>
                  <select
                    id="broadcast-target-app"
                    value={targetApp}
                    onChange={(e) => setTargetApp(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:border-blue-500 outline-none"
                  >
                    <option value="All Apps">All Apps (Global Broadcast)</option>
                    <option value="ShareShop Pro">ShareShop Pro Testers Only</option>
                    <option value="Lyria Studio">Lyria Studio Testers Only</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Broadcast Priority Tag
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:border-blue-500 outline-none"
                  >
                    <option value="Normal">Normal Announcement</option>
                    <option value="Feature Update">Feature Update Drop</option>
                    <option value="Urgent">Urgent Beta Alert</option>
                    <option value="Sandbox Notice">Stripe Sandbox Notice</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Subject Line *
                </label>
                <input
                  id="broadcast-subject-input"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. ShareShop Pro v2.5 Beta: Stripe 3DS & Live Inventory Ready"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:border-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Broadcast Message Content (Markdown Supported) *
                </label>
                <textarea
                  id="broadcast-content-input"
                  required
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write clear instructions for beta testers..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 focus:border-blue-500 outline-none font-sans"
                />
              </div>

              {/* Audience Preview Box */}
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                <div className="text-slate-400">
                  <span>Recipients: </span>
                  <span className="text-slate-200 font-semibold">
                    {targetTesters.length} testers assigned to {targetApp}
                  </span>
                </div>
                <div className="flex -space-x-1.5 overflow-hidden">
                  {targetTesters.slice(0, 4).map((t) => (
                    <div
                      key={t.id}
                      title={t.email}
                      className="w-6 h-6 rounded-full bg-blue-600 border-2 border-slate-900 text-[10px] font-bold text-white flex items-center justify-center"
                    >
                      {t.name.charAt(0)}
                    </div>
                  ))}
                  {targetTesters.length > 4 && (
                    <div className="w-6 h-6 rounded-full bg-slate-700 border-2 border-slate-900 text-[10px] font-bold text-slate-300 flex items-center justify-center">
                      +{targetTesters.length - 4}
                    </div>
                  )}
                </div>
              </div>

              <button
                id="btn-dispatch-broadcast"
                type="submit"
                disabled={isSending || targetTesters.length === 0}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 cursor-pointer"
              >
                {isSending ? (
                  <span>Dispatching to {targetTesters.length} Testers...</span>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Send Broadcast to {targetTesters.length} Testers</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Broadcast History */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col h-full max-h-[580px]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-400" />
                <span>Broadcast Dispatch Log</span>
              </span>
              <span className="text-xs text-slate-500 font-mono">{broadcasts.length} Messages</span>
            </div>

            <div className="mt-3 space-y-3 flex-1 overflow-y-auto pr-1">
              {broadcasts.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-xs">
                  No broadcasts dispatched yet.
                </div>
              ) : (
                broadcasts.map((bc) => (
                  <div
                    key={bc.id}
                    className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-xl space-y-2 hover:border-slate-700 transition-colors"
                  >
                    <div className="flex items-center justify-between flex-wrap gap-1">
                      <span
                        className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md ${
                          bc.priority === "Urgent"
                            ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                            : bc.priority === "Feature Update"
                            ? "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                            : "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                        }`}
                      >
                        {bc.priority}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">{bc.sent_at}</span>
                    </div>

                    <h4 className="text-xs font-bold text-slate-100">{bc.subject}</h4>
                    <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">{bc.content}</p>

                    <div className="flex items-center justify-between text-[10px] text-slate-500 pt-2 border-t border-slate-800/80 font-mono">
                      <span>App: {bc.target_app}</span>
                      <span className="text-emerald-400">
                        ✓ {bc.recipients_count} Testers Delivered
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
