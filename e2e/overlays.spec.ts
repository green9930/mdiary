import { expect, type Page, test } from "@playwright/test";

import { loginAsTestUser } from "./helpers";

// 바텀시트·다이얼로그·드롭다운의 닫기 규칙과 입력 칸 동작을 실제 화면에서 확인한다
// (화면 명세 공통 규약 · 다이얼로그, 바텀시트 · 입력). 컴포넌트 단위 테스트가 볼 수 없는 브라우저 동작만 다룬다

// 다른 테스트가 쓰지 않는 먼 미래의 날
const DATE = "2041-03-10";

const periodSheet = (page: Page) =>
  page.getByRole("dialog", { name: "기간 선택" });

// 올라오는 움직임이 끝날 때까지 기다린다 (그 전에는 위치가 계속 바뀐다)
const waitSheetOpened = async (page: Page) => {
  await expect(periodSheet(page)).not.toHaveAttribute("data-opening");
  await periodSheet(page).evaluate((el) =>
    Promise.all(el.getAnimations().map((animation) => animation.finished)),
  );
};

// 카테고리 화면에서 기간 선택 시트를 연다
const openPeriodSheet = async (page: Page) => {
  await page.goto("/categories", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "기간 선택" }).click();
  await waitSheetOpened(page);
};

test.describe("겹쳐 뜨는 화면", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTestUser(page);
  });

  test("뒤로 가기는 시트만 닫고 화면은 그대로 둔다", async ({ page }) => {
    await openPeriodSheet(page);
    const url = page.url();
    await page.goBack();
    await expect(periodSheet(page)).toBeHidden();
    expect(page.url()).toBe(url);
  });

  test("바깥을 누르면 시트가 닫힌다", async ({ page }) => {
    await openPeriodSheet(page);
    await page.mouse.click(195, 40);
    await expect(periodSheet(page)).toBeHidden();
  });

  test("시트를 아래로 끌면 닫힌다", async ({ page }) => {
    await openPeriodSheet(page);
    const handle = await periodSheet(page)
      .getByTestId("sheet-handle")
      .boundingBox();
    if (!handle) throw new Error("손잡이가 보이지 않습니다");
    const x = handle.x + handle.width / 2;
    await page.mouse.move(x, handle.y + 10);
    await page.mouse.down();
    await page.mouse.move(x, handle.y + 400, { steps: 10 });
    await page.mouse.up();
    await expect(periodSheet(page)).toBeHidden();
  });

  test("다이얼로그는 뒤로 가기·Esc·바깥 탭으로 닫히지 않고, 아래 시트도 그대로다", async ({
    page,
  }) => {
    const created = await page.request.post("/api/expenses", {
      data: {
        date: DATE,
        title: "겹침 확인",
        category: "FOOD",
        amount: 1000,
        content: null,
        repeat: { type: "none" },
      },
    });
    expect(created.ok()).toBe(true);
    const { id } = (await created.json()) as { id: string };

    await page.goto(`/?month=${DATE.slice(0, 7)}&date=${DATE}&expense=${id}`);
    const sheet = page.getByRole("dialog", { name: "기록 상세" });
    await expect(sheet.getByText("겹침 확인")).toBeVisible();
    await sheet.getByRole("button", { name: "삭제" }).click();
    const confirm = page.getByRole("alertdialog", { name: "삭제하기" });
    await expect(confirm).toBeVisible();
    // 다이얼로그가 뒤로 가기용 기록을 쌓은 뒤에 누른다 (열고 한 틱 뒤에 쌓는다)
    await expect
      .poll(() =>
        page.evaluate(() => (window.history.state ?? {}).mdiaryLayer ?? null),
      )
      .not.toBeNull();

    await page.goBack();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await page.mouse.click(195, 40);
    await expect(confirm).toBeVisible();
    await expect(sheet).toBeVisible();

    await confirm.getByRole("button", { name: "취소" }).click();
    await expect(confirm).toBeHidden();
    await expect(sheet).toBeVisible();

    // 다른 테스트에 남기지 않는다
    await page.request.delete(`/api/expenses/${id}`, {
      data: { scope: { type: "one" } },
    });
  });

  test("드롭다운은 항목을 고르거나 바깥을 누르면 닫힌다", async ({ page }) => {
    await page.goto("/categories", { waitUntil: "networkidle" });
    const period = page.getByRole("button", { name: "기간: 이번 달" });
    await period.click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await page.mouse.click(20, 400);
    await expect(page.getByRole("listbox")).toBeHidden();

    await period.click();
    await page.getByRole("option", { name: "최근 3개월" }).click();
    await expect(page.getByRole("listbox")).toBeHidden();
    await expect(
      page.getByRole("button", { name: "기간: 최근 3개월" }),
    ).toBeVisible();
  });

  test("저장 실패 알림은 Esc로 닫히지 않고 [확인]으로만 닫힌다", async ({
    page,
  }) => {
    await page.route("**/api/expenses", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ status: 500, json: { code: "INTERNAL" } })
        : route.continue(),
    );
    await page.goto(`/expenses/new?date=${DATE}`, { waitUntil: "networkidle" });
    await page.getByRole("textbox", { name: "제목" }).fill("실패 확인");
    await page.getByRole("button", { name: "식비" }).click();
    await page.getByRole("textbox", { name: "금액" }).fill("1000");
    await page.getByRole("button", { name: "저장" }).click();

    const alert = page.getByRole("alertdialog", { name: "저장하기" });
    await expect(alert).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(alert).toBeVisible();
    await alert.getByRole("button", { name: "확인", exact: true }).click();
    await expect(alert).toBeHidden();
  });
});

test.describe("입력 칸 (실제 브라우저)", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTestUser(page);
    await page.goto(`/expenses/new?date=${DATE}`, { waitUntil: "networkidle" });
  });

  test("제목은 25자에서 더 들어가지 않는다", async ({ page }) => {
    const title = page.getByRole("textbox", { name: "제목" });
    await title.fill("가".repeat(30));
    await expect(title).toHaveValue("가".repeat(25));
  });

  test("숫자 칸은 숫자만, 최대 자릿수까지만 들어간다", async ({ page }) => {
    await page.getByRole("radio", { name: "정기지출" }).click();
    await page.getByRole("radio", { name: "기간 선택" }).click();
    const months = page.getByRole("textbox", { name: "개월 수" });
    await months.fill("");
    await months.pressSequentially("0a123");
    await expect(months).toHaveValue("12");
  });
});
