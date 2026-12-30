import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // A custom GitHub Pages domain serves the export from the domain root.
  // Set NEXT_PUBLIC_BASE_PATH=/Bike-hire for the repository project URL.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? (process.env.GITHUB_ACTIONS ? "/Bike-hire" : ""),
  env: { NEXT_PUBLIC_BASE_PATH: process.env.NEXT_PUBLIC_BASE_PATH ?? (process.env.GITHUB_ACTIONS ? "/Bike-hire" : "") },
};

export default nextConfig;
