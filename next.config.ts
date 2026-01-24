import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "www.wetruck.ai",
        port: "",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
