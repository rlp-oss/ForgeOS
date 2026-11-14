import React, { useState } from "react";
import { OssRecommendation } from "../../types";
import {
  Sparkles,
  Star,
  CheckCircle2,
  Plus,
  Search,
  Code,
  Cpu,
  Zap,
} from "lucide-react";

interface OssSuggestorProps {
  catalog: OssRecommendation[];
  selectedOss: string[];
  onToggleOss: (pkgName: string) => void;
  onSearchCustomOss: (query: string) => void;
  isLoading: boolean;
}

export const OssSuggestor: React.FC<OssSuggestorProps> = ({
  catalog,
  selectedOss,
  onToggleOss,
  onSearchCustomOss,
  isLoading,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [previewSnippet, setPreviewSnippet] = useState<OssRecommendation | null>(null);

  const categories = ["All", "State Management", "Data Fetching & Cache", "UI Primitives", "Payments & Sandbox", "Audio DSP & Music"];

  const filteredCatalog = catalog.filter((item) => {
    const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
    const matchesSearch =
      item.package_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.display_title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.why_recommended.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleCustomSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onSearchCustomOss(searchQuery.trim());
    }
  };

  return (
    <div className="bg-[#0D0D0F] border border-subtle rounded-xl p-5 flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-subtle">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs uppercase tracking-[0.2em] text-slate-400 font-mono font-bold flex items-center gap-2">
              <span>Open Source Oracle</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-teal-500/10 text-teal-400 font-mono">
                AUTO-SYNTHESIS
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 font-sans">
              Curated libraries woven directly into your application bundle.
            </p>
          </div>
        </div>

        <div className="text-[11px] text-slate-500 font-mono">
          <span className="text-teal-400 font-bold">{selectedOss.length}</span> ACTIVE
        </div>
      </div>

      {/* Search & Custom Query Form */}
      <form onSubmit={handleCustomSearchSubmit} className="mt-3.5 flex gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
          <input
            id="oss-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search OSS or neural concept..."
            className="w-full bg-[#080809] border border-subtle focus:border-teal-500/40 text-slate-200 text-xs rounded-lg pl-8 pr-3 py-2 outline-none transition-all placeholder:text-slate-600 font-mono"
          />
        </div>
        <button
          type="submit"
          disabled={isLoading || !searchQuery.trim()}
          className="bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-black text-xs font-bold px-3 py-2 rounded flex items-center gap-1.5 transition-all cursor-pointer font-mono tracking-wider"
        >
          <Sparkles className="w-3.5 h-3.5 text-black" />
          <span>{isLoading ? "PROBING..." : "DISCOVER"}</span>
        </button>
      </form>

      {/* Category Pills */}
      <div className="flex gap-1 overflow-x-auto py-2.5 scrollbar-none border-b border-subtle">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded transition-all cursor-pointer whitespace-nowrap ${
              selectedCategory === cat
                ? "bg-teal-500/20 text-teal-300 border border-teal-500/40"
                : "bg-white/5 text-slate-500 hover:text-slate-300 hover:bg-white/10 border border-transparent"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Catalog Cards List */}
      <div className="mt-3 space-y-2.5 flex-1 overflow-y-auto max-h-[380px] pr-1">
        {filteredCatalog.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-xs font-mono">
            <p>No open-source modules match your filter.</p>
            <button
              onClick={() => onSearchCustomOss(searchQuery || "modern react web app")}
              className="mt-2 text-teal-400 hover:underline flex items-center gap-1 mx-auto"
            >
              <Sparkles className="w-3 h-3" /> Search matching top-rated libraries via DeepSeek-R1
            </button>
          </div>
        ) : (
          filteredCatalog.map((item) => {
            const isSelected = selectedOss.includes(item.package_name);
            return (
              <div
                key={item.package_name}
                className={`p-3 rounded-lg border transition-all ${
                  isSelected
                    ? "bg-teal-500/5 border-teal-500/30 glow-teal-sm"
                    : "bg-[#080809] border-subtle hover:border-white/20"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-semibold text-white">
                        {item.package_name}
                      </span>
                      <span className="text-[9px] px-1 py-0.5 rounded bg-teal-500/10 text-teal-400 font-mono flex items-center gap-0.5 border border-teal-500/20">
                        <Star className="w-2.5 h-2.5 fill-teal-400" />
                        {item.github_stars}
                      </span>
                      <span className="text-[9px] px-1 py-0.5 rounded bg-white/5 text-slate-500 font-mono">
                        {item.license}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-400 mt-1 leading-snug font-sans">
                      {item.why_recommended}
                    </p>

                    {item.potential_adjustments && (
                      <div className="mt-1.5 text-[10px] font-mono text-teal-300/90 bg-teal-500/10 px-2 py-1 rounded border border-teal-500/20 flex items-start gap-1">
                        <Zap className="w-3 h-3 text-teal-400 shrink-0 mt-0.5" />
                        <span><strong>AST Optimization:</strong> {item.potential_adjustments}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <button
                      id={`btn-select-oss-${item.package_name.replace(/[^a-zA-Z0-9]/g, "_")}`}
                      onClick={() => onToggleOss(item.package_name)}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono font-medium flex items-center gap-1 transition-all cursor-pointer ${
                        isSelected
                          ? "bg-teal-500/20 text-teal-300 border border-teal-500/40"
                          : "bg-white/5 hover:bg-white/10 text-slate-400 border border-subtle"
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-teal-400" />
                          <span>[ ACTIVE ]</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3 h-3 text-slate-500" />
                          <span>[ INCLUDE ]</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => setPreviewSnippet(item)}
                      className="text-[10px] text-slate-500 hover:text-teal-400 flex items-center gap-0.5 font-mono cursor-pointer"
                    >
                      <Code className="w-3 h-3" /> Snippet
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Code Snippet Modal */}
      {previewSnippet && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0D0D0F] border border-subtle rounded-xl max-w-xl w-full p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-subtle">
              <div className="flex items-center gap-2">
                <Code className="w-4 h-4 text-teal-400" />
                <h4 className="font-serif italic text-white text-sm">
                  {previewSnippet.display_title} ({previewSnippet.package_name})
                </h4>
              </div>
              <button
                onClick={() => setPreviewSnippet(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="mt-3">
              <p className="text-xs text-slate-400 mb-2 font-sans">{previewSnippet.why_recommended}</p>
              <div className="bg-[#080809] p-3 rounded-lg border border-subtle text-[11px] font-mono text-teal-400 overflow-x-auto max-h-64">
                <pre>{previewSnippet.integration_snippet}</pre>
              </div>

              <div className="mt-3 p-3 bg-teal-500/10 border border-teal-500/20 rounded-lg text-xs text-slate-300">
                <p className="font-serif italic text-teal-300 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-teal-400" /> Neural Optimization Blueprint:
                </p>
                <p className="text-[11px] text-slate-400 mt-1 font-mono">
                  {previewSnippet.potential_adjustments}
                </p>
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => {
                  onToggleOss(previewSnippet.package_name);
                  setPreviewSnippet(null);
                }}
                className="bg-teal-500 hover:bg-teal-400 text-black text-xs font-bold px-4 py-2 rounded cursor-pointer font-mono tracking-wider"
              >
                {selectedOss.includes(previewSnippet.package_name) ? "KEEP ACTIVE" : "ACTIVATE IN BUNDLE"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

