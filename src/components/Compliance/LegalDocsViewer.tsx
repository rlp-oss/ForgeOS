import React, { useState } from "react";
import {
  ShieldAlert,
  FileCheck,
  Lock,
  Scale,
  Download,
  Copy,
  CheckCircle2,
  ExternalLink,
  BookOpen,
  Eye,
  Building,
  Key,
  Database,
  Globe,
  AlertTriangle,
  FileText,
  UserCheck,
} from "lucide-react";

interface LegalDoc {
  id: string;
  title: string;
  category: "Terms of Service" | "Privacy Policy" | "Security Whitepaper" | "SLA & Uptime" | "Subprocessors" | "OSS Attribution (NOTICE.txt)";
  lastUpdated: string;
  summary: string;
  content: string;
}

export const LEGAL_DOCS_DATA: LegalDoc[] = [
  {
    id: "terms-of-service",
    title: "Master Software Terms of Service & EULA",
    category: "Terms of Service",
    lastUpdated: "2026-08-17",
    summary: "Commercial licensing terms, beta tester sandbox disclaimer, IP assignment, and liability limits for apps synthesized with ReForgeOS.",
    content: `REFORGEOS ENTERPRISE MASTER SOFTWARE TERMS OF SERVICE
Last Revised: August 17, 2026

1. ACCEPTANCE OF TERMS
By accessing, synthesizing, deploying, or testing software applications created through the ReForgeOS Platform ("Platform"), you agree to be bound by these Master Terms of Service. If you are accepting on behalf of an enterprise or organization, you represent and warrant that you have full legal authority.

2. SYNTHESIZED CODE OWNERSHIP & COMMERCIAL FREEDOM
All code, software artifacts, database schemas, audio DSP modules, and digital architectures synthesized through ReForgeOS are 100% the intellectual property of the account creator. ReForgeOS asserts zero proprietary copyright claim over your synthesized client or backend codebases.

3. BETA TESTER SANDBOX & RECOVERY GUARANTEE
Beta tester and contributor access is governed under strict Omega Protocol v3.0.0-cleanroom guardrails. Access to applications in the "Testing Stage" is restricted strictly to designated whitelisted emails. Sovereign Direct-Rail (canada-rtr) settlements follow the 50% People's Covenant (50% Infrastructure & Ops, 35% Pool A Creators, 7.5% Pool B Stewards, 7.5% Pool C $FOOD/$MED).

4. AUTOMATED OPEN-SOURCE COMPLIANCE (OSPO)
Applications built through ReForgeOS utilize only permissive (MIT, Apache-2.0, BSD-3-Clause, ISC) open-source libraries. Any copyleft dependencies (GPL/AGPL) that could compromise proprietary IP are strictly quarantined and flagged by our automated Work-Checker prior to deployment.

5. LIMITATION OF LIABILITY
In no event shall ReForgeOS, its maintainers, or infrastructure providers be liable for indirect, incidental, or consequential damages resulting from downtime, container cold-starts, or third-party API rate limits.`,
  },
  {
    id: "privacy-policy",
    title: "Global Privacy Policy & GDPR/CCPA Compliance",
    category: "Privacy Policy",
    lastUpdated: "2026-08-17",
    summary: "GDPR Article 17 Right-to-be-Forgotten data purge, zero telemetry selling, cookie-less JWT auth, and encryption-at-rest standards.",
    content: `REFORGEOS GLOBAL PRIVACY POLICY & DATA PROTECTION FRAMEWORK
Last Revised: August 17, 2026

1. DATA MINIMIZATION PRINCIPLE
We adhere strictly to Article 5(1)(c) of the General Data Protection Regulation (GDPR) and the California Consumer Privacy Act (CCPA). ReForgeOS collects only data strictly necessary to facilitate tester onboarding, role authentication, and error telemetry.

2. ZERO PROPRIETARY CODE LOGGING OR AI TRAINING
ReForgeOS does NOT log, store, or train foundational AI models on your private codebases, audio assets, or business logic. All inference executes locally via loopback 127.0.0.1:11434 using DeepSeek-R1 (7B) and Llama-3.2 (3B) under Zero-Ingestion guarantees.

3. GDPR RIGHT TO BE FORGOTTEN (ARTICLE 17)
Every contributor and developer possesses the unilateral right to permanently wipe their profile, feedback submissions, and Omega contributor mapping with a single click in the Compliance Center. Once purged, cryptographic deletion is instantaneous and irreversible.

4. DATA ENCRYPTION STANDARDS
- In Transit: TLS 1.3 enforced across all container endpoints and reverse-proxy ingress routes.
- At Rest: AES-256-GCM hardware-accelerated encryption on all persistent Firestore records and Google Cloud Storage buckets.

5. COOKIE-LESS AUTHENTICATION
ReForgeOS uses ephemeral Bearer JWT tokens and WebCrypto magic-links, eliminating invasive third-party tracking cookies across all preview iframes.`,
  },
  {
    id: "security-whitepaper",
    title: "Enterprise Security Architecture & Guardrails Whitepaper",
    category: "Security Whitepaper",
    lastUpdated: "2026-08-17",
    summary: "Container isolation, port 3000 strict ingress routing, server-side secret isolation, and automated multi-AI consensus review.",
    content: `REFORGEOS ENTERPRISE SECURITY ARCHITECTURE WHITEPAPER
Version 2.6 Enterprise Edition

1. STRICT SERVER-SIDE SECRET ISOLATION
All sensitive server keys and configuration (OMEGA_GATEWAY_SECRET, LOCAL_AI_ROUTER_URL, Firebase Admin SDK credentials) are permanently sequestered in backend server environments (/api/*). Client-side bundles are scanned prior to build via @babel/parser AST quarantine to guarantee zero secret or outbound telemetry exposure.

2. CONTAINER ISOLATION & PORT 3000 INGRESS ROUTING
ReForgeOS containerizes all microservices inside isolated Google Cloud Run execution boundaries. External traffic is routed through hardened NGINX ingress proxies binding strictly to 0.0.0.0:3000. All auxiliary ports are firewalled by default.

3. 5-STAGE QUALITY & DEPLOYMENT GUARDRAILS
Every application created with ReForgeOS is subjected to mandatory quality checks before public release:
- Planning Gate: Dr. Elena Rostova (Architecture & License Integrity)
- Developing Gate: Marcus Chen (TypeScript Strictness & Server Secret Safety)
- Branding Gate: Aria Thorne (WCAG AA Accessibility & Anti-Slop UI)
- Testing Gate: Devon Vance (Beta Tester Whitelist & Sandbox Verification)
- Deployment Gate: Soren Lindqvist (Container Port 3000 & Build Validation)

4. MULTI-AI CONSENSUS & CODE AUDITING
Prior to code compilation, ReForgeOS orchestrates an autonomous Work-Checker agent that audits every generated TypeScript file against the user's prompt requirements to identify edge-case bugs and security regressions.`,
  },
  {
    id: "subprocessors",
    title: "Authorized Cloud Infrastructure & Subprocessors Ledger",
    category: "Subprocessors",
    lastUpdated: "2026-08-17",
    summary: "Official list of certified cloud infrastructure providers, payment processors, and AI model inference partners.",
    content: `REFORGEOS AUTHORIZED SUBPROCESSORS & SERVICE PROVIDERS
Current Status: Active & Audited (SOC 2 Type II / ISO 27001 Compliant)

1. CLOUD HOSTING & COMPUTE
- Provider: Google Cloud Platform (Cloud Run, Artifact Registry, Firestore)
- Location: US-East1 / US-Central1
- Purpose: Application container hosting, server execution, database persistence

2. SOVEREIGN DIRECT-RAIL & PROVENANCE INFRASTRUCTURE
- Provider: H.U.M.A.N. Omega Hub (Sovereign Direct-Rail / canada-rtr, C2PA-JUMBF-v2.1, EU-AI-ACT-ART-50-53)
- Purpose: HMAC-SHA256 signed /pay settlements, 50% People's Covenant disbursements, C2PA record sync

3. ARTIFICIAL INTELLIGENCE INFERENCE & COMPUTE PARITY
- Provider: Local Loopback Dispatcher (127.0.0.1:11434) running deepseek-r1:7b (Code/AST) and llama3.2:3b (Prose/Docs) on standard silicon today (neuromorphic ~20W target remains future R&D when hardware matures)
- Purpose: Zero-Ingestion AST code remediation, C2PA manifest verification, and developer documentation
- Policy: Strict Loopback Air-Gap (Zero external LLM egress)

4. REPO & OPEN-SOURCE DISCOVERY
- Provider: GitHub API (GitHub, Inc.)
- Purpose: Real-time OSS package discovery, star verification, SPDX license audits`,
  },
  {
    id: "sla-uptime",
    title: "Service Level Agreement (SLA) & Reliability Commitment",
    category: "SLA & Uptime",
    lastUpdated: "2026-08-17",
    summary: "99.9% uptime commitment, container auto-recovery, and disaster recovery replication policies.",
    content: `REFORGEOS SERVICE LEVEL AGREEMENT (SLA)
Effective Date: August 17, 2026

1. SERVICE AVAILABILITY COMMITMENT
ReForgeOS targets a 99.9% Monthly Uptime Percentage for all synthesized application endpoints running on Google Cloud Run.

2. CONTAINER RESTART & COLD START RECOVERY
In the event of a container lifecycle recycle, our zero-dependency bundled server (dist/server.cjs) boots in under 120ms with automatic health-check probes on /api/health.

3. DISASTER RECOVERY & DATA SNAPSHOTS
Workflow memories and configuration states are replicated across multi-region Firestore buckets with automated point-in-time recovery (PITR).`,
  },
];

