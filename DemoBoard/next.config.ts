import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // 게시판은 요청마다 로그인 정보와 최신 글을 읽는 완전 동적 앱이라 끈다.
  cacheComponents: false,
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
