import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 프로필 사이트는 전부 정적 콘텐츠다.
  turbopack: {
    // 상위 폴더(C:\\workAI2)에도 package-lock.json이 있어 루트를 이 폴더로 고정한다.
    root: path.join(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