export const LegalDocsViewer: React.FC = () => {
  const [selectedDocId, setSelectedDocId] = useState<string>("terms-of-service");
  const [copiedDoc, setCopiedDoc] = useState<boolean>(false);

  const activeDoc = LEGAL_DOCS_DATA.find((d) => d.id === selectedDocId) || LEGAL_DOCS_DATA[0];

  const handleCopy = () => {
    navigator.clipboard.writeText(activeDoc.content);
    setCopiedDoc(true);
    setTimeout(() => setCopiedDoc(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([activeDoc.content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${activeDoc.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#0D0D10] border border-subtle rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-400 text-[10px] font-mono uppercase tracking-wider font-bold flex items-center gap-1">
              <Scale className="w-3.5 h-3.5" />
              <span>Full Legal Compliance & Governance Suite</span>
            </span>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
              GDPR • CCPA • SOC 2 Ready
            </span>
          </div>
          <h2 className="text-xl font-serif italic text-white tracking-wide">
            Legal Agreements, Terms & Security Whitepapers
          </h2>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            All applications synthesized through ReForgeOS automatically inherit enterprise-grade legal protections, commercial OSS safety, and zero-telemetry privacy guarantees out of the box.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-mono font-medium border border-subtle flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{copiedDoc ? "Copied Document" : "Copy Text"}</span>
          </button>
          <button
            onClick={handleDownload}
            className="px-3.5 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-black text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download .txt</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Doc Selector (4 cols) & Document Reader (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Document List */}
        <div className="lg:col-span-4 space-y-2">
          <span className="text-xs font-mono text-slate-400 uppercase tracking-wider font-bold block px-1">
            Available Documents & Contracts:
          </span>

          <div className="space-y-2">
            {LEGAL_DOCS_DATA.map((doc) => {
              const isSelected = selectedDocId === doc.id;
              return (
                <button
                  key={doc.id}
                  onClick={() => setSelectedDocId(doc.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? "bg-teal-500/15 border-teal-500/40 text-teal-300 shadow-[0_0_15px_rgba(45,212,191,0.15)]"
                      : "bg-[#0A0A0C] border-subtle text-slate-300 hover:bg-white/5"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-bold text-white truncate">
                      {doc.title}
                    </span>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-slate-400 shrink-0">
                      {doc.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                    {doc.summary}
                  </p>
                  <div className="mt-2 text-[10px] font-mono text-slate-500 flex items-center justify-between">
                    <span>Revised: {doc.lastUpdated}</span>
                    <span className="text-teal-400 flex items-center gap-0.5">
                      <span>View</span>
                      <span>→</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Active Document Content Reader */}
        <div className="lg:col-span-8 bg-[#0A0A0C] border border-subtle rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-subtle pb-3 flex-wrap gap-2">
            <div className="space-y-0.5">
              <span className="text-[10px] font-mono uppercase text-teal-400 tracking-wider">
                Official ReForgeOS Legal Document
              </span>
              <h3 className="text-base font-bold text-white font-serif tracking-wide">
                {activeDoc.title}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-500">
                Category: {activeDoc.category}
              </span>
            </div>
          </div>

          {/* Document Body */}
          <div className="bg-[#050507] border border-subtle rounded-xl p-4 font-mono text-xs text-slate-300 whitespace-pre-wrap leading-relaxed max-h-[500px] overflow-y-auto select-text shadow-inner">
            {activeDoc.content}
          </div>

          <div className="p-3 bg-[#0D0D10] border border-subtle rounded-xl flex items-center justify-between text-xs font-mono text-slate-400 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Certified Valid for All Commercial Deployments</span>
            </div>
            <span>Auto-Appended to Build Manifests</span>
          </div>
        </div>
      </div>
    </div>
  );
};
