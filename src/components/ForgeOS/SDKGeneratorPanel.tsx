import React, { useState } from "react";
import { Package, CheckCircle2, Shield, Download, FileCode2 } from "lucide-react";
import type { CompiledSdkPackage, ForgeSignoffRecord } from "../../types";
import {
  mintSovereignRoyaltyKeyPair,
  verifyC2PASignature,
  type SovereignRoyaltyKeyPair,
} from "../../services/C2PASignerService";
import { compileHumanCoreSdk } from "../../services/SDKCompilerService";
import {
  resolveOmegaHubUrl,
  syncRecordToOmegaHub,
  OMEGA_APP_ID,
  OMEGA_CLEANROOM_CODE,
  OMEGA_SDK_VERSION,
  COMPUTE_PARITY_NOTE,
} from "../../utils/omega";
import { compileDeveloperSdk } from "../../services/api";
import { saveC2PAManifestToFirestore } from "../../services/firebase";
import { useFirebase } from "../../context/FirebaseContext";

interface SDKGeneratorPanelProps {
  signoff: ForgeSignoffRecord | null;
  srk: SovereignRoyaltyKeyPair | null;
  onRequestSignoff: () => void;
}

export const SDKGeneratorPanel: React.FC<SDKGeneratorPanelProps> = ({
  signoff,
  srk,
  onRequestSignoff,
}) => {
  const { firebaseUser } = useFirebase();
  const [compiled, setCompiled] = useState<CompiledSdkPackage | null>(null);
  const [activeFile, setActiveFile] = useState<string>("index.ts");
  const [verificationState, setVerificationState] = useState<"idle" | "verified" | "failed">("idle");
  const [isCompiling, setIsCompiling] = useState(false);

  const handleCompileSdk = async () => {
    setIsCompiling(true);
    setVerificationState("idle");
    try {
      const activeSrk = srk || (await mintSovereignRoyaltyKeyPair());
      const appId = signoff?.appId || "forge-os";
      const developerName = signoff?.developerName || "Cleanroom Maintainer";
      const railAccountId = signoff?.railAccountId || "canada-rtr-srk-node-01";
      const omegaHubUrl = resolveOmegaHubUrl();

      await compileDeveloperSdk({
        appId,
        developerName,
        railAccountId,
        srkKeyId: activeSrk.srkKeyId,
      }).catch(() => undefined);

      const pkg = await compileHumanCoreSdk({
        appId,
        developerName,
        railAccountId,
        omegaHubUrl,
        srk: activeSrk,
      });

      setCompiled(pkg);
      setActiveFile("index.ts");

      const pkgFile = pkg.files.find((f) => f.filename === "package.json")?.content || "";
      const idxFile = pkg.files.find((f) => f.filename === "index.ts")?.content || "";
      const isOk = await verifyC2PASignature({
        payload: `${pkgFile}\n---\n${idxFile}`,
        signatureHex: pkg.c2paManifest.signatureHex,
        publicKeyJwk: activeSrk.publicKeyJwk,
      });
      setVerificationState(isOk ? "verified" : "failed");

      await syncRecordToOmegaHub({
        id: pkg.c2paManifest.id,
        appId: OMEGA_APP_ID,
        code: OMEGA_CLEANROOM_CODE,
        sdkVersion: OMEGA_SDK_VERSION,
        standard: "C2PA-JUMBF-v2.1",
        compliance: "EU-AI-ACT-ART-50-53",
        title: `${pkg.packageName} (${pkg.appId})`,
        deliverableType: "sdk-bundle",
        author: developerName,
        corridor: "Global Pool C ($FOOD / $MED)",
        sha256: pkg.c2paManifest.sha256,
        signedAt: pkg.c2paManifest.signedAt,
        byteLength: new TextEncoder().encode(pkgFile + idxFile).byteLength,
        computeNote: COMPUTE_PARITY_NOTE,
      }).catch(() => undefined);

      if (firebaseUser?.emailVerified) {
        await saveC2PAManifestToFirestore({
          id: pkg.c2paManifest.id,
          title: `${pkg.packageName} (${pkg.appId})`,
          deliverableType: "sdk-bundle",
          sha256: pkg.c2paManifest.sha256,
          signatureHex: pkg.c2paManifest.signatureHex,
          standard: pkg.c2paManifest.standard,
          compliance: pkg.c2paManifest.compliance,
          corridor: "Global Pool C ($FOOD / $MED)",
        }).catch(() => undefined);
      }
    } finally {
      setIsCompiling(false);
    }
  };

  const handleDownloadJson = () => {
    if (!compiled) return;
    const blob = new Blob([JSON.stringify(compiled, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `human-core-protocol-${compiled.appId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeContent =
    compiled?.files.find((f) => f.filename === activeFile)?.content || "";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <Package className="w-5 h-5 text-teal-400" />
            <span>Sovereign SDK Compiler (@human/core-protocol)</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Compiles custom TypeScript bundle pre-configured with SRK (P-256), Direct-Rail ID, and FT-2026 C2PA-JUMBF-v2.1 assertions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!signoff && (
            <button
              type="button"
              onClick={onRequestSignoff}
              className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-slate-200 cursor-pointer"
            >
              Sign 50% Covenant First
            </button>
          )}
          <button
            type="button"
            onClick={handleCompileSdk}
            disabled={isCompiling}
            className="px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-black text-xs font-bold font-mono flex items-center gap-1.5 cursor-pointer"
          >
            <Package className="w-3.5 h-3.5" />
            <span>{isCompiling ? "COMPILING SDK..." : "COMPILE & SIGN SDK"}</span>
          </button>
        </div>
      </div>

      {!compiled ? (
        <div className="bg-[#111114] border border-white/10 rounded-xl p-8 text-center space-y-3">
          <Shield className="w-8 h-8 text-teal-400 mx-auto" />
          <p className="text-sm text-slate-200 font-medium">
            Ready to compile custom @human/core-protocol SDK package
          </p>
          <p className="text-xs text-slate-400 max-w-xl mx-auto">
            {signoff
              ? `Bound to ${signoff.developerName} (${signoff.srkKeyId}) on rail ${signoff.railAccountId}.`
              : "Click 'Compile & Sign SDK' to mint an ephemeral P-256 SRK or sign the 50% Covenant first to bind your persistent maintainer key."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="bg-[#111114] border border-white/10 rounded-xl p-3.5">
              <div className="text-[11px] font-mono text-slate-400 uppercase">SRK Identity</div>
              <div className="text-xs font-mono text-white mt-1 truncate">{compiled.srkKeyId}</div>
            </div>
            <div className="bg-[#111114] border border-white/10 rounded-xl p-3.5">
              <div className="text-[11px] font-mono text-slate-400 uppercase">C2PA Signature</div>
              <div className="text-xs font-mono text-emerald-400 mt-1 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {verificationState === "verified" ? "ECDSA P-256 VERIFIED" : "SIGNED"}
                </span>
              </div>
            </div>
            <div className="bg-[#111114] border border-white/10 rounded-xl p-3.5">
              <div className="text-[11px] font-mono text-slate-400 uppercase">Direct Rail</div>
              <div className="text-xs font-mono text-teal-300 mt-1 truncate">{compiled.railAccountId}</div>
            </div>
            <div className="bg-[#111114] border border-white/10 rounded-xl p-3.5 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-mono text-slate-400 uppercase">Assertion</div>
                <div className="text-xs font-mono text-slate-200 mt-1">FT-2026</div>
              </div>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-teal-300 cursor-pointer"
                title="Download Signed SDK Bundle"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="bg-[#111114] border border-white/10 rounded-xl overflow-hidden">
            <div className="px-4 py-2 border-b border-white/10 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-1.5">
                {compiled.files.map((f) => (
                  <button
                    key={f.filename}
                    type="button"
                    onClick={() => setActiveFile(f.filename)}
                    className={`px-3 py-1 rounded-md text-xs font-mono flex items-center gap-1.5 cursor-pointer ${
                      activeFile === f.filename
                        ? "bg-teal-500/20 text-teal-300 border border-teal-500/30"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <FileCode2 className="w-3.5 h-3.5" />
                    <span>{f.filename}</span>
                  </button>
                ))}
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                SHA-256: {compiled.c2paManifest.sha256.slice(0, 20)}...
              </span>
            </div>
            <pre className="p-4 bg-[#09090B] text-xs font-mono text-slate-200 overflow-x-auto max-h-80 leading-relaxed">
              {activeContent}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
