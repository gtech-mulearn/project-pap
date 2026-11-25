import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emit a self-contained server in .next/standalone (only the node_modules
  // actually used), so the Docker runtime image stays small.
  output: "standalone",
};

export default nextConfig;
