import React, { useState } from "react";
import { GeneratedApp } from "../../types";
import { signDeliverableC2PA, syncRecordToOmegaHub, DEFAULT_CORRIDOR } from "../../utils/omega";
import {
  FileCode,
  FileText,
  Copy,
  Check,
  Download,
  FolderOpen,
} from "lucide-react";

interface CodeWorkspaceProps {
  app: GeneratedApp;
}

export const CodeWorkspace: React.FC<CodeWorkspaceProps> = ({ app }) => {
  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [c2paBadge, setC2paBadge] = useState<string | null>(null);

  const currentFile = app.files[activeFileIndex] || app.files[0];

  const handleCopy = () => {
    if (currentFile) {
      navigator.clipboard.writeText(currentFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = async () => {
    if (currentFile) {
      const signed = await signDeliverableC2PA({
        title: `${app.appName}:${currentFile.filename}`,
        deliverableType: currentFile.language || "source-code",
        content: currentFile.content,
        corridor: DEFAULT_CORRIDOR,
      });
      setC2paBadge(`C2PA SHA-256: ${signed.sha256.slice(0, 14)}...`);
      syncRecordToOmegaHub(signed).catch(() => undefined);

      const blob = new Blob([currentFile.content], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = currentFile.filename;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="bg-[#0D0D0F] border border-subtle rounded-xl overflow-hidden shadow-2xl flex flex-col h-[560px]">
      {/* Top Bar with Tabs and Actions */}
      <div className="bg-[#0F0F11] border-b border-subtle px-4 py-2.5 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-1 text-[11px] text-slate-500 font-mono pr-2 border-r border-subtle uppercase tracking-wider">
            <FolderOpen className="w-3.5 h-3.5 text-teal-400" />
            <span>Files:</span>
          </div>

          {app.files.map((file, idx) => {
            const isActive = idx === activeFileIndex;
            const isMd = file.filename.endsWith(".md");
            return (
              <button
                key={file.filename}
                onClick={() => setActiveFileIndex(idx)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono transition-all cursor-pointer ${
                  isActive
                    ? "bg-teal-500/15 text-teal-300 font-semibold border border-teal-500/40 glow-teal-sm"
                    : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
                }`}
              >
                {isMd ? (
                  <FileText className="w-3.5 h-3.5 text-teal-400" />
                ) : (
                  <FileCode className="w-3.5 h-3.5 text-teal-400" />
                )}
                <span>{file.filename}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-mono text-slate-300 bg-white/5 hover:bg-white/10 border border-subtle rounded transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-teal-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? "COPIED" : "COPY"}</span>
          </button>

          <button
            onClick={handleDownload}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-mono text-slate-300 bg-white/5 hover:bg-white/10 border border-subtle rounded transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>EXPORT</span>
          </button>
        </div>
      </div>

      {/* File Description Header */}
      {currentFile?.description && (
        <div className="px-4 py-2 bg-[#0A0A0B] border-b border-subtle text-xs text-slate-400 flex items-center justify-between font-sans">
          <span>{currentFile.description}</span>
          <span className="font-mono text-[10px] text-teal-400 uppercase tracking-widest">
            {currentFile.language}
          </span>
        </div>
      )}

      {/* Code Viewer Body */}
      <div className="flex-1 overflow-auto p-4 bg-[#080809] font-mono text-xs text-slate-300 leading-relaxed">
        <pre className="whitespace-pre overflow-x-auto selection:bg-teal-500/30 selection:text-teal-200">
          {currentFile?.content}
        </pre>
      </div>

      {/* Footer Info */}
      <div className="bg-[#0A0A0B] px-4 py-2 border-t border-subtle flex items-center justify-between text-[10px] text-slate-500 font-mono uppercase tracking-wider">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse"></span>
          <span className="text-teal-400">AST Hardened Bundle Ready</span>
        </div>
        <div className="flex items-center gap-3">
          {c2paBadge && (
            <span className="text-emerald-400 font-mono normal-case">{c2paBadge}</span>
          )}
          <span>Lines: {currentFile?.content.split("\n").length || 0}</span>
        </div>
      </div>
    </div>
  );
};

