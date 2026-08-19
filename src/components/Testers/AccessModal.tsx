import React, { useState } from "react";
import { Tester } from "../../types";
import { updateTesterAccess } from "../../services/api";
import { ShieldCheck, Check, AlertCircle, Layers } from "lucide-react";

interface AccessModalProps {
  tester: Tester | null;
  isOpen: boolean;
  onClose: () => void;
  onAccessUpdated: (updatedTester: Tester) => void;
}

export const AccessModal: React.FC<AccessModalProps> = ({
  tester,
  isOpen,
  onClose,
  onAccessUpdated,
}) => {
  const [selectedApps, setSelectedApps] = useState<string[]>(
    tester ? tester.app_access_list : []
  );
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync state when tester changes
  React.useEffect(() => {
    if (tester) {
      setSelectedApps(tester.app_access_list);
      setError(null);
    }
  }, [tester]);

  if (!isOpen || !tester) return null;

  const toggleApp = (appName: string) => {
    setSelectedApps((prev) =>
      prev.includes(appName) ? prev.filter((a) => a !== appName) : [...prev, appName]
    );
  };

  const handleSave = async () => {
    setIsUpdating(true);
    setError(null);
    try {
      const res = await updateTesterAccess(tester.id, selectedApps);
      if (res.success) {
        onAccessUpdated(res.tester);
        onClose();
      }
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || "Failed to update access");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-400" />
            <h3 className="font-bold text-base text-white">Grant / Modify App Access</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            ✕
          </button>
        </div>

        <div className="py-4 space-y-3">
          <p className="text-xs text-slate-300">
            Configure active beta applications for <strong className="text-white">{tester.name}</strong> ({tester.email}).
          </p>

          {error && (
            <div className="p-2.5 rounded-xl bg-red-950/50 border border-red-800 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-2 mt-2">
            {[
              { id: "ShareShop Pro", desc: "Social Commerce Storefront & Checkout Sandbox" },
              { id: "Lyria Studio", desc: "Neural Audio Synth & Stem Visualizer" },
              { id: "ForgeOS Core", desc: "Autonomous App Generation Studio" },
            ].map((app) => (
              <label
                key={app.id}
                className={`flex items-start gap-2.5 p-3 rounded-xl border transition-all cursor-pointer ${
                  selectedApps.includes(app.id)
                    ? "bg-blue-950/40 border-blue-600/60 text-white"
                    : "bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700"
                }`}
              >
                <input
                  type="checkbox"
                  checked={selectedApps.includes(app.id)}
                  onChange={() => toggleApp(app.id)}
                  className="mt-0.5 accent-blue-600 cursor-pointer"
                />
                <div>
                  <div className="text-xs font-bold text-slate-200">{app.id}</div>
                  <div className="text-[11px] text-slate-400">{app.desc}</div>
                </div>
              </label>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isUpdating}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-md shadow-blue-600/20"
          >
            {isUpdating ? <span>Saving...</span> : <span>Save Access Permissions</span>}
          </button>
        </div>
      </div>
    </div>
  );
};
