import { resolve } from "node:path";
import type { NextConfig } from "next";

// packages/* live outside this app; the bundler and tracer must see the monorepo root
// (in the Docker image /packages sits next to /app, so the root is "/").
const monorepoRoot = resolve(process.cwd(), "../..");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const config: NextConfig = {
  // Standalone for Docker; Vercel uses its own optimized Next.js build output.
  ...(process.env.VERCEL ? {} : { output: "standalone" }),
  // Shared packages are bundled into the app; Node-only API/DB/infra deps stay external.
  transpilePackages: ["@hedge/shared"],
  serverExternalPackages: [
    "@hedge/api",
    "@hedge/db",
    "@hedge/infra",
    "pg",
    "nodemailer",
    "pino",
    "express",
    "helmet",
    "express-rate-limit",
  ],
  turbopack: { root: monorepoRoot },
  outputFileTracingRoot: monorepoRoot,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default config;
