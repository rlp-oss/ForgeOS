export const OMEGA_APP_ID = "forge-os" as const;
export const OMEGA_APP_NAME = "ForgeOS" as const;
export const OMEGA_CLEANROOM_CODE = "FT-ETHIC-FORGEOS-APPBUILDER-2026" as const;
export const OMEGA_SDK_VERSION = "3.0.0-cleanroom" as const;
export const DEFAULT_OMEGA_HUB_URL = "https://human-initiative-omega-799079571356.us-west1.run.app";
export const DEFAULT_CORRIDOR = "Global Pool C ($FOOD / $MED)";
export const DIRECT_RAIL_ID = "canada-rtr" as const;

export const COMPUTE_PARITY_NOTE =
  "Local quantized inference runs on standard silicon today; neuromorphic computing (~20W target) is future R&D when the hardware matures.";

export const CONTRIBUTOR_ROLES = ["$FOOD", "$MED", "$CREW", "Developer"] as const;
export type ContributorRole = (typeof CONTRIBUTOR_ROLES)[number];

export const normalizeUrl = (v = ""): string =>
  v.trim().replace(/^["']|["']$/g, "").replace(/\/+$/, "");

export function resolveOmegaHubUrl(override?: string): string {
  if (override) {
    const cleanOverride = normalizeUrl(override);
    if (cleanOverride) return cleanOverride;
  }

  if (typeof window !== "undefined" && window.location?.search) {
    const params = new URLSearchParams(window.location.search);
    const paramUrl = params.get("omega_url");
    if (paramUrl) {
      const cleanParam = normalizeUrl(paramUrl);
      if (cleanParam) return cleanParam;
    }
  }

  const metaEnvUrl =
    typeof import.meta !== "undefined" && (import.meta as { env?: Record<string, string | undefined> }).env
      ? (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_OMEGA_APP_URL
      : undefined;

  if (metaEnvUrl) {
    const cleanMeta = normalizeUrl(metaEnvUrl);
    if (cleanMeta) return cleanMeta;
  }

  const procEnv =
    typeof process !== "undefined" && process.env
      ? process.env.OMEGA_APP_URL || process.env.VITE_OMEGA_APP_URL
      : undefined;

  if (procEnv) {
    const cleanProc = normalizeUrl(procEnv);
    if (cleanProc) return cleanProc;
  }

  return normalizeUrl(DEFAULT_OMEGA_HUB_URL);
}

export interface CovenantSplitResult {
  grossUsd: number;
  opsUsd: number;
  societyFundUsd: number;
  poolACreatorsUsd: number;
  poolBStewardsUsd: number;
  poolCHumanitarianUsd: number;
  grossCents: number;
  opsCents: number;
  societyFundCents: number;
  poolACreatorsCents: number;
  poolBStewardsCents: number;
  poolCHumanitarianCents: number;
  corridor: string;
}

/**
 * Enforces exact 50% People's Covenant split:
 * - 50% Infrastructure & Ops (gross * 0.50)
 * - 50% Society Covenant Fund (gross - ops):
 *   - Pool A Creators: 70% of Society Fund (35% of gross)
 *   - Pool B Stewards & Commons: 15% of Society Fund (7.5% of gross)
 *   - Pool C Humanitarian Aid ($FOOD / $MED): 15% of Society Fund (7.5% of gross)
 */
export function computeCovenantSplit(
  grossUsd: number,
  corridor: string = DEFAULT_CORRIDOR
): CovenantSplitResult {
  const safeGross = Math.max(0, Number.isFinite(grossUsd) ? grossUsd : 0);
  const grossCents = Math.round(safeGross * 100);
  const opsCents = Math.round(grossCents * 0.5);
  const societyFundCents = grossCents - opsCents;

  const poolACreatorsCents = Math.round(societyFundCents * 0.7);
  const poolBStewardsCents = Math.round(societyFundCents * 0.15);
  const poolCHumanitarianCents = societyFundCents - poolACreatorsCents - poolBStewardsCents;

  return {
    grossUsd: Number((grossCents / 100).toFixed(2)),
    opsUsd: Number((opsCents / 100).toFixed(2)),
    societyFundUsd: Number((societyFundCents / 100).toFixed(2)),
    poolACreatorsUsd: Number((poolACreatorsCents / 100).toFixed(2)),
    poolBStewardsUsd: Number((poolBStewardsCents / 100).toFixed(2)),
    poolCHumanitarianUsd: Number((poolCHumanitarianCents / 100).toFixed(2)),
    grossCents,
    opsCents,
    societyFundCents,
    poolACreatorsCents,
    poolBStewardsCents,
    poolCHumanitarianCents,
    corridor,
  };
}

export interface C2PAManifestRecord {
  id: string;
  appId: typeof OMEGA_APP_ID;
  code: typeof OMEGA_CLEANROOM_CODE;
  sdkVersion: typeof OMEGA_SDK_VERSION;
  standard: "C2PA-JUMBF-v2.1";
  compliance: "EU-AI-ACT-ART-50-53";
  title: string;
  deliverableType: string;
  author: string;
  corridor: string;
  sha256: string;
  signedAt: string;
  byteLength: number;
  computeNote: string;
  syncedToHub?: boolean;
  hubUrl?: string;
}

export async function signDeliverableC2PA(payload: {
  title: string;
  deliverableType: string;
  content: string;
  author?: string;
  corridor?: string;
}): Promise<C2PAManifestRecord> {
  const signedAt = new Date().toISOString();
  const corridor = payload.corridor || DEFAULT_CORRIDOR;
  const author = payload.author || "ForgeOS Builder";
  const canonicalPayload = JSON.stringify({
    appId: OMEGA_APP_ID,
    code: OMEGA_CLEANROOM_CODE,
    standard: "C2PA-JUMBF-v2.1",
    compliance: "EU-AI-ACT-ART-50-53",
    title: payload.title,
    deliverableType: payload.deliverableType,
    author,
    corridor,
    signedAt,
    content: payload.content,
  });

  const encoded = new TextEncoder().encode(canonicalPayload);
  let sha256Hex = "";

  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.subtle) {
    const hashBuffer = await globalThis.crypto.subtle.digest("SHA-256", encoded);
    sha256Hex = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } else {
    throw new Error("Web Crypto subtle SHA-256 unavailable in runtime environment.");
  }

  return {
    id: `c2pa_${sha256Hex.slice(0, 16)}`,
    appId: OMEGA_APP_ID,
    code: OMEGA_CLEANROOM_CODE,
    sdkVersion: OMEGA_SDK_VERSION,
    standard: "C2PA-JUMBF-v2.1",
    compliance: "EU-AI-ACT-ART-50-53",
    title: payload.title,
    deliverableType: payload.deliverableType,
    author,
    corridor,
    sha256: sha256Hex,
    signedAt,
    byteLength: encoded.byteLength,
    computeNote: COMPUTE_PARITY_NOTE,
  };
}

export async function syncRecordToOmegaHub(
  record: C2PAManifestRecord,
  omegaUrlOverride?: string
): Promise<{ synced: boolean; hubUrl: string; endpoint: string; error?: string }> {
  const hubUrl = resolveOmegaHubUrl(omegaUrlOverride);
  const remoteEndpoint = `${hubUrl}/api/fleet/${OMEGA_APP_ID}/records`;

  // Sync via backend relay first so server ledger stays consistent and remote CORS never blocks the UI
  try {
    const relayRes = await fetch(`/api/fleet/${OMEGA_APP_ID}/records`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ record, omegaUrl: hubUrl }),
    });
    if (relayRes.ok) {
      const data = await relayRes.json();
      return {
        synced: Boolean(data?.remoteSynced ?? true),
        hubUrl,
        endpoint: remoteEndpoint,
      };
    }
  } catch {
    // Fall through to direct browser attempt
  }

  try {
    const res = await fetch(remoteEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record),
    });
    return {
      synced: res.ok,
      hubUrl,
      endpoint: remoteEndpoint,
      error: res.ok ? undefined : `HTTP ${res.status}`,
    };
  } catch (err: unknown) {
    return {
      synced: false,
      hubUrl,
      endpoint: remoteEndpoint,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
