import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["*.trycloudflare.com"],
  output: "standalone",
  poweredByHeader: false,
};

export default nextConfig;
