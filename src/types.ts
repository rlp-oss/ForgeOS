export interface ProbingQuestion {
  id: string;
  question: string;
  context: string;
  options: {
    id: string;
    label: string;
    description?: string;
  }[];
  selected_option_id?: string;
  custom_answer?: string;
}

export interface CuratedOssPackage {
  package_name: string;
  repo_url: string;
  stars: string;
  category: string;
  role_in_app: string;
  why_recommended: string;
  license: string;
  is_selected: boolean;
}

export interface AppConsultationPlan {
  user_initial_prompt: string;
  interpreted_title: string;
  vision_summary: string;
  suggested_features: {
    id: string;
    title: string;
    description: string;
    is_enabled: boolean;
  }[];
  probing_questions: ProbingQuestion[];
  curated_oss_stack: CuratedOssPackage[];
  architecture_notes: string[];
}

export type NavigationTab = "builder" | "forge-ops" | "testers" | "broadcast" | "feedback" | "sovereign-rail" | "compliance" | "royalties";

export type ContributorRole = "$FOOD" | "$MED" | "$CREW" | "Developer";

export interface Tester {
  id: string;
  name: string;
  email: string;
  contributor_role?: ContributorRole;
  corridor?: string;
  app_access_list: string[];
  current_subscription_status: "active" | "trialing" | "past_due" | "canceled" | "incomplete";
  omega_contributor_id: string;
  welcome_email_sent: boolean;
  joined_date: string;
  last_active: string;
  notes?: string;
  // Compliance & Security extensions
  consent_logged?: boolean;
  consent_timestamp?: string;
  unsubscribed?: boolean;
  magic_token?: string;
  magic_token_expires?: string;
}

export interface FeedbackItem {
  id: string;
  tester_id: string;
  tester_name: string;
  tester_email: string;
  app_name: string;
  category: "Bug" | "Feature" | "UX" | "Performance" | "General";
  rating: number;
  message: string;
  status: "Open" | "In Review" | "Resolved";
  created_at: string;
  admin_reply?: string;
  // AI Refactor association
  auto_fix_applied?: boolean;
  auto_fix_summary?: string;
}

export interface BroadcastMessage {
  id: string;
  target_app: string;
  subject: string;
  content: string;
  priority: "Normal" | "Urgent" | "Feature Update" | "Sandbox Notice";
  sent_at: string;
  recipients_count: number;
  recipient_emails: string[];
  includes_unsubscribe_footer?: boolean;
}

export interface OssRecommendation {
  package_name: string;
  display_title: string;
  github_stars: string;
  license: string;
  license_type?: "Permissive (Commercial Safe)" | "Notice Required" | "Copyleft (Legal Risk)" | "Weak Copyleft";
  license_risk_level?: "low" | "medium" | "high";
  category: string;
  why_recommended: string;
  integration_snippet: string;
  potential_adjustments: string;
  is_selected?: boolean;
}

export interface GeneratedFile {
  filename: string;
  language: string;
  content: string;
  description?: string;
}

export interface WorkflowStep {
  step_name: string;
  description: string;
  status: "pending" | "running" | "completed" | "enhanced";
}

export interface GeneratedApp {
  appName: string;
  summary: string;
  appCategory?: string;
  previewHtml?: string;
  oss_integrated: string[];
  workflow_steps: WorkflowStep[];
  files: GeneratedFile[];
  performance_score?: number;
  architecture_highlights?: string[];
  created_at?: string;
}

export interface CodeOptimization {
  category: string;
  before: string;
  after: string;
  impact: string;
}

export interface EnhancedCodeResult {
  improved_code: string;
  optimizations: CodeOptimization[];
  performance_gain_pct: number;
  summary: string;
}

// OSPO & Legal Compliance
export interface LicenseComplianceReport {
  overall_risk: "LOW_RISK" | "MEDIUM_RISK" | "HIGH_RISK";
  commercial_readiness_score: number;
  packages_scanned: number;
  license_breakdown: {
    permissive_count: number;
    notice_required_count: number;
    copyleft_count: number;
  };
  attributions: {
    package_name: string;
    license: string;
    copyright_holder: string;
    spdx_id: string;
    risk_level: "low" | "medium" | "high";
    guidance: string;
  }[];
  notice_file_content: string;
  disclaimer: string;
}

// Sovereign Direct-Rail Telemetry & Webhooks
export interface OmegaRailMetrics {
  current_time?: string;
  rail: string;
  corridor: string;
  omega_hub_url: string;
  sdk_version?: string;
  app_id?: string;
  code?: string;
  active_contributor_count: number;
  past_due_count: number;
  trialing_count: number;
  canceled_count?: number;
  processed_volume_usd: number;
  ops_allocation_usd: number;
  society_covenant_fund_usd: number;
  pool_a_creators_usd: number;
  pool_b_stewards_usd: number;
  pool_c_humanitarian_usd: number;
  c2pa_records_count?: number;
}

