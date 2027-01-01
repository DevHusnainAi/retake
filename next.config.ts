import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The round badge would be in every screen recording of `next dev`.
  devIndicators: false,
  // A folder cannot be called "[token].md".
  rewrites: async () => [{ source: "/r/:token\\.md", destination: "/r/:token/markdown" }],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
