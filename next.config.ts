import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
