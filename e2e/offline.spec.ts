import { expect, test } from "@playwright/test";

import { loginAsTestUser } from "./helpers";

test.describe("404 (화면 명세 SC-11)", () => {
  test("없는 경로는 404를 보여 주고, [홈으로]는 달력으로 간다", async ({
    page,
  }) => {
    await loginAsTestUser(page);
    const response = await page.goto("/no-such-page");

    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "페이지를 찾을 수 없습니다." }),
    ).toBeVisible();
    await expect(page.getByRole("navigation")).toHaveCount(0);
    await page.getByRole("link", { name: "홈으로" }).click();
    await expect(page).toHaveURL("/");
  });
});

test.describe("오프라인 (화면 명세 공통 오류)", () => {
  test("연결이 끊긴 동안 위쪽에 띠를 겹쳐 띄우고 [저장]을 막는다", async ({
    page,
    context,
  }) => {
    await loginAsTestUser(page);
    await page.goto("/expenses/new", { waitUntil: "networkidle" });
    const banner = page.getByRole("status").filter({
      hasText: "오프라인 상태입니다. 연결되면 다시 기록할 수 있습니다.",
    });
    const save = page.getByRole("button", { name: "저장" });
    await expect(banner).toHaveCount(0);
    await expect(save).toBeEnabled();

    await context.setOffline(true);
    await expect(banner).toBeVisible();
    await expect(save).toBeDisabled();

    // 헤더 위에 겹쳐 뜬다: 위 32, 좌우 16 띄워 고정한다
    const bannerBox = await banner.boundingBox();
    const viewport = page.viewportSize();
    expect(bannerBox?.y).toBe(32);
    expect(bannerBox?.x).toBe(16);
    expect(bannerBox!.x + bannerBox!.width).toBe(viewport!.width - 16);

    await context.setOffline(false);
    await expect(banner).toHaveCount(0);
    await expect(save).toBeEnabled();
  });
});
