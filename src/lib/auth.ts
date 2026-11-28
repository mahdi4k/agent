import crypto from "node:crypto";

export const SESSION_COOKIE = "hub_session";

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function expectedSessionToken(): string {
  const secret = process.env.APP_PASSWORD || "";
  return crypto.createHmac("sha256", secret).update("my-hub-v1").digest("hex");
}

export function isValidPassword(input: string): boolean {
  const secret = process.env.APP_PASSWORD || "";
  return secret.length > 0 && safeEqual(input, secret);
}

export function isValidSessionCookie(cookieValue?: string): boolean {
  if (!cookieValue || !process.env.APP_PASSWORD) return false;
  return safeEqual(cookieValue, expectedSessionToken());
}

export function isValidApiKey(headerValue?: string | null): boolean {
  const apiKey = process.env.HUB_API_KEY || "";
  return Boolean(headerValue && apiKey.length > 0 && safeEqual(headerValue, apiKey));
}