import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */

  images: {
    qualities: [75, 85], // 75 is Next's default, 85 is used by ProjectCompose
  },
};

export default nextConfig;
