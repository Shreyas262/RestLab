import type { NextConfig } from "next";

// No `script-src` or `connect-src`: prerendered pages hold inline scripts, and
// browser-direct requests may go to any host (ADR-035).
const CONTENT_SECURITY_POLICY = [
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  // Vercel sets VERCEL in its builds. There is no override on purpose (ADR-039).
  env: { RESTLAB_PROXY: process.env.VERCEL ? "off" : "on" },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  headers: () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ],
    },
  ],
};

export default nextConfig;
