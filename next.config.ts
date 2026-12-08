import type { NextConfig } from "next";

const djangoApiUrl = process.env.DJANGO_API_URL || "http://127.0.0.1:8000";
const shouldProxyToDjango =
  Boolean(process.env.DJANGO_API_URL) || process.env.VERCEL !== "1";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.openstreetmap.org",
      },
      {
        protocol: "https",
        hostname: "tile.openstreetmap.org",
      },
    ],
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
  async rewrites() {
    if (!shouldProxyToDjango) {
      return { beforeFiles: [] };
    }
    return {
      beforeFiles: [
        {
          source: "/api/:path*",
          destination: `${djangoApiUrl}/api/:path*`,
        },
        {
          source: "/django",
          destination: `${djangoApiUrl}/django/`,
        },
        {
          source: "/django/:path*",
          destination: `${djangoApiUrl}/django/:path*`,
        },
        {
          source: "/django-admin",
          destination: `${djangoApiUrl}/django-admin/`,
        },
        {
          source: "/django-admin/:path*",
          destination: `${djangoApiUrl}/django-admin/:path*`,
        },
        {
          source: "/static/:path*",
          destination: `${djangoApiUrl}/static/:path*`,
        },
      ],
    };
  },
};

export default nextConfig;
