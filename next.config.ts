
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,

  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  async rewrites() {
    const authBackendUrl = (
      process.env.AUTH_BACKEND_URL ||
      process.env.NEXT_PUBLIC_SERVER_URL ||
      "http://localhost:5000"
    ).replace(/\/$/, "");

    return [
      {
        source: "/api/auth/:path*",
        destination: `${authBackendUrl}/api/auth/:path*`,
      },
    ];
  },
};

export default nextConfig;
