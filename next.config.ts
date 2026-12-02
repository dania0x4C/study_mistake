import type { NextConfig } from "next";

// 로컬 전용 앱: 파일/DB를 요청마다 새로 읽으므로 Cache Components는 끈다.
const nextConfig: NextConfig = {
  cacheComponents: false,
  partialPrefetching: false,
  serverExternalPackages: ["better-sqlite3"],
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
