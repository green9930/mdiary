import type { NextConfig } from "next";

// 환경 변수가 빠졌거나 틀리면 dev·build 시작 때 바로 실패한다
import "./src/env";

const nextConfig: NextConfig = {
  // 휴대폰(같은 Wi-Fi)에서 개발 서버를 열 때 HMR 연결을 허용한다. 없으면 Safari에서 화면이 동작하지 않는다
  allowedDevOrigins: ["192.168.*.*"],
  // 개발 모드의 Next.js 표시 버튼(왼쪽 아래)이 탭 바를 가려 E2E 클릭을 막는다
  devIndicators: process.env.E2E_TEST_LOGIN === "1" ? false : undefined,
  // 이미지 파일 import를 쓰지 않는다. 끄면 Next의 *.svg 타입(any)이 빠져
  // src/types/svgTypes.d.ts의 컴포넌트 타입이 적용된다
  images: { disableStaticImages: true },
  headers: async () => [
    // 모든 응답의 보안 헤더 (F12). HSTS는 Vercel이 붙인다. CSP는 MVP 이후 검토 (기획서 8장)
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        {
          key: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=()",
        },
      ],
    },
    // 서비스 워커는 늘 새로 받고, 같은 출처 스크립트만 실행한다 (Next.js PWA 가이드)
    {
      source: "/sw.js",
      headers: [
        {
          key: "Content-Type",
          value: "application/javascript; charset=utf-8",
        },
        { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        {
          key: "Content-Security-Policy",
          value: "default-src 'self'; script-src 'self'",
        },
      ],
    },
  ],
  turbopack: {
    rules: {
      "*.svg": {
        loaders: [
          {
            loader: "@svgr/webpack",
            options: {
              // viewBox를 남겨 크기를 CSS(size-*)로 정한다
              dimensions: false,
              svgoConfig: {
                plugins: [
                  {
                    name: "preset-default",
                    params: { overrides: { removeViewBox: false } },
                  },
                ],
              },
            },
          },
        ],
        as: "*.js",
      },
    },
  },
};

export default nextConfig;
