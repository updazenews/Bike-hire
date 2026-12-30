import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  basePath: process.env.GITHUB_ACTIONS ? "/Bike-hire" : "",
  env: { NEXT_PUBLIC_BASE_PATH: process.env.GITHUB_ACTIONS ? "/Bike-hire" : "" },
};

export default nextConfig;
