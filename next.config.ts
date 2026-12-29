import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Photos are resized in the browser first, so 3 MB leaves plenty of room.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
