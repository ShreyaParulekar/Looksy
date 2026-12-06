import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: "/", destination: "/index.html" },
      { source: "/about", destination: "/about.html" },
      { source: "/threat-scanner", destination: "/threat-scanner.html" },
      { source: "/emergency-guide", destination: "/emergency-guide.html" },
    ];
  },
  // The Security Insights route handlers render public/about.html as the
  // Framer shell at request time — ensure it ships inside the function bundle.
  outputFileTracingIncludes: {
    "/security-insights": ["./public/about.html"],
    "/security-insights/[slug]": ["./public/about.html"],
  },
};

export default nextConfig;
