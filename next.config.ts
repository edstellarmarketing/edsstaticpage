import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root to this app so Next doesn't pick a stray
  // lockfile higher up the tree (Next 16 inferred-root warning).
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
