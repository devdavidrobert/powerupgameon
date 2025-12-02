// next.config.mjs
/** @type {import('next').NextConfig} */
const nextConfig = {
  // swcMinify: REMOVED — it's now ALWAYS ON by default in Next.js 16
  // reactStrictMode: true,  // Optional: Keep if you want strict mode (valid)
  
  // Keep this for your images (logos from Steam/Kenafric)
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },

  // Optional: Explicitly set Turbopack root to silence any root warnings
  // turbopack: {
  //   root: ".",
  // },
};

export default nextConfig;