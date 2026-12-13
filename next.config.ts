import type { NextConfig } from "next";

// Sent on every response, API routes and static files included. Dynamic routes
// override Content-Security-Policy with a per-request nonce in src/proxy.ts.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  ...(process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production"
    ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
    : []),
];

const isDev = process.env.NODE_ENV === "development";
const staticCsp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      ...["/", "/about"].map((source) => ({
        source,
        headers: [{ key: "Content-Security-Policy", value: staticCsp }],
      })),
      // API answers are per-user or per-question; never let a shared cache keep them (except /api/health).
      { source: "/api/((?!health$).*)", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
  // The planner is client state and the server routes are per-request, so Cache
  // Components would add Suspense plumbing without caching anything useful.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  serverExternalPackages: ["@huggingface/transformers", "onnxruntime-node"],
  // Production answers with BM25 only (RAG_RETRIEVER=bm25), so keep the ~400 MB
  // embedding runtime out of the serverless bundle.
  outputFileTracingExcludes: {
    "/api/ask": ["node_modules/onnxruntime-node/**", "node_modules/onnxruntime-web/**", "node_modules/@huggingface/**", "node_modules/sharp/**", "node_modules/@img/**"],
  },
};

export default nextConfig;
