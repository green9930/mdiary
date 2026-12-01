import type { MetadataRoute } from "next";

import { APP_NAME, PATHS } from "@/shared/sharedConstants";
import { BROWSER_BG_COLORS } from "@/shared/styleConstants";

const APP_ICONS = [
  { src: "/icons/icon-192.png", sizes: "192x192" },
  { src: "/icons/icon-512.png", sizes: "512x512" },
] as const;

// PWA 설치 정보 (/manifest.webmanifest). 아이콘은 바탕을 끝까지 채운 그림이라 maskable로도 쓴다
const manifest = (): MetadataRoute.Manifest => ({
  name: APP_NAME.ko,
  short_name: APP_NAME.ko,
  lang: "ko",
  start_url: PATHS.calendar,
  scope: "/",
  display: "standalone",
  background_color: BROWSER_BG_COLORS.light,
  theme_color: BROWSER_BG_COLORS.light,
  icons: [
    ...APP_ICONS.map((icon) => ({
      ...icon,
      type: "image/png",
      purpose: "any" as const,
    })),
    {
      ...APP_ICONS[1],
      type: "image/png",
      purpose: "maskable" as const,
    },
  ],
});

export default manifest;
