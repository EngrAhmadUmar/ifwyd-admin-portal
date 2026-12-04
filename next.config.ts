import type { NextConfig } from "next";

/** Backend origin used only by the Next.js rewrite proxy (server-side). */
const API_ORIGIN = (
  process.env.API_PROXY_TARGET ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://127.0.0.1:5000"
).replace(/\/$/, "");

const nextConfig: NextConfig = {
  // Allow opening the portal via LAN IP during `next dev` (e.g. http://192.168.x.x:3001).
  allowedDevOrigins: ["192.168.1.72"],
  images: {
    localPatterns: [
      {
        pathname: "/Asset/**",
      },
    ],
  },
  // Browser calls same-origin /api/*; Next forwards to the real backend.
  // Fixes CORS + Chrome blocking 192.168.x → 127.0.0.1 (Private Network Access).
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${API_ORIGIN}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
