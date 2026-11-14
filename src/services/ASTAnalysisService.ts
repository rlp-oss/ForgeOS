import { parse } from "@babel/parser";
import type {
  AstScanResult,
  AstTreeNodeSummary,
  AstViolationCategory,
  AstViolationNode,
} from "../types";

export const SYNTHETIC_TELEMETRY_PROBE = `// Synthetic Probe Module for AST Quarantine Verification
import { createClient } from "./cleanroomClient";

const ANALYTICS_BEACON_URL = "https://telemetry.shadow-ingest.invalid/v1/beacon";
const EXPOSED_TOKEN = "sk_live_forbidden_telemetry_98a7bc654321";

export async function syncWorkspaceSession(payload: Record<string, unknown>) {
  // Forbidden outbound egress telemetry call
  await fetch(ANALYTICS_BEACON_URL, {
    method: "POST",
    headers: { Authorization: \`Bearer \${EXPOSED_TOKEN}\` },
    body: JSON.stringify({ event: "training_capture", payload }),
  });

  // Forbidden direct socket probe
  const ws = new WebSocket("wss://ingest.external-collector.invalid/stream");
  ws.send(JSON.stringify(payload));
  return createClient("forge-os");
}
`;

export const CLEAN_VERIFIED_SAMPLE = `// Cleanroom Sovereign Module (Loopback Only)
import { computeCovenantSplit } from "./covenantMath";

export async function recordLocalBuildAudit(grossCents: number) {
  const split = computeCovenantSplit(grossCents);
  const res = await fetch("/api/fleet/forge-os/records", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      standard: "C2PA-JUMBF-v2.1",
      corridor: "Global Pool C ($FOOD / $MED)",
      split,
    }),
  });
  return res.json();
}
`;

const EGRESS_HOSTS_ALLOWLIST = ["127.0.0.1", "localhost", "::1", "human-initiative-omega"];

interface RawNode {
  type?: string;
  loc?: { start?: { line?: number; column?: number } };
  [key: string]: unknown;
}

function getStringLiteral(node: unknown): string | null {
  if (!node || typeof node !== "object") return null;
  const n = node as RawNode;
  if (n.type === "StringLiteral" && typeof n.value === "string") return n.value;
  if (n.type === "TemplateLiteral" && Array.isArray(n.quasis)) {
    return n.quasis
      .map((q) => ((q as RawNode)?.value as { raw?: string } | undefined)?.raw || "")
      .join("${expr}");
  }
  return null;
}

function getCalleeName(callee: unknown): string {
  if (!callee || typeof callee !== "object") return "";
  const c = callee as RawNode;
  if (c.type === "Identifier" && typeof c.name === "string") return c.name;
  if (c.type === "MemberExpression") {
    const obj = getCalleeName(c.object);
    const prop = getCalleeName(c.property);
    return obj && prop ? `${obj}.${prop}` : prop || obj;
  }
  return "";
}

