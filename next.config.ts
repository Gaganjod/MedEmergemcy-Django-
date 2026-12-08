import type { NextConfig } from "next";

// Loader path from orchids-visual-edits - use direct resolve to get the actual file
const loaderPath = require.resolve('orchids-visual-edits/loader.js');

const djangoApiUrl = process.env.DJANGO_API_URL || "http://127.0.0.1:8000";
const shouldProxyToDjango =
  Boolean(process.env.DJANGO_API_URL) || process.env.VERCEL !== "1";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
      {
        protocol: 'http',
        hostname: '**',
      },
    ],
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: true,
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
          source: "/admin",
          destination: `${djangoApiUrl}/admin/`,
        },
        {
          source: "/admin/:path*",
          destination: `${djangoApiUrl}/admin/:path*`,
        },
        {
          source: "/static/:path*",
          destination: `${djangoApiUrl}/static/:path*`,
        },
      ],
    };
  },
  turbopack: {
    rules: {
      "*.{jsx,tsx}": {
        loaders: [loaderPath]
      }
    }
  }
} as NextConfig;

export default nextConfig;
