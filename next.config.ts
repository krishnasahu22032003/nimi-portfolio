import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */

  images: {
    qualities: [75, 90], // 75 is Next's default, 90 is used by ProjectCompose
  },
};

export default nextConfig;
