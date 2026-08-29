import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Workspace packages ship TypeScript source; Next has to compile them.
  transpilePackages: ["@sheng-ci/api", "@sheng-ci/i18n", "@sheng-ci/theme"],
};

export default nextConfig;
