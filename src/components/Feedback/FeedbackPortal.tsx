import React, { useState } from "react";
import { FeedbackItem, Tester, FeedbackFixResult } from "../../types";
import { replyFeedback, submitFeedback, autoFixFeedbackCode } from "../../services/api";
import {
  MessageSquareText,
  Star,
  Plus,
  Send,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Wrench,
  Code2,
  FileCode,
  ShieldCheck,
  Zap,
  Search,
  X,
} from "lucide-react";

interface FeedbackPortalProps {
  feedback: FeedbackItem[];
  testers: Tester[];
  searchQuery?: string;
  onSearchQueryChange?: (q: string) => void;
  onFeedbackUpdated: (updated: FeedbackItem) => void;
  onNewFeedbackAdded: (newFeedback: FeedbackItem) => void;
}

export const FeedbackPortal: React.FC<FeedbackPortalProps> = ({
  feedback,
  testers,
  searchQuery: externalSearchQuery,
  onSearchQueryChange,
  onFeedbackUpdated,
  onNewFeedbackAdded,
}) => {
  const [localSearchQuery, setLocalSearchQuery] = useState("");
  const searchQuery = externalSearchQuery ?? localSearchQuery;
  const setSearchQuery = (val: string) => {
    setLocalSearchQuery(val);
    onSearchQueryChange?.(val);
  };
  const [appFilter, setAppFilter] = useState<string>("All");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [newStatus, setNewStatus] = useState<"Open" | "In Review" | "Resolved">("In Review");
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  // New feedback simulation modal
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [newTesterId, setNewTesterId] = useState<string>(testers[0]?.id || "");
  const [newAppName, setNewAppName] = useState<string>("ShareShop Pro");
  const [newCategory, setNewCategory] = useState<"Bug" | "Feature" | "UX" | "Performance" | "General">("Bug");
  const [newRating, setNewRating] = useState<number>(5);
  const [newMessage, setNewMessage] = useState("");
  const [isSubmittingNew, setIsSubmittingNew] = useState(false);

  // Neural Auto-fix state
  const [fixingItem, setFixingItem] = useState<FeedbackItem | null>(null);
  const [isGeneratingFix, setIsGeneratingFix] = useState(false);
  const [fixResult, setFixResult] = useState<FeedbackFixResult | null>(null);
  const [appliedSuccess, setAppliedSuccess] = useState<boolean>(false);

  const filteredFeedback = feedback.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.app_name.toLowerCase().includes(q) ||
      item.tester_name.toLowerCase().includes(q) ||
      item.tester_email.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.status.toLowerCase().includes(q) ||
      item.message.toLowerCase().includes(q) ||
      (item.admin_reply || "").toLowerCase().includes(q);
    const matchesApp = appFilter === "All" || item.app_name.toLowerCase() === appFilter.toLowerCase();
    const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
    const matchesStatus = statusFilter === "All" || item.status === statusFilter;
    return matchesSearch && matchesApp && matchesCategory && matchesStatus;
  });

  const handleSendReply = async (id: string) => {
    if (!replyText.trim()) return;
    setIsSubmittingReply(true);
    try {
      const updated = await replyFeedback(id, replyText.trim(), newStatus);
      onFeedbackUpdated(updated);
      setReplyingId(null);
      setReplyText("");
    } catch (err) {
      console.error("Failed to reply to feedback", err);
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const handleCreateNewFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    setIsSubmittingNew(true);
    try {
      const item = await submitFeedback({
        tester_id: newTesterId,
        app_name: newAppName,
        category: newCategory,
        rating: newRating,
        message: newMessage.trim(),
      });
      onNewFeedbackAdded(item);
      setIsSubmitModalOpen(false);
      setNewMessage("");
    } catch (err) {
      console.error("Failed to create feedback", err);
    } finally {
      setIsSubmittingNew(false);
    }
  };

  const handleStartAutoFix = async (item: FeedbackItem) => {
    setFixingItem(item);
    setFixResult(null);
    setAppliedSuccess(false);
    setIsGeneratingFix(true);
    try {
      const res = await autoFixFeedbackCode(
        item.id,
        item.message,
        item.app_name === "ShareShop Pro" ? "ShareShopPro.tsx" : "LyriaStudio.tsx"
      );
      setFixResult(res);
    } catch (err) {
      console.error("Failed to generate AI fix", err);
    } finally {
      setIsGeneratingFix(false);
    }
  };

  const handleApplyFix = async () => {
    if (!fixingItem || !fixResult) return;
    setAppliedSuccess(true);
    const updated = await replyFeedback(
      fixingItem.id,
      `Automated AI AST Patch Applied: ${fixResult.diff_summary}`,
      "Resolved"
    );
    onFeedbackUpdated(updated);
    setTimeout(() => {
      setFixingItem(null);
      setFixResult(null);
      setAppliedSuccess(false);
    }, 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#0F0F12] border border-subtle rounded-xl p-5 flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
              <MessageSquareText className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-serif font-bold text-white">Tester Feedback & Neural Auto-Fix Portal</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Review, categorize, respond, and trigger one-click Neural AST Code Patches directly from beta tester bug reports.
          </p>
        </div>

        <button
          id="btn-simulate-feedback"
          onClick={() => setIsSubmitModalOpen(true)}
          className="bg-teal-500 hover:bg-teal-400 text-black text-xs font-bold px-3.5 py-2 rounded flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Simulate Tester Feedback</span>
        </button>
      </div>

      {/* Filter Controls Bar */}
      <div className="bg-[#0F0F12] border border-subtle rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="feedback-search-box"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter feedback by tester, app, or content..."
              className="w-full bg-[#08080A] border border-subtle focus:border-teal-500 rounded px-8 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear feedback search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* App Filter */}
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <span>Filter App:</span>
            <select
              id="feedback-app-filter"
              value={appFilter}
              onChange={(e) => setAppFilter(e.target.value)}
              className="bg-[#08080A] border border-subtle rounded px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-teal-500"
            >
              <option value="All">All Apps</option>
              <option value="ShareShop Pro">ShareShop Pro</option>
              <option value="Lyria Studio">Lyria Studio</option>
            </select>
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <span>Category:</span>
            <select
              id="feedback-cat-filter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-[#08080A] border border-subtle rounded px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-teal-500"
            >
              <option value="All">All Categories</option>
              <option value="Bug">Bugs & Errors</option>
              <option value="Feature">Feature Requests</option>
              <option value="Performance">Performance & Latency</option>
              <option value="UX">UX & Ergonomics</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <span>Status:</span>
            <select
              id="feedback-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-[#08080A] border border-subtle rounded px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-teal-500"
            >
              <option value="All">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Review">In Review</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>
        </div>

        <span className="text-xs font-mono text-slate-400">
          Showing <strong className="text-white">{filteredFeedback.length}</strong> reports
        </span>
      </div>

      {/* Feedback Feed Cards */}
      <div className="space-y-3">
        {filteredFeedback.length === 0 ? (
          <div className="bg-[#0F0F12] border border-subtle rounded-xl p-12 text-center text-slate-500 text-xs">
            <MessageSquareText className="w-10 h-10 mx-auto mb-2 text-slate-600" />
            No tester feedback found matching current filters.
          </div>
        ) : (
          filteredFeedback.map((item) => (
            <div
              key={item.id}
              className="bg-[#0F0F12] border border-subtle rounded-xl p-5 space-y-3 hover:border-slate-700 transition-all"
            >
              {/* Header */}
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-teal-500/10 text-teal-300 border border-teal-500/20">
                    {item.app_name}
                  </span>

                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                      item.category === "Bug"
                        ? "bg-rose-500/15 text-rose-300 border border-rose-500/20"
                        : item.category === "Performance"
                        ? "bg-amber-500/15 text-amber-300 border border-amber-500/20"
                        : "bg-teal-500/15 text-teal-300 border border-teal-500/20"
                    }`}
                  >
                    {item.category}
                  </span>

                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3 h-3 ${
                          i < item.rating ? "fill-amber-400 text-amber-400" : "text-slate-600"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full ${
                      item.status === "Resolved"
                        ? "bg-teal-500/10 text-teal-400 border border-teal-500/20"
                        : item.status === "In Review"
                        ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                        : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                    }`}
                  >
                    {item.status}
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono">{item.created_at}</span>
                </div>
              </div>

              {/* Feedback Body */}
              <p className="text-xs text-slate-200 leading-relaxed font-sans">{item.message}</p>

              {/* Action Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-slate-400 border-t border-subtle/60 pt-2.5 gap-2">
                <div>
                  Reported by: <strong className="text-slate-300">{item.tester_name}</strong> (
                  {item.tester_email})
                </div>

                <div className="flex items-center gap-3">
                  <button
                    id={`btn-autofix-${item.id}`}
                    onClick={() => handleStartAutoFix(item)}
                    className="flex items-center gap-1 text-xs font-bold text-teal-400 hover:text-teal-300 bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/20 px-2.5 py-1 rounded transition-all cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5 text-teal-400" />
                    <span>Auto-Fix with AI</span>
                  </button>

                  <button
                    id={`btn-reply-${item.id}`}
                    onClick={() => {
                      setReplyingId(replyingId === item.id ? null : item.id);
                      setReplyText(item.admin_reply || "");
                      setNewStatus(item.status);
                    }}
                    className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
                  >
                    {item.admin_reply ? "Edit Admin Reply" : "Reply to Tester"}
                  </button>
                </div>
              </div>

              {/* Admin Reply Display */}
              {item.admin_reply && replyingId !== item.id && (
                <div className="p-3 bg-[#08080A] border border-subtle rounded space-y-1">
                  <div className="text-[10px] font-bold text-slate-400 flex items-center gap-1.5 uppercase font-mono">
                    <CheckCircle2 className="w-3 h-3 text-teal-400" /> Admin Response:
                  </div>
                  <p className="text-xs text-slate-300">{item.admin_reply}</p>
                </div>
              )}

              {/* Reply Form */}
              {replyingId === item.id && (
                <div className="p-3.5 bg-[#08080A] border border-subtle rounded space-y-3 mt-2">
                  <div className="flex items-center justify-between text-xs text-slate-300 font-semibold">
                    <span>Respond to {item.tester_name}:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-400 font-normal">Update Status:</span>
                      <select
                        value={newStatus}
                        onChange={(e) => setNewStatus(e.target.value as any)}
                        className="bg-[#0F0F12] border border-subtle rounded px-2 py-1 text-xs text-slate-200 outline-none"
                      >
                        <option value="Open">Open</option>
                        <option value="In Review">In Review</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type response to send to tester's inbox..."
                    className="w-full bg-[#0F0F12] border border-subtle rounded p-2.5 text-xs text-slate-200 focus:border-teal-500 outline-none"
                  />

                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setReplyingId(null)}
                      className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-slate-400 text-xs rounded cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleSendReply(item.id)}
                      disabled={isSubmittingReply || !replyText.trim()}
                      className="px-4 py-1.5 bg-teal-500 hover:bg-teal-400 text-black text-xs font-bold rounded flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      <span>{isSubmittingReply ? "Saving..." : "Send Response"}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Neural Auto-Fix Drawer / Modal */}
      {fixingItem && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0F0F12] border border-subtle rounded-xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-subtle">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
                  <Wrench className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-serif font-bold text-base text-white">
                    Neural AST Feedback-to-Code Refactor
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Automated code fix for {fixingItem.app_name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setFixingItem(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-[#08080A] rounded border border-subtle text-xs space-y-1">
              <div className="text-slate-400 text-[11px]">Reported Issue:</div>
              <p className="text-slate-200 font-medium">"{fixingItem.message}"</p>
            </div>

            {isGeneratingFix && (
              <div className="p-8 text-center space-y-3">
                <div className="w-8 h-8 border-2 border-teal-400 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs text-slate-400 font-mono">
                  Synthesizing AST Code Patch with DeepSeek-R1 Cleanroom Engine...
                </p>
              </div>
            )}

            {fixResult && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded bg-[#08080A] border border-subtle">
                    <span className="text-[10px] text-slate-500 font-mono uppercase">Target File</span>
                    <div className="text-teal-400 font-mono font-medium mt-0.5">
                      {fixResult.updated_file}
                    </div>
                  </div>
                  <div className="p-2.5 rounded bg-[#08080A] border border-subtle">
                    <span className="text-[10px] text-slate-500 font-mono uppercase">Verification</span>
                    <div className="text-emerald-400 font-mono font-medium mt-0.5">
                      {fixResult.verification_notes}
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-white mb-1 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                    <span>Explanation of Fix</span>
                  </h4>
                  <p className="text-xs text-slate-300 leading-relaxed bg-[#08080A] p-3 rounded border border-subtle">
                    {fixResult.root_cause_analysis}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-white mb-1 flex items-center gap-1">
                    <FileCode className="w-3.5 h-3.5 text-teal-400" />
                    <span>Patched Component Code Diff</span>
                  </h4>
                  <pre className="p-3 bg-[#08080A] border border-subtle rounded text-[11px] font-mono text-teal-300 overflow-x-auto max-h-48 whitespace-pre-wrap">
                    {fixResult.patched_code}
                  </pre>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-subtle">
                  <button
                    onClick={() => setFixingItem(null)}
                    className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 text-xs rounded cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    id="btn-apply-ast-patch"
                    onClick={handleApplyFix}
                    disabled={appliedSuccess}
                    className="px-5 py-2 bg-teal-500 hover:bg-teal-400 text-black text-xs font-bold rounded flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    {appliedSuccess ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Patch Applied to App!</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4" />
                        <span>Apply Patch to Production</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* New Feedback Simulation Modal */}
      {isSubmitModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0F0F12] border border-subtle rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-subtle">
              <h3 className="font-serif font-bold text-base text-white">Simulate Tester Feedback</h3>
              <button
                onClick={() => setIsSubmitModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateNewFeedback} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Select Beta Tester</label>
                <select
                  id="modal-select-tester"
                  value={newTesterId}
                  onChange={(e) => setNewTesterId(e.target.value)}
                  className="w-full bg-[#08080A] border border-subtle rounded p-2.5 text-slate-200 outline-none focus:border-teal-500"
                >
                  {testers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Application</label>
                <select
                  id="modal-select-app"
                  value={newAppName}
                  onChange={(e) => setNewAppName(e.target.value)}
                  className="w-full bg-[#08080A] border border-subtle rounded p-2.5 text-slate-200 outline-none focus:border-teal-500"
                >
                  <option value="ShareShop Pro">ShareShop Pro</option>
                  <option value="Lyria Studio">Lyria Studio</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Category</label>
                  <select
                    id="modal-select-category"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="w-full bg-[#08080A] border border-subtle rounded p-2.5 text-slate-200 outline-none focus:border-teal-500"
                  >
                    <option value="Bug">Bug Report</option>
                    <option value="Feature">Feature Request</option>
                    <option value="Performance">Performance</option>
                    <option value="UX">UX & Design</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Rating</label>
                  <select
                    id="modal-select-rating"
                    value={newRating}
                    onChange={(e) => setNewRating(Number(e.target.value))}
                    className="w-full bg-[#08080A] border border-subtle rounded p-2.5 text-slate-200 outline-none focus:border-teal-500"
                  >
                    <option value={5}>5 Stars - Excellent</option>
                    <option value={4}>4 Stars - Great</option>
                    <option value={3}>3 Stars - Fair</option>
                    <option value={2}>2 Stars - Poor</option>
                    <option value={1}>1 Star - Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Feedback Message</label>
                <textarea
                  id="modal-input-message"
                  rows={3}
                  required
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Describe bug or enhancement in detail..."
                  className="w-full bg-[#08080A] border border-subtle rounded p-2.5 text-slate-200 outline-none focus:border-teal-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsSubmitModalOpen(false)}
                  className="px-4 py-2 bg-white/5 text-slate-300 rounded hover:bg-white/10 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="modal-submit-feedback-btn"
                  type="submit"
                  disabled={isSubmittingNew}
                  className="px-5 py-2 bg-teal-500 hover:bg-teal-400 text-black font-bold rounded cursor-pointer transition-all"
                >
                  {isSubmittingNew ? "Submitting..." : "Submit Feedback"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