export interface OmegaWebhookEvent {
  id: string;
  event_type: string;
  contributor_id: string;
  contributor_name: string;
  timestamp: string;
  payload_summary: string;
  status: "delivered" | "verified" | "retrying" | "acknowledged";
  signature_verified?: boolean;
  corridor?: string;
  amount_cents?: number;
}

export interface OmegaCheckoutSessionResponse {
  success: boolean;
  checkoutUrl: string;
  session_id: string;
  sig: string;
  omegaHubUrl: string;
  params: Record<string, string>;
}

// Feedback-to-Code Fix Result
export interface FeedbackFixResult {
  feedback_id: string;
  root_cause_analysis: string;
  diff_summary: string;
  updated_file: string;
  patched_code: string;
  verification_notes: string;
}

// Magic Link
export interface MagicLinkResponse {
  tester_id: string;
  tester_email: string;
  magic_url: string;
  token: string;
  expires_in_hours: number;
  qr_code_mock: string;
}

// Open-Source Royalty & 50% People's Covenant Direct-Rail Types
export interface MaintainerRoyalty {
  id: string;
  package_name: string;
  repo_url: string;
  repo_owner: string;
  author_name: string;
  author_avatar?: string;
  weight_pct: number;
  accrued_amount_usd: number;
  paid_amount_usd: number;
  payout_threshold_usd: number;
  status: "Accumulating" | "Threshold Reached" | "Claimed & Connected" | "Dispatched";
  claim_token: string;
  github_verified_user?: string;
  rail_account_id?: string;
  tax_form_status: "W-9 Verified" | "W-8BEN Verified" | "Pending";
  payout_country: string;
  last_payout_date?: string;
  license: string;
}

export interface RoyaltyPoolSummary {
  allocation_percentage: number; // 50% People's Covenant Society Fund (35% Pool A Creators / 7.5% Pool B / 7.5% Pool C)
  total_revenue_processed_usd: number;
  total_royalty_allocated_usd: number;
  total_royalty_paid_usd: number;
  pending_escrow_usd: number;
  ops_allocation_usd: number;
  society_covenant_fund_usd: number;
  pool_a_creators_usd: number;
  pool_b_stewards_usd: number;
  pool_c_humanitarian_usd: number;
  active_maintainers_count: number;
  connected_rail_accounts_count: number;
  tax_compliance_rate_pct: number;
}

export interface RoyaltyPayoutTransaction {
  id: string;
  maintainer_id: string;
  package_name: string;
  amount_usd: number;
  rail_transfer_id: string;
  destination_account: string;
  status: "succeeded" | "in_transit" | "failed";
  created_at: string;
  tax_withholding_usd: number;
  github_claimant: string;
}

export interface SavedIdeaRecord {
  id: string;
  timestamp: string;
  prompt: string;
  stage: "prompt" | "consultation" | "built";
  title?: string;
  summary?: string;
  consultationPlan?: AppConsultationPlan;
  generatedApp?: GeneratedApp;
}

// Workflow Memory & Account Database Backup Ledger
export interface WorkflowMemoryRecord {
  id: string;
  version_tag: string; // e.g. "v1.0.0", "v1.1.2", "v2.0.0"
  timestamp: string;
  milestone_name: string;
  category: "Sound Synth" | "App Architecture" | "Code Generation" | "Consultation" | "Optimizer" | "Manual Checkpoint" | "System Rollback" | "Multi-AI Co-Production" | "Autonomous Verification" | "Industry Problem Solver" | "Self-Healing Engine";

  prompt: string;

  change_summary: string;
  stage: "prompt" | "consultation" | "built";

  consultation_plan?: AppConsultationPlan;
  generated_app?: GeneratedApp;
  sound_profile_snapshot?: {
    name: string;
    description: string;
    waveform: string;
    filterType: string;
    filterFreq: number;
    distortion: number;
    harmonicRatios: number[];
  };
  dsp_tuning?: {
    tempo: number;
    reverb: number;
    activeNotesCount?: number;
  };
  metrics?: {
    files_count: number;
    lines_of_code: number;
    oss_packages_count: number;
    performance_score: number;
  };
  author: string;
  synced_to_cloud: boolean;
  backup_hash: string;
  is_pinned?: boolean;
}

