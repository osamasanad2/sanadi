import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const requestedBasePath = process.env.NEXT_BASE_PATH?.trim() ?? "";
const basePath = requestedBasePath === "/" ? "" : requestedBasePath.replace(/\/$/, "");

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  turbopack: { root: projectRoot },
  images: { unoptimized: true },
  poweredByHeader: false,
  experimental: { useTypeScriptCli: false }
};

export default nextConfig;
