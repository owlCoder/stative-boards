import type { NextConfig } from "next";
import pkg from "./package.json" with { type: "json" };

/** Baseline hardening for every response. */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The Docker image runs the self-contained server.
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // No framing of the app (clickjacking); the public read-only board stays embeddable.
      {
        source: "/((?!board/).*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "object-src 'none'; base-uri 'self'; frame-ancestors 'none'" },
        ],
      },
      {
        source: "/board/:path*",
        headers: [{ key: "Content-Security-Policy", value: "object-src 'none'; base-uri 'self'" }],
      },
    ];
  },
  env: { NEXT_PUBLIC_APP_VERSION: pkg.version },
  experimental: {
    // Project import posts the whole export file.
    serverActions: { bodySizeLimit: "12mb" },
  },
};

export default nextConfig;