export interface WorkflowBackupPayload {
  milestone_name: string;
  category: WorkflowMemoryRecord["category"];
  prompt: string;
  change_summary: string;
  stage: "prompt" | "consultation" | "built";
  consultation_plan?: AppConsultationPlan;
  generated_app?: GeneratedApp;
  sound_profile_snapshot?: any;
  dsp_tuning?: any;
  author?: string;
}

export interface RollbackAuditResult {
  success: boolean;
  message: string;
  restored_snapshot: WorkflowMemoryRecord;
  audit_entry_id: string;
  previous_version: string;
  restored_version: string;
}

// ==========================================
// DUAL-MODEL LOCAL INFERENCE DISPATCHER (127.0.0.1:11434)
// ==========================================

export type AIEngineProvider = "deepseek-r1" | "llama-3.2";
export type AIEngineRole = "ast_architect" | "code_remediator" | "prose_narrator" | "security_auditor";

export interface AIEngineConfig {
  id: string;
  name: string;
  provider: AIEngineProvider;
  role: AIEngineRole;
  model: string;
  endpoint: string;
  avatar_color: string;
  tagline: string;
  is_active: boolean;
  has_key?: boolean;
}

export interface AgentPeerMessage {
  id: string;
  engine_id: string;
  engine_name: string;
  provider: AIEngineProvider;
  role: AIEngineRole;
  phase: "AST Analysis & LDM Check" | "DeepSeek-R1 Remediation" | "Llama-3.2 Documentation" | "Cleanroom Synthesis";
  thought_process: string;
  proposed_patch_summary?: string;
  critique_rating?: number; // 1-10
  security_grade?: string; // 'A+', 'A', 'B', 'C'
  code_snippet?: string;
  timestamp: string;
}

export type CoProductionPipelineMode =
  | "dual_local_dispatcher" // DeepSeek-R1 (Code/AST) + Llama-3.2 (Prose/Docs)
  | "deepseek_ast_quarantine" // DeepSeek-R1 AST Quarantine & Remediation Focus
  | "llama_prose_mirror"; // Llama-3.2 Narrative & Technical Documentation Focus

export interface CoProductionRequest {
  prompt: string;
  targetPlatform?: string;
  pipelineMode: CoProductionPipelineMode;
  engines?: AIEngineConfig[];
  requireCodeAudit?: boolean;
  enableSoundDesign?: boolean;
}

export interface CoProductionResponse {
  success: boolean;
  final_app: GeneratedApp;
  peer_messages: AgentPeerMessage[];
  consensus_summary: {
    architect_summary: string;
    code_strengths: string[];
    critique_fixes_applied: string[];
    performance_rating: number;
    security_score: number;
  };
  engines_used: {
    name: string;
    provider: AIEngineProvider;
    role: AIEngineRole;
    model: string;
  }[];
  duration_ms: number;
}

export interface EngineAPIKeyStatus {
  router_url: string;
  air_gap_loopback_only: boolean;
  ollama_reachable: boolean;
  deepseek_r1: { available: boolean; source: string; model: string; domain: string };
  llama_3_2: { available: boolean; source: string; model: string; domain: string };
}

// ==========================================
// FORGEOS AST QUARANTINE, COVENANT & SDK COMPILER TYPES
// ==========================================

export type AstViolationCategory =
  | "EGRESS_NETWORK_SOCKET"
  | "FORBIDDEN_TELEMETRY"
  | "EXPOSED_CREDENTIALS"
  | "COPYLEFT_RISK";

export interface AstViolationNode {
  id: string;
  category: AstViolationCategory;
  severity: "critical" | "high" | "medium";
  line: number;
  column: number;
  nodeType: string;
  identifier: string;
  snippet: string;
  message: string;
  suggestedFix: string;
}

export interface AstTreeNodeSummary {
  nodeType: string;
  name: string;
  line: number;
  status: "clean" | "quarantined";
}

export interface AstScanResult {
  id: string;
  filename: string;
  status: "CLEANROOM_VERIFIED" | "QUARANTINED" | "REMEDIATED";
  parsedWith: "@babel/parser";
  scannedAt: string;
  totalNodesScanned: number;
  treeNodes: AstTreeNodeSummary[];
  violations: AstViolationNode[];
  summary: string;
  sourceCode: string;
  remediatedCode?: string;
  remediatedByModel?: string;
}

export interface ForgeSignoffRecord {
  id: string;
  developerName: string;
  developerEmail: string;
  appId: string;
  railAccountId: string;
  srkKeyId: string;
  srkPublicKeyJwk: string;
  curve: "P-256 (prime256v1)";
  covenantAccepted: boolean;
  covenantVersion: string;
  c2paAssertion: string;
  signedAt: string;
}

