import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["three", "r3f-forcegraph", "three-forcegraph"],
  productionBrowserSourceMaps: false,
  rewrites: async () => [
    { source: "/_auth", destination: "/auth" },
    { source: "/_auth/", destination: "/auth" },
  ],
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        {
          key: "Content-Security-Policy",
          value:
            "frame-ancestors 'self' https://molly.fatal3rr.com https://wintermute.fatal3rr.com https://nulltruth.com",
        },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "X-DNS-Prefetch-Control", value: "off" },
      ],
    },
  ],
};

export default nextConfig;
