import axios, { AxiosInstance } from "axios";
import {
  Tester,
  ContributorRole,
  FeedbackItem,
  BroadcastMessage,
  OssRecommendation,
  GeneratedApp,
  EnhancedCodeResult,
  LicenseComplianceReport,
  OmegaRailMetrics,
  OmegaWebhookEvent,
  OmegaCheckoutSessionResponse,
  FeedbackFixResult,
  MagicLinkResponse,
  MaintainerRoyalty,
  RoyaltyPoolSummary,
  RoyaltyPayoutTransaction,
  AppConsultationPlan,
  WorkflowMemoryRecord,
  WorkflowBackupPayload,
  RollbackAuditResult,
  AstScanResult,
  ForgeSignoffRecord,
  EngineAPIKeyStatus,
} from "../types";
import { resolveOmegaHubUrl, C2PAManifestRecord } from "../utils/omega";
import {
  consultAppWithBrowserOllama,
  buildAppWithBrowserOllama,
  coProduceAppWithBrowserOllama,
} from "./localOllama";

let lastOllamaNotice: string | null = null;
export function getLastOllamaNotice(): string | null {
  return lastOllamaNotice;
}
export function clearLastOllamaNotice(): void {
  lastOllamaNotice = null;
}

/**
 * Backend API Client using Axios
 * Automatically resolves relative API routes via Vite Express server
 */
const api: AxiosInstance = axios.create({
  baseURL: "/api",
  timeout: 90000,
  headers: {
    "Content-Type": "application/json",
  },
});

// ==========================================
// CONTRIBUTOR ONBOARDING & ACCESS MANAGEMENT
// ==========================================

export async function getTesters(): Promise<Tester[]> {
  const res = await api.get<{ success: boolean; testers: Tester[] }>("/testers");
  return res.data.testers;
}

export interface OnboardTesterPayload {
  name: string;
  email: string;
  contributor_role?: ContributorRole;
  corridor?: string;
  app_access_list: string[];
  initial_tier?: "active" | "trialing" | "past_due" | "canceled" | "incomplete";
  notes?: string;
  consent_agreed?: boolean;
}

export async function onboardTester(
  payload: OnboardTesterPayload
): Promise<{
  success: boolean;
  tester: Tester;
  email_dispatched: any;
  omega_registration?: any;
  message: string;
}> {
  const res = await api.post("/testers/onboard", {
    ...payload,
    omega_url: resolveOmegaHubUrl(),
  });
  return res.data;
}

export async function updateTesterAccess(
  id: string,
  app_access_list: string[]
): Promise<{ success: boolean; tester: Tester; message: string }> {
  const res = await api.put(`/testers/${id}/access`, { app_access_list });
  return res.data;
}

export async function resetContributorSession(
  id: string,
  new_status: "active" | "trialing" | "past_due" | "canceled" | "incomplete" = "active"
): Promise<{ success: boolean; tester: Tester; reset_audit: any; message: string }> {
  const res = await api.post(`/omega/contributors/${id}/reset`, {
    new_status,
    omega_url: resolveOmegaHubUrl(),
  });
  return res.data;
}

export async function generateMagicLink(id: string): Promise<MagicLinkResponse> {
  const res = await api.post<MagicLinkResponse & { success: boolean }>(`/testers/${id}/magic-link`);
  return res.data;
}

export async function toggleUnsubscribe(id: string): Promise<{ success: boolean; tester: Tester; message: string }> {
  const res = await api.post(`/testers/${id}/toggle-unsubscribe`);
  return res.data;
}

export async function purgeTesterGdpr(id: string): Promise<{ success: boolean; message: string; purge_audit: any }> {
  const res = await api.delete(`/testers/${id}/gdpr-purge`);
  return res.data;
}

export async function deleteTester(id: string): Promise<{ success: boolean; message: string }> {
  const res = await api.delete(`/testers/${id}`);
  return res.data;
}

// ==========================================
// FEEDBACK PORTAL & AUTO-FIX
// ==========================================

export async function getFeedback(appName?: string): Promise<FeedbackItem[]> {
  const params = appName && appName !== "All" ? { app_name: appName } : {};
  const res = await api.get<{ success: boolean; feedback: FeedbackItem[] }>("/feedback", { params });
  return res.data.feedback;
}

export interface CreateFeedbackPayload {
  tester_id?: string;
  app_name: string;
  category: "Bug" | "Feature" | "UX" | "Performance" | "General";
  rating: number;
  message: string;
}

export async function submitFeedback(payload: CreateFeedbackPayload): Promise<FeedbackItem> {
  const res = await api.post<{ success: boolean; feedback: FeedbackItem }>("/feedback", payload);
  return res.data.feedback;
}