export interface CompiledSdkPackage {
  packageName: string;
  version: string;
  appId: string;
  railAccountId: string;
  srkKeyId: string;
  covenantWebhookUrl: string;
  c2paAssertionTag: string;
  files: { filename: string; content: string }[];
  c2paManifest: {
    id: string;
    standard: "C2PA-JUMBF-v2.1";
    algorithm: "ECDSA-SHA256";
    curve: "prime256v1";
    compliance: "FT-2026 / EU-AI-ACT-ART-50-53";
    sha256: string;
    signatureHex: string;
    signedAt: string;
  };
}

// ==========================================
// SUGGESTION & INDUSTRY PROBLEM SOLVER AGENT
// ==========================================

export interface WorkflowImprovement {
  id: string;
  title: string;
  category: "Operational Automation" | "Monetization & Royalties" | "Multimodal AI Expansion" | "Real-time Collaboration" | "Enterprise Scalability";
  problem_solved: string;
  features: string[];
  benefits: string[];
  usability_impact: string;
  industry_target: string;
  confidence_rating: number; // 0-100
  code_changes_required: string[];
  selected?: boolean;
}

export interface IndustryHybridVision {
  industry_name: string;
  major_industry_bottleneck: string;
  hybrid_solution_name: string;
  value_proposition: string;
  roi_projection: string;
  market_readiness_score: number;
}

export interface SuggestionAgentReport {
  is_app_already_built: boolean;
  built_app_status_summary: string;
  discovered_capabilities: string[];
  recommended_upgrades: WorkflowImprovement[];
  industry_hybrid_vision: IndustryHybridVision;
  presentation_slides: {
    title: string;
    subtitle: string;
    key_points: string[];
    benefit_callout: string;
  }[];
}

// ==========================================
// 5-STAGE WORKFLOW PIPELINE & QUALITY GUARDRAILS
// ==========================================

export type PipelineStageId = "planning" | "developing" | "branding" | "testing" | "deployment";

export interface QualityInspector {
  id: string;
  name: string;
  role: string;
  avatar_icon: string;
  focus_area: string;
  verdict: "pending" | "approved" | "changes_requested";
  critique_notes?: string;
  checked_at?: string;
}

export interface StageChecklistItem {
  id: string;
  title: string;
  description: string;
  required: boolean;
  is_completed: boolean;
  completed_by?: string;
  completed_at?: string;
}

export interface PipelineStageConfig {
  id: PipelineStageId;
  step_number: number;
  title: string;
  short_label: string;
  subtitle: string;
  description: string;
  icon: string;
  inspector: QualityInspector;
  checklist: StageChecklistItem[];
  is_unlocked: boolean;
  is_approved: boolean;
}

export interface DeploymentGuardrailState {
  current_stage: PipelineStageId;
  stages: Record<PipelineStageId, PipelineStageConfig>;
  is_public_deploy_locked: boolean;
  lock_reason: string;
  eligible_tester_emails: string[];
  public_launch_url?: string;
  cloud_run_service_name?: string;
  deployment_mode: "tester_sandbox_only" | "public_production";
  last_audit_timestamp: string;
}

// ==========================================
// AUTHENTICATED USER & CREATOR ECONOMY
// ==========================================

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatar_url?: string;
  role: "creator" | "maintainer" | "tester" | "admin";
  created_oss_count: number;
  total_royalties_earned: number;
  github_handle?: string;
  rail_connected: boolean;
  is_logged_in: boolean;
}

// ==========================================
// SELF-HEALING TEST RUNNER & REPO EXPORT
// ==========================================

export interface RuntimeTestCase {
  id: string;
  name: string;
  target_component: string;
  assertion: string;
  status: "passed" | "failed" | "healing" | "healed";
  latency_ms: number;
  error_caught?: string;
  healed_patch_summary?: string;
}

export interface SelfHealingTestReport {
  id: string;
  tested_at: string;
  total_tests: number;
  passed_count: number;
  healed_count: number;
  failed_count: number;
  health_score: number;
  cases: RuntimeTestCase[];
  auto_healed_patches: {
    file: string;
    description: string;
    diff_preview: string;
    timestamp: string;
  }[];
}

export interface GitHubExportConfig {
  repo_name: string;
  is_private: boolean;
  include_dockerfile: boolean;
  include_github_actions: boolean;
  include_notice_license: boolean;
  target_platform: "cloud_run" | "vercel" | "docker";
}

export interface GlobalSearchProjectItem {
  id: string;
  name: string;
  description: string;
  prompt: string;
  source: "firestore" | "workflow" | "history" | "preset" | "active";
  stage?: "prompt" | "consultation" | "built";
  status?: string;
  targetPlatform?: string;
  ossPackages?: string[];
  consultationPlan?: AppConsultationPlan;
  generatedApp?: GeneratedApp;
}
