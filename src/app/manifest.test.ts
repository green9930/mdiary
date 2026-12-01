import { describe, expect, it } from "vitest";

import manifest from "@/app/manifest";

describe("manifest (PWA 설치)", () => {
  it("홈 화면 설치에 필요한 이름·시작 주소·표시 방식·아이콘을 담는다", () => {
    const result = manifest();

    expect(result).toMatchObject({
      name: "다씀",
      short_name: "다씀",
      lang: "ko",
      start_url: "/",
      scope: "/",
      display: "standalone",
    });
    expect(result.icons).toEqual([
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ]);
  });
});
