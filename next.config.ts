import type { NextConfig } from "next";

const requestedBasePath = process.env.NEXT_BASE_PATH?.trim() ?? "";
const basePath = requestedBasePath === "/" ? "" : requestedBasePath.replace(/\/$/, "");

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
  poweredByHeader: false,
  experimental: { useTypeScriptCli: false }
};

export default nextConfig;
