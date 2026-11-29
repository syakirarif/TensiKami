import { requireEnv } from "@/lib/env";

export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

// Supabase Auth has no username login, so each username maps to a synthetic email (PRD §3).
export function toSyntheticEmail(
  username: string,
  domain = requireEnv("USERNAME_EMAIL_DOMAIN"),
): string {
  return `${username}@${domain}`;
}

// Open redirect guard for ?next=: only same-origin paths survive. The URL parser applies the
// same tab, newline and backslash rules as the browser, so "/\t/evil.com" cannot slip through.
export function safeNext(next: string | null | undefined): string {
  if (!next?.startsWith("/")) return "/";
  const base = "http://tensikami.invalid";
  const url = new URL(next, base);
  if (url.origin !== base) return "/";
  return url.pathname + url.search + url.hash;
}

// CSRF for route handlers: only our own pages may post. No Origin header counts as foreign.
export function isSameOrigin(headers: Headers): boolean {
  const origin = URL.parse(headers.get("origin") ?? "");
  return !!origin && origin.host === headers.get("host");
}
