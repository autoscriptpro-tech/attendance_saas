import { createRemoteJWKSet, jwtVerify } from "jose";

let cachedJwks: ReturnType<typeof createRemoteJWKSet> | null = null;

function getNeonAuthBaseUrl(): string {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  if (!baseUrl) {
    throw new Error("Missing NEON_AUTH_BASE_URL environment variable.");
  }
  return baseUrl.replace(/\/+$/, "");
}

function getNeonAuthJwksUrl(): URL {
  const jwksUrl = process.env.NEON_AUTH_JWKS_URL;
  if (!jwksUrl) {
    throw new Error("Missing NEON_AUTH_JWKS_URL environment variable.");
  }
  return new URL(jwksUrl);
}

export function getNeonAuthJwks() {
  if (!cachedJwks) {
    cachedJwks = createRemoteJWKSet(getNeonAuthJwksUrl());
  }
  return cachedJwks;
}

export async function verifyNeonAuthJwt(token: string) {
  const { payload } = await jwtVerify(token, getNeonAuthJwks());
  return payload;
}

export async function checkNeonAuthHealth() {
  const baseUrl = getNeonAuthBaseUrl();
  const jwksUrl = getNeonAuthJwksUrl().toString();

  const [okRes, jwksRes] = await Promise.all([
    fetch(`${baseUrl}/ok`, { cache: "no-store" }),
    fetch(jwksUrl, { cache: "no-store" }),
  ]);

  if (!jwksRes.ok) {
    throw new Error(`Neon Auth JWKS returned HTTP ${jwksRes.status}`);
  }

  const jwksJson = (await jwksRes.json()) as { keys?: unknown[] };
  return {
    ok: jwksRes.ok,
    baseStatus: okRes.status,
    jwksKeysCount: Array.isArray(jwksJson.keys) ? jwksJson.keys.length : 0,
  };
}
