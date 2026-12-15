import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@sciolyguide/codebusters", "@sciolyguide/rocks-minerals", "@sciolyguide/qbank"],
  serverExternalPackages: ["@libsql/client"],
  poweredByHeader: false,
  // Migrations are read from disk at startup (preview mode / SOG_AUTO_MIGRATE).
  outputFileTracingIncludes: { "/*": ["./drizzle/**/*"], "/**": ["./drizzle/**/*"] },
};

export default nextConfig;