export async function replyFeedback(
  id: string,
  admin_reply: string,
  status?: "Open" | "In Review" | "Resolved"
): Promise<FeedbackItem> {
  const res = await api.put<{ success: boolean; feedback: FeedbackItem }>(`/feedback/${id}/reply`, {
    admin_reply,
    status,
  });
  return res.data.feedback;
}

export async function autoFixFeedbackCode(
  feedback_id: string,
  target_file_content: string,
  filename?: string
): Promise<FeedbackFixResult> {
  const res = await api.post<{ success: boolean; result: FeedbackFixResult }>(
    "/local-ai/feedback-to-code",
    { feedback_id, target_file_content, filename }
  );
  return res.data.result;
}

// ==========================================
// BROADCAST ENGINE
// ==========================================

export interface SendBroadcastPayload {
  target_app: string;
  subject: string;
  content: string;
  priority: "Normal" | "Urgent" | "Feature Update" | "Sandbox Notice";
  includes_unsubscribe_footer?: boolean;
}

export async function sendBroadcast(
  payload: SendBroadcastPayload
): Promise<{ success: boolean; broadcast: BroadcastMessage; message: string }> {
  const res = await api.post("/broadcast", payload);
  return res.data;
}

export async function getBroadcasts(): Promise<BroadcastMessage[]> {
  const res = await api.get<{ success: boolean; broadcasts: BroadcastMessage[] }>("/broadcast");
  return res.data.broadcasts;
}

// ==========================================
// SOVEREIGN DIRECT-RAIL & OMEGA TELEMETRY
// ==========================================

export async function getOmegaTelemetry(): Promise<{
  success: boolean;
  metrics: OmegaRailMetrics;
  webhooks: OmegaWebhookEvent[];
}> {
  const res = await api.get<{
    success: boolean;
    metrics: OmegaRailMetrics;
    webhooks: OmegaWebhookEvent[];
  }>("/omega/telemetry", {
    params: { omega_url: resolveOmegaHubUrl() },
  });
  return { success: res.data.success, metrics: res.data.metrics, webhooks: res.data.webhooks };
}

export async function createOmegaCheckoutSession(payload: {
  plan: string;
  target: string;
  amount_cents: number;
  email: string;
  user_id: string;
  corridor?: string;
  return_url?: string;
  cancel_url?: string;
}): Promise<OmegaCheckoutSessionResponse> {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const res = await api.post<OmegaCheckoutSessionResponse>("/omega/checkout-session", {
    ...payload,
    return_url: payload.return_url || `${origin}/`,
    cancel_url: payload.cancel_url || `${origin}/`,
    omega_url: resolveOmegaHubUrl(),
  });
  return res.data;
}

export async function simulateSignedOmegaWebhook(payload: {
  session_id?: string;
  plan?: string;
  amount_cents: number;
  email?: string;
  user_id?: string;
  corridor?: string;
}): Promise<{ success: boolean; event?: OmegaWebhookEvent; webhook_record?: OmegaWebhookEvent; message: string }> {
  const res = await api.post("/omega/webhook/test-dispatch", payload);
  return res.data;
}

export async function getC2PARecords(): Promise<C2PAManifestRecord[]> {
  const res = await api.get<{ success: boolean; records: C2PAManifestRecord[] }>(
    "/fleet/forge-os/records"
  );
  return res.data.records;
}

// ==========================================
// OSPO COMPLIANCE SCANNER
// ==========================================

export async function scanLicenseCompliance(packages?: string[]): Promise<LicenseComplianceReport> {
  const res = await api.post<{ success: boolean; report: LicenseComplianceReport }>("/compliance/licenses", { packages });
  return res.data.report;
}

// ==========================================
// LOCAL DUAL-MODEL ENGINE (DEEPSEEK-R1 + LLAMA-3.2 @ 127.0.0.1:11434)
// ==========================================

export async function consultApp(prompt: string): Promise<AppConsultationPlan> {
  lastOllamaNotice = null;
  try {
    const localResult = await consultAppWithBrowserOllama(prompt);
    if (localResult?.consultation) {
      return localResult.consultation;
    }
  } catch (err: any) {
    lastOllamaNotice = `PC Ollama consult failed (${err?.message || "unknown error"}); used Cleanroom Architect instead.`;
    console.warn("Browser-direct Ollama consult skipped:", err);
  }
  const res = await api.post<{ success: boolean; consultation: AppConsultationPlan }>(
    "/local-ai/consult-app",
    { prompt }
  );
  return res.data.consultation;
}

export async function suggestOss(
  query: string,
  appType?: string
): Promise<OssRecommendation[]> {
  const res = await api.post<{ success: boolean; data: OssRecommendation[] }>(
    "/local-ai/suggest-oss",
    { query, appType }
  );
  return res.data.data;
}

