import React, { useState } from "react";
import { Tester } from "../../types";
import { deleteTester } from "../../services/api";
import { AccessModal } from "./AccessModal";
import { ContributorResetModal } from "./ContributorResetModal";
import {
  Users,
  Search,
  Filter,
  UserPlus,
  ShieldCheck,
  RotateCcw,
  Trash2,
  Mail,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Key,
  Layers,
  Sparkles,
  CreditCard,
} from "lucide-react";

interface TesterDashboardProps {
  testers: Tester[];
  searchQuery?: string;
  onSearchQueryChange?: (q: string) => void;
  onOpenOnboarding: () => void;
  onTesterUpdated: (updatedTester: Tester) => void;
  onTesterDeleted: (id: string) => void;
}

export const TesterDashboard: React.FC<TesterDashboardProps> = ({
  testers,
  searchQuery: externalSearchQuery,
  onSearchQueryChange,
  onOpenOnboarding,
  onTesterUpdated,
  onTesterDeleted,
}) => {
  const [localSearchQuery, setLocalSearchQuery] = useState("");
  const searchQuery = externalSearchQuery ?? localSearchQuery;
  const setSearchQuery = (value: string) => {
    setLocalSearchQuery(value);
    onSearchQueryChange?.(value);
  };

  const [appFilter, setAppFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [selectedTesterForAccess, setSelectedTesterForAccess] = useState<Tester | null>(null);
  const [selectedTesterForReset, setSelectedTesterForReset] = useState<Tester | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Filtered Testers
  const filteredTesters = testers.filter((t) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.email.toLowerCase().includes(q) ||
      t.omega_contributor_id.toLowerCase().includes(q) ||
      (t.notes || "").toLowerCase().includes(q) ||
      t.app_access_list.some((app) => app.toLowerCase().includes(q));

    const matchesApp = appFilter === "All" || t.app_access_list.includes(appFilter);
    const matchesStatus = statusFilter === "All" || t.current_subscription_status === statusFilter;

    return matchesSearch && matchesApp && matchesStatus;
  });

  // Calculate Metrics
  const totalTesters = testers.length;
  const activeSubs = testers.filter((t) => t.current_subscription_status === "active").length;
  const trialingSubs = testers.filter((t) => t.current_subscription_status === "trialing").length;
  const pastDueSubs = testers.filter((t) => t.current_subscription_status === "past_due").length;

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove ${name} from the beta roster?`)) return;
    setDeletingId(id);
    try {
      const res = await deleteTester(id);
      if (res.success) {
        onTesterDeleted(id);
      }
    } catch (err) {
      console.error("Failed to delete tester", err);
    } finally {
      setDeletingId(null);
    }
  };

  const getStatusBadge = (status: Tester["current_subscription_status"]) => {
    switch (status) {
      case "active":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Active Pro
          </span>
        );
      case "trialing":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
            Trialing (14d)
          </span>
        );
      case "past_due":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
            Past Due
          </span>
        );
      case "canceled":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
            Canceled
          </span>
        );
      case "incomplete":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-purple-500/10 text-purple-400 border border-purple-500/20">
            Incomplete
          </span>
        );
      default:
        return <span className="text-xs text-slate-400">{status}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-400">Total Beta Testers</p>
            <p className="text-2xl font-bold text-white mt-1">{totalTesters}</p>
            <p className="text-[11px] text-blue-400 mt-0.5">100% Welcome Email Verified</p>
          </div>
          <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-400">Active Covenant Contributors</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1">{activeSubs}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">{trialingSubs} currently trialing</p>
          </div>
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-400">Apps in Active Beta</p>
            <p className="text-2xl font-bold text-purple-400 mt-1">2 Apps</p>
            <p className="text-[11px] text-slate-400 mt-0.5">ShareShop Pro & Lyria Studio</p>
          </div>
          <div className="p-3 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/20">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-400">Past Due Sessions</p>
            <p className="text-2xl font-bold text-amber-400 mt-1">{pastDueSubs}</p>
            <p className="text-[11px] text-amber-400/80 mt-0.5">Ready for Omega Session Reset</p>
          </div>
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Control Bar: Search, Filters & Onboard Button */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              id="tester-search-box"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, email, or Contributor ID..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-slate-200 text-xs rounded-xl pl-9 pr-3 py-2 outline-none transition-all"
            />
          </div>

          {/* App Access Filter */}
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <span className="hidden sm:inline">App:</span>
            <select
              value={appFilter}
              onChange={(e) => setAppFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-slate-200 outline-none"
            >
              <option value="All">All Apps</option>
              <option value="ShareShop Pro">ShareShop Pro</option>
              <option value="Lyria Studio">Lyria Studio</option>
            </select>
          </div>

          {/* Contributor Status Filter */}
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <span className="hidden sm:inline">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-slate-200 outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="active">Active</option>
              <option value="trialing">Trialing</option>
              <option value="past_due">Past Due</option>
              <option value="canceled">Canceled</option>
            </select>
          </div>
        </div>

        {/* New Tester Button */}
        <button
          id="btn-onboard-tester-dash"
          onClick={onOpenOnboarding}
          className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-2 shadow-md shadow-blue-500/20 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Register Contributor</span>
        </button>
      </div>

      {/* Beta Testers Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 font-mono text-[11px] uppercase tracking-wider">
                <th className="py-3 px-4">Contributor / Email</th>
                <th className="py-3 px-4">App Access Permissions</th>
                <th className="py-3 px-4">Omega Contributor Status</th>
                <th className="py-3 px-4">Last Activity</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-xs">
              {filteredTesters.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-10 text-slate-500 text-xs">
                    <Users className="w-8 h-8 mx-auto mb-2 text-slate-600" />
                    No beta testers found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredTesters.map((tester) => (
                  <tr key={tester.id} className="hover:bg-slate-800/50 transition-colors">
                    {/* Tester info */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 text-white font-bold flex items-center justify-center text-xs shrink-0">
                          {tester.name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-slate-100 flex items-center gap-1.5">
                            <span>{tester.name}</span>
                            {tester.welcome_email_sent && (
                              <span title="Welcome Email Template Sent" className="text-blue-400">
                                <Mail className="w-3 h-3" />
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">{tester.email}</div>
                        </div>
                      </div>
                    </td>

                    {/* App Access List */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {tester.app_access_list.map((app) => (
                          <span
                            key={app}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold border ${
                              app === "ShareShop Pro"
                                ? "bg-blue-950/50 text-blue-300 border-blue-800/60"
                                : "bg-purple-950/50 text-purple-300 border-purple-800/60"
                            }`}
                          >
                            {app}
                          </span>
                        ))}
                        <button
                          onClick={() => setSelectedTesterForAccess(tester)}
                          className="text-[10px] text-blue-400 hover:text-blue-300 underline font-medium cursor-pointer"
                        >
                          Modify
                        </button>
                      </div>
                    </td>

                    {/* Omega Contributor Status */}
                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          {getStatusBadge(tester.current_subscription_status)}
                          {tester.contributor_role && (
                            <span className="px-1.5 py-0.5 rounded bg-teal-500/10 text-teal-300 border border-teal-500/20 text-[10px] font-mono">
                              {tester.contributor_role}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500">
                          {tester.omega_contributor_id}
                        </div>
                      </div>
                    </td>

                    {/* Last active & Notes */}
                    <td className="py-3.5 px-4">
                      <div className="text-slate-300 text-xs">{tester.last_active}</div>
                      {tester.notes && (
                        <div className="text-[10px] text-slate-400 truncate max-w-[180px]">
                          {tester.notes}
                        </div>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          id={`btn-grant-access-${tester.id}`}
                          onClick={() => setSelectedTesterForAccess(tester)}
                          title="Grant / Modify App Access"
                          className="p-1.5 bg-slate-800 hover:bg-blue-600 text-slate-300 hover:text-white rounded-lg text-xs transition-colors cursor-pointer flex items-center gap-1 px-2.5"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span className="hidden md:inline">Grant Access</span>
                        </button>

                        <button
                          id={`btn-reset-contributor-${tester.id}`}
                          onClick={() => setSelectedTesterForReset(tester)}
                          title="Reset Omega Contributor Session"
                          className="p-1.5 bg-slate-800 hover:bg-amber-600 text-slate-300 hover:text-white rounded-lg text-xs transition-colors cursor-pointer flex items-center gap-1 px-2.5"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span className="hidden md:inline">Reset Session</span>
                        </button>

                        <button
                          onClick={() => handleDelete(tester.id, tester.name)}
                          disabled={deletingId === tester.id}
                          title="Remove Tester"
                          className="p-1.5 bg-slate-800 hover:bg-rose-600 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Access Modal */}
      <AccessModal
        tester={selectedTesterForAccess}
        isOpen={Boolean(selectedTesterForAccess)}
        onClose={() => setSelectedTesterForAccess(null)}
        onAccessUpdated={(updated) => {
          onTesterUpdated(updated);
          setSelectedTesterForAccess(null);
        }}
      />

      {/* Omega Contributor Reset Modal */}
      <ContributorResetModal
        tester={selectedTesterForReset}
        isOpen={Boolean(selectedTesterForReset)}
        onClose={() => setSelectedTesterForReset(null)}
        onResetCompleted={(updated) => {
          onTesterUpdated(updated);
        }}
      />
    </div>
  );
};
