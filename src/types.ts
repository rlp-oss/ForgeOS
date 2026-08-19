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

export type NavigationTab = "builder" | "testers" | "broadcast" | "feedback" | "stripe" | "compliance" | "royalties";

export interface Tester {
  id: string;
  name: string;
  email: string;
  app_access_list: string[];
  current_subscription_status: "active" | "trialing" | "past_due" | "canceled" | "incomplete";
  stripe_customer_id: string;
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

// Stripe Sandbox Test Clock & Metrics
export interface TestClockState {
  current_simulated_time: string;
  days_advanced: number;
  active_sub_count: number;
  past_due_count: number;
  trialing_count: number;
  simulated_mrr: number;
  recovery_rate_pct: number;
}

export interface SimulatedWebhook {
  id: string;
  event_type: string;
  customer_id: string;
  tester_name: string;
  timestamp: string;
  payload_summary: string;
  status: "delivered" | "retrying" | "acknowledged";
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

// Open-Source Royalty & Stripe Connect Types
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
  stripe_connect_account_id?: string;
  tax_form_status: "W-9 Verified" | "W-8BEN Verified" | "Pending";
  payout_country: string;
  last_payout_date?: string;
  license: string;
}

export interface RoyaltyPoolSummary {
  allocation_percentage: number; // e.g. 10%
  total_revenue_processed_usd: number;
  total_royalty_allocated_usd: number;
  total_royalty_paid_usd: number;
  pending_escrow_usd: number;
  active_maintainers_count: number;
  connected_stripe_accounts_count: number;
  tax_compliance_rate_pct: number;
}

export interface RoyaltyPayoutTransaction {
  id: string;
  maintainer_id: string;
  package_name: string;
  amount_usd: number;
  stripe_transfer_id: string;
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
// MULTI-AI CODING ENGINE CO-PRODUCTION TYPES
// ==========================================

export type AIEngineProvider = "gemini" | "anthropic" | "openai" | "deepseek" | "groq";
export type AIEngineRole = "architect" | "coder" | "critic" | "synthesizer";

export interface AIEngineConfig {
  id: string;
  name: string;
  provider: AIEngineProvider;
  role: AIEngineRole;
  model: string;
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
  phase: "Analysis & Schema" | "Code Generation" | "Peer Review & Critique" | "Synthesis & Build";
  thought_process: string;
  proposed_patch_summary?: string;
  critique_rating?: number; // 1-10
  security_grade?: string; // 'A+', 'A', 'B', 'C'
  code_snippet?: string;
  timestamp: string;
}

export type CoProductionPipelineMode =
  | "architect_coder_critic" // 3-stage pipeline (Architect -> Builder -> Auditor)
  | "dual_peer_debate" // 2 models debate and cross-verify
  | "ensemble_consensus" // Multi-model voting & consensus
  | "speed_gemini_trio"; // Instant ultra-fast parallel Gemini agents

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
  gemini: { available: boolean; source: string; model: string };
  anthropic: { available: boolean; source: string; model: string };
  openai: { available: boolean; source: string; model: string };
  deepseek: { available: boolean; source: string; model: string };
  groq: { available: boolean; source: string; model: string };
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
  stripe_connected: boolean;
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