export async function buildApp(
  prompt: string,
  selected_oss: string[],
  target_platform?: string
): Promise<GeneratedApp> {
  lastOllamaNotice = null;
  try {
    const localResult = await buildAppWithBrowserOllama({
      prompt,
      selected_oss,
      target_platform,
    });
    if (localResult?.app) {
      return localResult.app;
    }
  } catch (err: any) {
    lastOllamaNotice = `PC Ollama build failed (${err?.message || "unknown error"}); used Cleanroom Synthesizer instead.`;
    console.warn("Browser-direct Ollama build skipped:", err);
  }
  const res = await api.post<{ success: boolean; data: GeneratedApp }>("/local-ai/build-app", {
    prompt,
    selected_oss,
    target_platform,
  });
  return res.data.data;
}

export async function enhanceOssCode(
  original_code: string,
  context?: string,
  target_enhancements?: string
): Promise<EnhancedCodeResult> {
  const res = await api.post<{ success: boolean; data: EnhancedCodeResult }>(
    "/local-ai/enhance-oss-code",
    { original_code, context, target_enhancements }
  );
  return res.data.data;
}

// ==========================================
// FORGEOS AST QUARANTINE, SIGN-OFF & SDK COMPILER
// ==========================================

export async function scanAstCode(code: string, filename = "module.ts"): Promise<AstScanResult> {
  const res = await api.post<{ success: boolean; scan: AstScanResult }>("/ast/scan", {
    code,
    filename,
  });
  return res.data.scan;
}

export async function remediateAstCode(code: string, filename = "module.ts"): Promise<AstScanResult> {
  const res = await api.post<{ success: boolean; scan: AstScanResult }>("/ast/remediate", {
    code,
    filename,
  });
  return res.data.scan;
}

export async function submitForgeSignoff(payload: {
  developerName: string;
  developerEmail: string;
  appId: string;
  railAccountId: string;
  srkKeyId: string;
  srkPublicKeyJwk: string;
  covenantAccepted: boolean;
}): Promise<ForgeSignoffRecord> {
  const res = await api.post<{ success: boolean; signoff: ForgeSignoffRecord }>(
    "/forgeos/signoff",
    payload
  );
  return res.data.signoff;
}

export async function validateRoyaltyKey(srkKeyId: string): Promise<{
  success: boolean;
  valid: boolean;
  registeredInLedger: boolean;
  curve: string;
  signoff: ForgeSignoffRecord | null;
}> {
  const res = await api.post("/forgeos/validate-key", { srkKeyId });
  return res.data;
}

export async function compileDeveloperSdk(payload: {
  appId: string;
  developerName: string;
  railAccountId: string;
  srkKeyId: string;
}) {
  const res = await api.post("/sdk/compile", {
    ...payload,
    omega_url: resolveOmegaHubUrl(),
  });
  return res.data;
}

export async function exportProjectBundle(
  app_name: string,
  files: any[],
  selected_oss?: string[]
): Promise<any> {
  const res = await api.post("/export-bundle", { app_name, files, selected_oss });
  return res.data;
}

// ==========================================
// 50% PEOPLE'S COVENANT ROYALTIES & DIRECT-RAIL
// ==========================================

export async function getRoyaltyLedger(): Promise<{
  pool_summary: RoyaltyPoolSummary;
  maintainers: MaintainerRoyalty[];
  transactions: RoyaltyPayoutTransaction[];
}> {
  const res = await api.get<{
    success: boolean;
    pool_summary: RoyaltyPoolSummary;
    maintainers: MaintainerRoyalty[];
    transactions: RoyaltyPayoutTransaction[];
  }>("/royalties/ledger");
  return res.data;
}

export async function allocateRoyaltyRevenue(
  revenue_amount_usd: number,
  corridor?: string
): Promise<{ success: boolean; message: string; maintainers: MaintainerRoyalty[]; split: any }> {
  const res = await api.post("/royalties/allocate-revenue", {
    revenue_amount_usd,
    corridor,
  });
  return res.data;
}

export async function verifyMaintainerGithub(
  id: string,
  github_username: string
): Promise<{ success: boolean; message: string; maintainer: MaintainerRoyalty }> {
  const res = await api.post(`/royalties/${id}/verify-github-claim`, { github_username });
  return res.data;
}

export async function connectMaintainerDirectRail(
  id: string,
  country: string,
  tax_type: string
): Promise<{ success: boolean; message: string; maintainer: MaintainerRoyalty }> {
  const res = await api.post(`/royalties/${id}/connect-rail`, { country, tax_type });
  return res.data;
}

