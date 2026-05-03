import type { NextConfig } from "next";

function contentSecurityPolicy(): string {
  const rawApi = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
  let apiOrigin = "http://localhost:4000";
  try {
    apiOrigin = new URL(rawApi).origin;
  } catch {
    /* ignore */
  }
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://vercel.live",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://www.steamenergydrink.com https://kenafricbev.com",
    "font-src 'self' data:",
    `connect-src 'self' ${apiOrigin} https://www.googleapis.com https://*.googleapis.com https://*.gstatic.com https://*.firebaseio.com wss://*.firebaseio.com https://vitals.vercel-insights.com`,
    "worker-src 'self' blob:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

const nextConfig: NextConfig = {
  reactCompiler: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "www.steamenergydrink.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "kenafricbev.com",
        pathname: "/**",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          { key: "Content-Security-Policy", value: contentSecurityPolicy() },
        ],
      },
    ];
  },
};

export default nextConfig;
