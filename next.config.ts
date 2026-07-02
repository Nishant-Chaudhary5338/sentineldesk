import type { NextConfig } from "next";

// Static SPA export — one build serves web (S3/CloudFront) and the Tauri/Electron desktop wrappers.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