export async function dispatchMaintainerPayout(
  id: string
): Promise<{
  success: boolean;
  message: string;
  transaction: RoyaltyPayoutTransaction;
  maintainer: MaintainerRoyalty;
}> {
  const res = await api.post(`/royalties/${id}/dispatch-payout`);
  return res.data;
}

export async function addRoyaltyPackage(data: {
  package_name: string;
  repo_url: string;
  author_name: string;
  weight_pct: number;
  license: string;
}): Promise<{ success: boolean; message: string; maintainer: MaintainerRoyalty }> {
  const res = await api.post("/royalties/add-package", data);
  return res.data;
}

// ==========================================
// 10. WORKFLOW MEMORY & DATABASE BACKUP ENGINE
// ==========================================

export async function getWorkflowHistory(params?: {
  category?: string;
  search?: string;
}): Promise<WorkflowMemoryRecord[]> {
  const res = await api.get<{ success: boolean; workflows: WorkflowMemoryRecord[] }>("/workflows/history", {
    params,
  });
  return res.data.workflows;
}

export async function backupWorkflowSnapshot(
  payload: WorkflowBackupPayload
): Promise<{ success: boolean; message: string; snapshot: WorkflowMemoryRecord }> {
  const res = await api.post("/workflows/backup", payload);
  return res.data;
}

export async function rollbackWorkflow(
  id: string,
  reason?: string
): Promise<RollbackAuditResult> {
  const res = await api.post(`/workflows/${id}/rollback`, { reason });
  return res.data;
}

export async function toggleWorkflowPin(
  id: string
): Promise<{ success: boolean; snapshot: WorkflowMemoryRecord }> {
  const res = await api.post(`/workflows/${id}/toggle-pin`);
  return res.data;
}

export async function deleteWorkflowSnapshot(
  id: string
): Promise<{ success: boolean; message: string }> {
  const res = await api.delete(`/workflows/${id}`);
  return res.data;
}

export async function exportWorkflowLedger(): Promise<{
  success: boolean;
  ledger_json: string;
  total_snapshots: number;
  exported_at: string;
}> {
  const res = await api.get("/workflows/export-ledger");
  return res.data;
}

// ==========================================
// MULTI-AI CO-PRODUCTION ENGINE APIS
// ==========================================

export async function getAIEnginesStatus(): Promise<{
  success: boolean;
  total_engines: number;
  active_native_engines: number;
  status: EngineAPIKeyStatus;
}> {
  const res = await api.get("/ai/engines/status");
  return res.data;
}

export async function coProduceApp(payload: {
  prompt: string;
  targetPlatform?: string;
  pipelineMode?: string;
}): Promise<any> {
  try {
    const localCoProd = await coProduceAppWithBrowserOllama(payload);
    if (localCoProd?.success && localCoProd.final_app) {
      return localCoProd;
    }
  } catch (err) {
    console.warn("Browser-direct Ollama co-produce skipped:", err);
  }
  const res = await api.post("/ai/co-produce", payload);
  return res.data;
}

// ==========================================
// SCREEN RECORDING MULTIMODAL BUG FIXER API
// ==========================================

export async function diagnoseVideoBugReport(payload: {
  notes: string;
  fileName?: string;
  fileSize?: number;
  currentApp?: GeneratedApp | null;
}): Promise<any> {
  const res = await api.post("/ai/diagnose-video-bug", payload);
  return res.data;
}

// ==========================================
// VERIFICATION WORK-CHECKER AGENT API
// ==========================================

export async function runVerificationAudit(payload: {
  user_prompt: string;
  app: GeneratedApp | null;
}): Promise<any> {
  const res = await api.post("/ai/verification/audit", payload);
  return res.data;
}

export async function applyVerificationFix(payload: {
  user_prompt: string;
  app: GeneratedApp | null;
  audit: any;
}): Promise<any> {
  const res = await api.post("/ai/verification/apply-fix", payload);
  return res.data;
}

// ==========================================
// SUGGESTION & INDUSTRY PROBLEM SOLVER API
// ==========================================

export async function runSuggestionAnalysis(payload: {
  user_prompt: string;
  app: GeneratedApp | null;
}): Promise<any> {
  const res = await api.post("/ai/suggestions/analyze", payload);
  return res.data;
}

export async function applyHybridIndustryUpgrade(payload: {
  user_prompt: string;
  app: GeneratedApp | null;
  selected_improvements: string[];
  hybrid_vision: any;
}): Promise<any> {
  const res = await api.post("/ai/suggestions/apply-hybrid-upgrade", payload);
  return res.data;
}

// ==========================================
// REAL SOUND / TIMBRE AI GENERATOR API
// ==========================================

export async function synthesizeRealPromptSound(payload: {
  prompt: string;
}): Promise<any> {
  const res = await api.post("/ai/synthesize-timbre", payload);
  return res.data;
}

export default api;
