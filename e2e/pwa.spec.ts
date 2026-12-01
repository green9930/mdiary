import { expect, test } from "@playwright/test";

// 로그인하지 않은 상태에서도 설치 정보·아이콘·서비스 워커를 받을 수 있어야 한다
test.describe("PWA (F10-2)", () => {
  test("manifest와 아이콘을 로그인 없이 받는다", async ({ request }) => {
    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.status()).toBe(200);
    const body = (await manifest.json()) as {
      name: string;
      icons: { src: string }[];
    };
    expect(body.name).toBe("다씀");

    const paths = [
      ...new Set(body.icons.map((icon) => icon.src)),
      "/favicon.ico",
      "/icon.svg",
      "/apple-icon.png",
    ];
    for (const path of paths) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
      expect(response.headers()["content-type"], path).toMatch(/^image\//);
    }
  });

  test("페이지 머리에 manifest·아이콘·테마색이 걸린다", async ({ page }) => {
    await page.goto("/login");
    const head = page.locator("head");
    await expect(head.locator('link[rel="manifest"]')).toHaveAttribute(
      "href",
      "/manifest.webmanifest",
    );
    await expect(
      head.locator('link[rel="icon"][type="image/svg+xml"]'),
    ).toHaveCount(1);
    await expect(head.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
    await expect(head.locator('meta[name="theme-color"]')).toHaveCount(2);
  });

  test("서비스 워커와 오프라인 안내 페이지를 받는다", async ({ request }) => {
    const sw = await request.get("/sw.js");
    expect(sw.status()).toBe(200);
    expect(sw.headers()["cache-control"]).toBe(
      "no-cache, no-store, must-revalidate",
    );
    expect(sw.headers()["content-type"]).toContain("application/javascript");

    const offline = await request.get("/offline.html");
    expect(offline.status()).toBe(200);
    expect(await offline.text()).toContain(
      "오프라인 상태입니다. 연결되면 다시 기록할 수 있습니다.",
    );
  });
});
