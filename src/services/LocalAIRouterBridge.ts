import axios from "axios";
import type { EngineAPIKeyStatus } from "../types";

export const DEEPSEEK_MODEL = "deepseek-r1:7b" as const;
export const LLAMA_MODEL = "llama3.2:3b" as const;
export const LOOPBACK_ROUTER_URL = "http://127.0.0.1:11434";

export type LocalModelId = typeof DEEPSEEK_MODEL | typeof LLAMA_MODEL;

export interface LocalModelDispatchResult {
  success: boolean;
  model: LocalModelId;
  domain: "code_ast_logic" | "prose_narrative";
  loopbackEnforced: boolean;
  source: "ollama-loopback" | "cleanroom-deterministic";
  output: string;
  durationMs: number;
}

const ALLOWED_LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);

export function assertLoopbackEndpoint(rawUrl: string): URL {
  const parsed = new URL(rawUrl);
  if (!ALLOWED_LOOPBACK_HOSTS.has(parsed.hostname)) {
    throw new Error(
      `FORGEOS_AIRGAP_VIOLATION: External inference endpoint blocked (${parsed.hostname}). Only loopback 127.0.0.1:11434 is permitted.`
    );
  }
  return parsed;
}

export async function getLocalEngineStatus(): Promise<EngineAPIKeyStatus> {
  const res = await axios.get<EngineAPIKeyStatus>("/api/local-ai/status");
  return res.data;
}

export async function dispatchToLocalModel(params: {
  model: LocalModelId;
  prompt: string;
  systemPrompt?: string;
  domain?: "code_ast_logic" | "prose_narrative";
}): Promise<LocalModelDispatchResult> {
  const res = await axios.post<LocalModelDispatchResult>("/api/local-ai/dispatch", {
    model: params.model,
    prompt: params.prompt,
    systemPrompt: params.systemPrompt,
    domain:
      params.domain || (params.model === DEEPSEEK_MODEL ? "code_ast_logic" : "prose_narrative"),
  });
  return res.data;
}
