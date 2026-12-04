import type { NextConfig } from "next";

// CSP needs a per-request nonce, so it is set in proxy.ts (D25), not here.
const securityHeaders = [
  // Short max-age while rolling out; raised in T9.2.
  { key: "Strict-Transport-Security", value: "max-age=300" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
  // lib/password.ts reads the D21 blocklist at runtime; tracing does not follow a computed path.
  outputFileTracingIncludes: { "/**": ["./data/common-passwords.txt"] },
  async redirects() {
    return [
      { source: "/akun", destination: "/pengaturan", permanent: true },
      {
        source: "/pengingat",
        destination: "/pengaturan/pengingat",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      {
        source: "/sw.js",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          // A stale service worker would keep serving old app code.
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; script-src 'self'",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
