import { expect, test } from "@playwright/test";

import { loginAsTestUser } from "./helpers";

// 로그아웃은 auth.spec.ts에서 확인한다

test.describe("설정 (화면 명세 SC-10)", () => {
  test("화면 모드를 바꾸면 바로 적용되고, 새로고침해도 유지된다", async ({
    page,
  }) => {
    await loginAsTestUser(page);
    await page.goto("/settings", { waitUntil: "networkidle" });
    await expect(page.getByText("test@mdiary.local")).toBeVisible();

    await page.getByRole("radio", { name: "다크" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByRole("radio", { name: "다크" })).toHaveAttribute(
      "aria-checked",
      "true",
    );

    await page.getByRole("radio", { name: "시스템" }).click();
    await expect(page.locator("html")).not.toHaveAttribute("data-theme");
  });

  test("탈퇴하면 기록과 함께 계정이 지워지고 로그인 화면에 안내가 나온다", async ({
    page,
  }) => {
    // 공용 테스트 사용자를 지우지 않도록 1회용 사용자로 들어온다
    const email = `withdraw-${Date.now()}@mdiary.local`;
    await loginAsTestUser(page, email);
    const created = await page.request.post("/api/expenses", {
      data: {
        date: "2038-01-10",
        title: "탈퇴 전 기록",
        category: "ETC",
        amount: 1000,
        content: null,
        repeat: { type: "none" },
      },
    });
    expect(created.ok()).toBe(true);

    await page.goto("/settings", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "회원 탈퇴" }).click();
    const dialog = page.getByRole("alertdialog", { name: "탈퇴하기" });
    await expect(dialog).toContainText(
      "계정과 지출 기록이 모두 삭제되며 되돌릴 수 없습니다.",
    );
    const confirm = dialog.getByRole("button", { name: "탈퇴하기" });
    await expect(confirm).toBeDisabled();
    await dialog.getByText("위 내용을 확인했습니다.").click();
    await confirm.click();

    await expect(page).toHaveURL("/login?reason=withdrawn");
    await expect(page.getByText("탈퇴가 완료되었습니다.")).toBeVisible();

    // 세션 쿠키도 지워졌다: 쿠키가 남아 있으면 만료 안내(reason=expired)가 붙는다
    await page.goto("/settings");
    await expect(page).toHaveURL("/login?next=%2Fsettings");

    // 같은 이메일로 다시 들어오면 기록이 없는 새 계정이다
    await loginAsTestUser(page, email);
    const day = await page.request.get("/api/expenses?date=2038-01-10");
    expect(await day.json()).toEqual({ items: [] });
  });

  test("CSV로 내보내면 오늘까지의 기록이 담긴 파일을 받는다", async ({
    page,
  }) => {
    await loginAsTestUser(page);
    const created = await page.request.post("/api/expenses", {
      data: {
        date: "2024-03-05",
        title: "내보내기, 확인",
        category: "FOOD",
        amount: 4321,
        content: "첫 줄\n둘째 줄",
        repeat: { type: "none" },
      },
    });
    expect(created.ok()).toBe(true);
    const { id } = (await created.json()) as { id: string };

    await page.goto("/settings", { waitUntil: "networkidle" });
    const downloading = page.waitForEvent("download");
    await page.getByRole("button", { name: "CSV로 내보내기" }).click();
    const download = await downloading;

    expect(download.suggestedFilename()).toMatch(
      /^dasseum-\d{4}-\d{2}-\d{2}\.csv$/,
    );
    const path = await download.path();
    const text = (await import("node:fs")).readFileSync(path, "utf8");
    expect(
      text.startsWith("\uFEFF날짜,카테고리,제목,금액,내용,반복,회차\r\n"),
    ).toBe(true);
    expect(text).toContain(
      '2024-03-05,식비,"내보내기, 확인",4321,"첫 줄\n둘째 줄",없음,\r\n',
    );

    await page.request.delete(`/api/expenses/${id}`, {
      data: { scope: { type: "one" } },
    });
  });

  test("[로그아웃]은 화면 아래에 두고, 12px 아래에 [회원 탈퇴]를 둔다", async ({
    page,
  }) => {
    await loginAsTestUser(page);
    await page.goto("/settings", { waitUntil: "networkidle" });
    const exportBox = await page
      .getByRole("button", { name: "CSV로 내보내기" })
      .boundingBox();
    const signOutBox = await page
      .getByRole("button", { name: "로그아웃" })
      .boundingBox();
    const withdrawBox = await page
      .getByRole("button", { name: "회원 탈퇴" })
      .boundingBox();
    const tabBarBox = await page.getByRole("navigation").boundingBox();
    if (!exportBox || !signOutBox || !withdrawBox || !tabBarBox)
      throw new Error("버튼이 보이지 않습니다");

    // 빈 영역은 위 묶음과 [로그아웃] 사이에 둔다
    expect(signOutBox.y - (exportBox.y + exportBox.height)).toBeGreaterThan(48);
    // [로그아웃] 아래 12px에 [회원 탈퇴]. 회원 탈퇴는 누르는 영역(44px)이 보이는 글자보다 넓다
    const withdrawText = await page
      .getByRole("button", { name: "회원 탈퇴" })
      .evaluate((el) => el.getBoundingClientRect().top);
    expect(Math.round(withdrawText - (signOutBox.y + signOutBox.height))).toBe(
      12,
    );
    // 탭 바 바로 위 (아래 여백 24px)
    expect(
      Math.round(tabBarBox.y - (withdrawBox.y + withdrawBox.height)),
    ).toBeLessThanOrEqual(24);
  });
});
