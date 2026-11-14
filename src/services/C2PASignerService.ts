export interface SovereignRoyaltyKeyPair {
  srkKeyId: string;
  curve: "P-256 (prime256v1)";
  algorithm: "ECDSA-SHA256";
  publicKeyJwk: string;
  privateKeyJwk: string;
  createdAt: string;
}

export interface SignedC2PAManifest {
  id: string;
  standard: "C2PA-JUMBF-v2.1";
  algorithm: "ECDSA-SHA256";
  curve: "prime256v1";
  compliance: "FT-2026 / EU-AI-ACT-ART-50-53";
  sha256: string;
  signatureHex: string;
  srkKeyId: string;
  publicKeyJwk: string;
  signedAt: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/[^0-9a-f]/gi, "");
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export async function sha256Hex(payload: string): Promise<string> {
  const encoded = new TextEncoder().encode(payload);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return bytesToHex(new Uint8Array(digest));
}

export async function mintSovereignRoyaltyKeyPair(): Promise<SovereignRoyaltyKeyPair> {
  const keyPair = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"]
  );
  const pubJwk = await crypto.subtle.exportKey("jwk", keyPair.publicKey);
  const privJwk = await crypto.subtle.exportKey("jwk", keyPair.privateKey);
  const thumbprint = await sha256Hex(JSON.stringify({ x: pubJwk.x, y: pubJwk.y, crv: pubJwk.crv }));
  return {
    srkKeyId: `srk_p256_${thumbprint.slice(0, 16)}`,
    curve: "P-256 (prime256v1)",
    algorithm: "ECDSA-SHA256",
    publicKeyJwk: JSON.stringify(pubJwk),
    privateKeyJwk: JSON.stringify(privJwk),
    createdAt: new Date().toISOString(),
  };
}

export async function signDeliverableC2PA(params: {
  payload: string;
  srk?: SovereignRoyaltyKeyPair;
  manifestId?: string;
}): Promise<{ manifest: SignedC2PAManifest; srk: SovereignRoyaltyKeyPair }> {
  const srk = params.srk || (await mintSovereignRoyaltyKeyPair());
  const privKey = await crypto.subtle.importKey(
    "jwk",
    JSON.parse(srk.privateKeyJwk),
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );
  const encoded = new TextEncoder().encode(params.payload);
  const digestHex = await sha256Hex(params.payload);
  const signatureBuffer = await crypto.subtle.sign(
    { name: "ECDSA", hash: { name: "SHA-256" } },
    privKey,
    encoded
  );
  return {
    srk,
    manifest: {
      id: params.manifestId || `c2pa_${digestHex.slice(0, 12)}`,
      standard: "C2PA-JUMBF-v2.1",
      algorithm: "ECDSA-SHA256",
      curve: "prime256v1",
      compliance: "FT-2026 / EU-AI-ACT-ART-50-53",
      sha256: digestHex,
      signatureHex: bytesToHex(new Uint8Array(signatureBuffer)),
      srkKeyId: srk.srkKeyId,
      publicKeyJwk: srk.publicKeyJwk,
      signedAt: new Date().toISOString(),
    },
  };
}

export async function verifyC2PASignature(params: {
  payload: string;
  signatureHex: string;
  publicKeyJwk: string;
}): Promise<boolean> {
  try {
    const pubKey = await crypto.subtle.importKey(
      "jwk",
      JSON.parse(params.publicKeyJwk),
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"]
    );
    const sigBytes = hexToBytes(params.signatureHex);
    const encoded = new TextEncoder().encode(params.payload);
    return await crypto.subtle.verify(
      { name: "ECDSA", hash: { name: "SHA-256" } },
      pubKey,
      sigBytes.buffer as ArrayBuffer,
      encoded
    );
  } catch {
    return false;
  }
}
