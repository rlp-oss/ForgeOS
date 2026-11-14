import React, { useState } from "react";
import { ShieldAlert, ShieldCheck, Wand2, Play, FileCode2 } from "lucide-react";
import type { AstScanResult } from "../../types";
import {
  CLEAN_VERIFIED_SAMPLE,
  SYNTHETIC_TELEMETRY_PROBE,
  scanCodeWithBabelAst,
} from "../../services/ASTAnalysisService";
import { remediateAstCode, scanAstCode } from "../../services/api";
import { saveAstQuarantineToFirestore } from "../../services/firebase";
import { useFirebase } from "../../context/FirebaseContext";

export const ASTQuarantineViewer: React.FC = () => {
  const { firebaseUser } = useFirebase();
  const [sourceCode, setSourceCode] = useState<string>(SYNTHETIC_TELEMETRY_PROBE);
  const [filename, setFilename] = useState<string>("telemetryProbe.ts");
  const [scanResult, setScanResult] = useState<AstScanResult>(() =>
    scanCodeWithBabelAst(SYNTHETIC_TELEMETRY_PROBE, "telemetryProbe.ts")
  );
  const [isScanning, setIsScanning] = useState(false);
  const [isRemediating, setIsRemediating] = useState(false);

  const handleRunAstScan = async (codeOverride?: string, fileOverride?: string) => {
    const codeToScan = codeOverride ?? sourceCode;
    const fileToScan = fileOverride ?? filename;
    setIsScanning(true);
    try {
      const serverScan = await scanAstCode(codeToScan, fileToScan);
      setScanResult(serverScan);
      if (firebaseUser?.emailVerified) {
        await saveAstQuarantineToFirestore(serverScan).catch(() => undefined);
      }
    } catch {
      const localScan = scanCodeWithBabelAst(codeToScan, fileToScan);
      setScanResult(localScan);
    } finally {
      setIsScanning(false);
    }
  };

  const handleDeepSeekRemediate = async () => {
    setIsRemediating(true);
    try {
      const remediated = await remediateAstCode(sourceCode, filename);
      setScanResult(remediated);
      if (remediated.remediatedCode) {
        setSourceCode(remediated.remediatedCode);
      }
      if (firebaseUser?.emailVerified) {
        await saveAstQuarantineToFirestore(remediated).catch(() => undefined);
      }
    } finally {
      setIsRemediating(false);
    }
  };

  const loadPreset = (preset: "probe" | "clean") => {
    const nextCode = preset === "probe" ? SYNTHETIC_TELEMETRY_PROBE : CLEAN_VERIFIED_SAMPLE;
    const nextFile = preset === "probe" ? "telemetryProbe.ts" : "cleanroomLedger.ts";
    setSourceCode(nextCode);
    setFilename(nextFile);
    handleRunAstScan(nextCode, nextFile);
  };

  const isClean = scanResult.violations.length === 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            {isClean ? (
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-rose-400" />
            )}
            <span>AST Static Analysis &amp; Telemetry Quarantine Pipeline</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Powered by @babel/parser &amp; DeepSeek-R1 (7B) loopback remediator (127.0.0.1:11434)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadPreset("probe")}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-slate-200 cursor-pointer"
          >
            Load Synthetic Telemetry Probe
          </button>
          <button
            type="button"
            onClick={() => loadPreset("clean")}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-slate-200 cursor-pointer"
          >
            Load Cleanroom Module
          </button>
          <button
            type="button"
            onClick={() => handleRunAstScan()}
            disabled={isScanning}
            className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-black text-xs font-bold font-mono flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{isScanning ? "SCANNING..." : "SCAN AST"}</span>
          </button>
          {!isClean && (
            <button
              type="button"
              onClick={handleDeepSeekRemediate}
              disabled={isRemediating}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold font-mono flex items-center gap-1.5 cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>{isRemediating ? "REMEDIATING..." : "DEEPSEEK-R1 REMEDIATE"}</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Source Editor */}
        <div className="bg-[#111114] border border-white/10 rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between">
            <span className="text-xs font-mono text-slate-300 flex items-center gap-1.5">
              <FileCode2 className="w-4 h-4 text-teal-400" />
              {filename}
            </span>
            <span
              className={`text-xs font-mono ${
                isClean ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {scanResult.status}
            </span>
          </div>
          <textarea
            value={sourceCode}
            onChange={(e) => setSourceCode(e.target.value)}
            spellCheck={false}
            className="w-full h-80 bg-[#09090B] text-xs font-mono text-slate-200 p-4 resize-none focus:outline-none leading-relaxed"
          />
        </div>

        {/* Quarantined vs Clean AST Tree Panel */}
        <div className="bg-[#111114] border border-white/10 rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between">
            <span className="text-xs font-mono text-slate-300">
              AST Node Verdict ({scanResult.totalNodesScanned} nodes inspected)
            </span>
            <span className="text-xs font-mono text-slate-400">
              {scanResult.violations.length} violation(s)
            </span>
          </div>

          <div className="p-4 space-y-3 h-80 overflow-y-auto">
            <p className="text-xs text-slate-300 bg-white/[0.03] border border-white/10 rounded-lg p-3">
              {scanResult.summary}
            </p>

            {scanResult.violations.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-mono uppercase tracking-wider text-rose-400">
                  Quarantined AST Nodes
                </h4>
                {scanResult.violations.map((v) => (
                  <div
                    key={v.id}
                    className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="font-bold text-rose-300">
                        {v.category} · L{v.line}:{v.column}
                      </span>
                      <span className="text-rose-400">{v.nodeType}</span>
                    </div>
                    <p className="text-xs text-slate-200">{v.message}</p>
                    <p className="text-[11px] font-mono text-slate-400 truncate">{v.snippet}</p>
                    <p className="text-[11px] text-teal-300">Fix: {v.suggestedFix}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-1.5">
              <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Parsed AST Symbols ({scanResult.treeNodes.length})
              </h4>
              <div className="divide-y divide-white/5 border border-white/10 rounded-lg overflow-hidden">
                {scanResult.treeNodes.map((node, idx) => (
                  <div
                    key={`${node.nodeType}-${node.line}-${idx}`}
                    className="px-3 py-1.5 text-xs font-mono flex items-center justify-between bg-[#09090B]"
                  >
                    <span className="text-slate-300 truncate max-w-[70%]">
                      L{node.line} · {node.nodeType}: {node.name}
                    </span>
                    <span
                      className={
                        node.status === "quarantined" ? "text-rose-400" : "text-emerald-400"
                      }
                    >
                      {node.status.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