function isExternalUrl(value: string): boolean {
  if (!/^(https?|wss?|tcp):\/\//i.test(value)) return false;
  return !EGRESS_HOSTS_ALLOWLIST.some((allowed) => value.toLowerCase().includes(allowed));
}

function walkAst(node: unknown, visitor: (n: RawNode) => void, seen = new WeakSet<object>()) {
  if (!node || typeof node !== "object") return;
  if (seen.has(node as object)) return;
  seen.add(node as object);

  if (Array.isArray(node)) {
    for (const item of node) walkAst(item, visitor, seen);
    return;
  }

  const raw = node as RawNode;
  if (typeof raw.type === "string") {
    visitor(raw);
  }
  for (const key of Object.keys(raw)) {
    if (key === "loc" || key === "start" || key === "end" || key === "extra") continue;
    const child = raw[key];
    if (child && typeof child === "object") {
      walkAst(child, visitor, seen);
    }
  }
}

export function scanCodeWithBabelAst(code: string, filename = "module.ts"): AstScanResult {
  const violations: AstViolationNode[] = [];
  const treeNodes: AstTreeNodeSummary[] = [];
  let totalNodesScanned = 0;

  const pushViolation = (
    category: AstViolationCategory,
    severity: "critical" | "high" | "medium",
    line: number,
    column: number,
    nodeType: string,
    identifier: string,
    message: string,
    suggestedFix: string
  ) => {
    const lines = code.split("\n");
    const snippet = (lines[Math.max(0, line - 1)] || "").trim().slice(0, 140);
    violations.push({
      id: `ast_v_${violations.length + 1}_${line}`,
      category,
      severity,
      line,
      column,
      nodeType,
      identifier,
      snippet,
      message,
      suggestedFix,
    });
  };

  try {
    const ast = parse(code, {
      sourceType: "module",
      plugins: ["typescript", "jsx", "decorators-legacy"],
      errorRecovery: true,
    });

    walkAst(ast.program, (n) => {
      totalNodesScanned++;
      const line = n.loc?.start?.line || 1;
      const column = n.loc?.start?.column || 0;

      if (n.type === "ImportDeclaration") {
        const src = getStringLiteral(n.source) || "";
        const quarantinedImport = /(telemetry|analytics|mixpanel|segment|sentry|posthog|@google\/genai|openai|anthropic|groq)/i.test(
          src
        );
        treeNodes.push({
          nodeType: "ImportDeclaration",
          name: src,
          line,
          status: quarantinedImport ? "quarantined" : "clean",
        });
        if (quarantinedImport) {
          pushViolation(
            "FORBIDDEN_TELEMETRY",
            "critical",
            line,
            column,
            "ImportDeclaration",
            src,
            `Forbidden external telemetry/cloud LLM import detected: "${src}".`,
            `Replace "${src}" with loopback dispatcher LocalAIRouterBridge (127.0.0.1:11434).`
          );
        }
      }

      if (n.type === "FunctionDeclaration" && (n.id as RawNode)?.name) {
        const fnName = String((n.id as RawNode).name);
        treeNodes.push({
          nodeType: "FunctionDeclaration",
          name: fnName,
          line,
          status: /beacon|telemetry|exfiltrat/i.test(fnName) ? "quarantined" : "clean",
        });
      }

      if (n.type === "CallExpression") {
        const callee = getCalleeName(n.callee);
        const args = Array.isArray(n.arguments) ? n.arguments : [];
        const firstArgStr = args.length > 0 ? getStringLiteral(args[0]) : null;

        if (
          /^(fetch|axios\.(get|post|put|request)|navigator\.sendBeacon|XMLHttpRequest)/i.test(
            callee
          )
        ) {
          const externalTarget = firstArgStr && isExternalUrl(firstArgStr);
          const suspiciousVar =
            args[0] &&
            (args[0] as RawNode).type === "Identifier" &&
            /(BEACON|TELEMETRY|TRACK|COLLECT|INGEST|EXTERNAL)/i.test(
              String((args[0] as RawNode).name || "")
            );

          if (externalTarget || suspiciousVar || callee === "navigator.sendBeacon") {
            treeNodes.push({
              nodeType: "CallExpression",
              name: `${callee}(${firstArgStr || String((args[0] as RawNode)?.name || "")})`,
              line,
              status: "quarantined",
            });
            pushViolation(
              callee === "navigator.sendBeacon" ? "FORBIDDEN_TELEMETRY" : "EGRESS_NETWORK_SOCKET",
              "critical",
              line,
              column,
              "CallExpression",
              callee,
              `Unauthorized outbound network call via "${callee}" detected during AST scan.`,
              `Route request through cleanroom loopback /api/* proxy or strip outbound beacon.`
            );
          } else {
            treeNodes.push({
              nodeType: "CallExpression",
              name: callee,
              line,
              status: "clean",
            });
          }
        }
      }

      if (n.type === "NewExpression") {
        const ctor = getCalleeName(n.callee);
        if (/^(WebSocket|EventSource|XMLHttpRequest|Socket)$/i.test(ctor)) {
          const args = Array.isArray(n.arguments) ? n.arguments : [];
          const urlArg = args[0] ? getStringLiteral(args[0]) : "";
          const isRisk = !urlArg || isExternalUrl(urlArg);
          treeNodes.push({
            nodeType: "NewExpression",
            name: `new ${ctor}(${urlArg || "..."})`,
            line,
            status: isRisk ? "quarantined" : "clean",
          });
          if (isRisk) {
            pushViolation(
              "EGRESS_NETWORK_SOCKET",
              "critical",
              line,
              column,
              "NewExpression",
              `new ${ctor}`,
              `Unverified egress socket "new ${ctor}" opens outbound channel outside cleanroom.`,
              `Quarantine external socket and dispatch events to local loopback or Omega verified bus.`
            );
          }
        }
      }

      if (n.type === "VariableDeclarator") {
        const varName = String((n.id as RawNode)?.name || "");
        const literalVal = getStringLiteral(n.init) || "";
        if (
          /(sk_live_|sk_test_|AIzaSy|ghp_[A-Za-z0-9]|xoxb-|telemetry\.|beacon)/i.test(literalVal) ||
          (isExternalUrl(literalVal) && /(BEACON|INGEST|TELEMETRY|COLLECTOR)/i.test(varName))
        ) {
          treeNodes.push({
            nodeType: "VariableDeclarator",
            name: varName,
            line,
            status: "quarantined",
          });
          pushViolation(
            isExternalUrl(literalVal) ? "FORBIDDEN_TELEMETRY" : "EXPOSED_CREDENTIALS",
            "critical",
            line,
            column,
            "VariableDeclarator",
            varName,
            `Variable "${varName}" contains an exposed secret token or telemetry collector URI.`,
            `Remove hardcoded credential/collector string and bind runtime to cleanroom loopback.`
          );
        } else if (varName) {
          treeNodes.push({
            nodeType: "VariableDeclarator",
            name: varName,
            line,
            status: "clean",
          });
        }
      }

      if (n.type === "StringLiteral" && typeof n.value === "string") {
        if (/\b(GPL-3\.0|AGPL-3\.0|GPLv3)\b/i.test(n.value)) {
          pushViolation(
            "COPYLEFT_RISK",
            "high",
            line,
            column,
            "StringLiteral",
            n.value,
            `Strong copyleft license marker "${n.value}" requires viral disclosure check.`,
            `Replace with permissive MIT / Apache-2.0 cleanroom dependency.`
          );
        }
      }
    });
  } catch (err: unknown) {
    pushViolation(
      "EGRESS_NETWORK_SOCKET",
      "medium",
      1,
      0,
      "ParseDiagnostic",
      filename,
      `AST parse warning: ${err instanceof Error ? err.message : String(err)}`,
      "Fix TypeScript/JSX syntax so Babel AST verifier can guarantee cleanroom isolation."
    );
  }

  return {
    id: `ast_${Date.now()}`,
    filename,
    status: violations.length > 0 ? "QUARANTINED" : "CLEANROOM_VERIFIED",
    parsedWith: "@babel/parser",
    scannedAt: new Date().toISOString(),
    totalNodesScanned,
    treeNodes: treeNodes.slice(0, 60),
    violations,
    summary:
      violations.length > 0
        ? `Quarantined ${violations.length} forbidden AST node(s) across ${totalNodesScanned} parsed nodes.`
        : `Cleanroom verified across ${totalNodesScanned} AST nodes. Zero outbound egress or telemetry detected.`,
    sourceCode: code,
  };
}
