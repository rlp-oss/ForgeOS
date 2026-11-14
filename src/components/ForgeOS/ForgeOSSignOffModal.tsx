import React, { useState, useRef } from "react";
import { Shield, KeyRound, CheckCircle2, X, Lock, ScrollText } from "lucide-react";
import type { ForgeSignoffRecord } from "../../types";
import { mintSovereignRoyaltyKeyPair, type SovereignRoyaltyKeyPair } from "../../services/C2PASignerService";
import { submitForgeSignoff } from "../../services/api";
import { saveForgeSignoffToFirestore } from "../../services/firebase";
import { useFirebase } from "../../context/FirebaseContext";

interface ForgeOSSignOffModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSigned: (record: ForgeSignoffRecord, srk: SovereignRoyaltyKeyPair) => void;
}

const COVENANT_TEXT = `H.U.M.A.N. INITIATIVE — FORGEOS CLEANROOM & 50% PEOPLE'S COVENANT (v3.0-cleanroom)

1. ZERO-INGESTION CLEANROOM EXECUTION
All code, prompts, AST syntax trees, and repository artifacts processed inside ForgeOS remain strictly on loopback inference (127.0.0.1:11434) using DeepSeek-R1 (7B) for code/AST compilation and Llama-3.2 (3B) for developer prose and technical commentary. No external cloud LLM endpoints or shadow telemetry collectors are permitted.

2. MANDATORY AST TELEMETRY & COPYLEFT QUARANTINE
Every generated or imported TypeScript module is scanned via @babel/parser before compilation or SDK emission. Any unverified outbound network call (fetch/WebSocket/sendBeacon), exposed secret token, or incompatible strong copyleft risk is isolated in quarantine until remediated.

3. 50% PEOPLE'S COVENANT NON-CUSTODIAL SPLIT
All commercial revenue processed on Sovereign Direct-Rail (canada-rtr) obeys fixed non-custodial arithmetic:
- 50.0% Infrastructure & Cleanroom Operations (gross * 0.50)
- 50.0% Society Covenant Fund (gross - ops):
    • Pool A — Creators & Upstream OSS Maintainers: 70% of Society Fund (35.0% of gross)
    • Pool B — Commons Stewards & Infrastructure: 15% of Society Fund (7.5% of gross)
    • Pool C — Humanitarian Aid ($FOOD / $MED): 15% of Society Fund (7.5% of gross)

4. CRYPTOGRAPHIC PROVENANCE (C2PA-JUMBF-v2.1 & ECDSA P-256)
Signing this agreement mints a local ECDSA P-256 (prime256v1) Sovereign Royalty Key (SRK). Every compiled @human/core-protocol SDK package and exported deliverable is hashed in SHA-256 and signed against EU AI Act Article 50-53 transparency assertions (FT-2026).

5. HARDWARE ROADMAP ACCURACY
Local quantized inference executes on standard consumer/workstation silicon today. Neuromorphic acceleration (~20W target) represents future R&D when dedicated hardware matures.`;

export const ForgeOSSignOffModal: React.FC<ForgeOSSignOffModalProps> = ({
  isOpen,
  onClose,
  onSigned,
}) => {
  const { firebaseUser } = useFirebase();
  const scrollBoxRef = useRef<HTMLDivElement>(null);
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [developerName, setDeveloperName] = useState(firebaseUser?.displayName || "Cleanroom Maintainer");
  const [developerEmail, setDeveloperEmail] = useState(firebaseUser?.email || "dev@human-cleanroom.local");
  const [appId, setAppId] = useState("forge-os");
  const [railAccountId, setRailAccountId] = useState("canada-rtr-srk-node-01");
  const [isMinting, setIsMinting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleScroll = () => {
    const el = scrollBoxRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 16) {
      setHasScrolledToBottom(true);
    }
  };

  const handleSignAndMint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasScrolledToBottom) return;
    setErrorMsg(null);
    setIsMinting(true);

    try {
      const srk = await mintSovereignRoyaltyKeyPair();
      const record = await submitForgeSignoff({
        developerName: developerName.trim(),
        developerEmail: developerEmail.trim(),
        appId: appId.trim() || "forge-os",
        railAccountId: railAccountId.trim(),
        srkKeyId: srk.srkKeyId,
        srkPublicKeyJwk: srk.publicKeyJwk,
        covenantAccepted: true,
      });

      if (firebaseUser?.emailVerified) {
        await saveForgeSignoffToFirestore(record).catch(() => undefined);
      }

      onSigned(record, srk);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to mint SRK and commit Covenant sign-off.");
    } finally {
      setIsMinting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#111114] border border-white/15 rounded-2xl overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-teal-400" />
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Developer Onboarding &amp; 50% Covenant Sign-Off
              </h2>
              <p className="text-xs text-slate-400">
                Scroll to the bottom to unlock ECDSA P-256 (prime256v1) SRK key minting
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSignAndMint} className="p-6 space-y-5">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <ScrollText className="w-3.5 h-3.5 text-teal-400" />
                50% People&apos;s Covenant Agreement
              </span>
              <span className="text-xs font-mono text-slate-400">
                {hasScrolledToBottom ? "Read verified — Signing unlocked" : "Scroll to bottom to unlock"}
              </span>
            </div>
            <div
              ref={scrollBoxRef}
              onScroll={handleScroll}
              className="h-48 overflow-y-auto bg-[#09090B] border border-white/10 rounded-xl p-4 text-xs font-mono leading-relaxed text-slate-300 whitespace-pre-wrap"
            >
              {COVENANT_TEXT}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">Developer Name</label>
              <input
                type="text"
                required
                value={developerName}
                onChange={(e) => setDeveloperName(e.target.value)}
                className="w-full bg-[#09090B] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">Verified Email</label>
              <input
                type="email"
                required
                value={developerEmail}
                onChange={(e) => setDeveloperEmail(e.target.value)}
                className="w-full bg-[#09090B] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">Fleet App Target</label>
              <select
                value={appId}
                onChange={(e) => setAppId(e.target.value)}
                className="w-full bg-[#09090B] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
              >
                <option value="forge-os">forge-os (Execution Gateway)</option>
                <option value="tome-crafter">tome-crafter</option>
                <option value="rlm-pro-studio">rlm-pro-studio</option>
                <option value="rl-easy-flow">rl-easy-flow</option>
                <option value="human-console">human-console</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">Direct-Rail Account (canada-rtr)</label>
              <input
                type="text"
                required
                value={railAccountId}
                onChange={(e) => setRailAccountId(e.target.value)}
                className="w-full bg-[#09090B] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-white/10">
            <span className="text-xs text-slate-400 flex items-center gap-1.5 font-mono">
              {hasScrolledToBottom ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>P-256 (prime256v1) Keygen Ready</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4 text-amber-400" />
                  <span>Read complete Covenant above</span>
                </>
              )}
            </span>

            <button
              type="submit"
              disabled={!hasScrolledToBottom || isMinting}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wider flex items-center gap-2 transition cursor-pointer ${
                hasScrolledToBottom && !isMinting
                  ? "bg-teal-500 hover:bg-teal-400 text-black"
                  : "bg-white/5 text-slate-500 cursor-not-allowed"
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>{isMinting ? "MINTING SRK..." : "SIGN COVENANT & MINT SRK"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
