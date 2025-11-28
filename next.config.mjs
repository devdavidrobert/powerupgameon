// next.config.mjs
/** @type {import('next').NextConfig} */
const nextConfig = {
    experimental: {
      suppressHydrationWarning: true,   // ← silences third-party DOM mutations
    },
  };
  
  export default nextConfig;