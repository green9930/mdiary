import { expect, type Page, test } from "@playwright/test";

import { loginAsTestUser } from "./helpers";

// 다른 테스트가 쓰지 않는 2037년을 쓴다

const create = async (
  page: Page,
  date: string,
  title: string,
  amount: number,
  content: string | null = null,
) => {
  const response = await page.request.post("/api/expenses", {
    data: {
      date,
      title,
      category: "LIVING",
      amount,
      content,
      repeat: { type: "none" },
    },
  });
  expect(response.ok()).toBe(true);
};

test.describe("검색 (화면 명세 SC-05)", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTestUser(page);
  });

  test("입력하면 자동으로 찾아 기간 안 제목·내용 일치 건수·합계를 보여주고 주소에 남는다", async ({
    page,
  }) => {
    await create(page, "2037-01-10", "검색이삼칠 생필품", 30000);
    await create(page, "2037-02-10", "장보기", 20000, "검색이삼칠 프레시");
    await create(page, "2037-05-10", "검색이삼칠 기간 밖", 5000);

    await page.goto("/search?from=2037-01&to=2037-03");
    const input = page.getByRole("textbox", { name: "검색어" });
    await expect(input).toBeFocused();
    await expect(
      page.getByText("제목이나 내용으로 검색할 수 있습니다."),
    ).toBeVisible();

    await input.fill("검색이삼칠");
    await expect(page).toHaveURL(/q=/);
    await expect(page.getByText("2건", { exact: true })).toBeVisible();
    await expect(page.getByText("50,000원")).toBeVisible();

    await page.reload();
    await expect(input).toHaveValue("검색이삼칠");
    await expect(page.getByText("2건", { exact: true })).toBeVisible();
  });

  test("결과가 없으면 기간에 따라 문구가 다르고, 전체 기간은 다음 달 이후 기록을 넣지 않는다", async ({
    page,
  }) => {
    await create(page, "2037-03-10", "미래검색어", 10000);

    await page.goto("/search?q=%EB%AF%B8%EB%9E%98%EA%B2%80%EC%83%89%EC%96%B4");
    await expect(
      page.getByText("해당 기간 내 '미래검색어' 검색 결과가 없습니다."),
    ).toBeVisible();

    await page.getByRole("button", { name: "기간: 최근 1년" }).click();
    await page.getByRole("option", { name: "전체 기간" }).click();
    await expect(page).toHaveURL(/period=all/);
    await expect(
      page.getByText("'미래검색어' 검색 결과가 없습니다."),
    ).toBeVisible();

    // 기간 선택 시트로 미래 달을 직접 정하면 찾는다 (60개월 한도 없음)
    await page.getByRole("button", { name: "기간 선택" }).click();
    const sheet = page.getByRole("dialog", { name: "기간 선택" });
    await expect(
      sheet.getByRole("radio", { name: "시작 2020년 1월" }),
    ).toBeChecked();
    await sheet.getByRole("radio", { name: /^끝/ }).click();
    const year2037 = sheet.getByText("2037년", { exact: true });
    for (let i = 0; i < 80 && !(await year2037.isVisible()); i += 1)
      await sheet.getByRole("button", { name: "다음 해" }).click();
    await sheet.getByRole("button", { name: "12월", exact: true }).click();
    await sheet.getByRole("button", { name: "적용" }).click();
    await expect(page).toHaveURL(/from=2020-01&to=2037-12/);
    await expect(page.getByText("1건", { exact: true })).toBeVisible();
  });

  test("현재 탭을 다시 누르면 검색어를 지우고 입력에 포커스, 기간은 최근 1년", async ({
    page,
  }) => {
    await page.goto(
      "/search?q=%EC%95%84%EB%AC%B4%EA%B1%B0%EB%82%98&period=all",
    );
    const input = page.getByRole("textbox", { name: "검색어" });
    await expect(input).toHaveValue("아무거나");

    await page
      .getByRole("navigation", { name: "주요 화면" })
      .getByRole("link", { name: "검색" })
      .click();
    await expect(page).toHaveURL(/\/search$/);
    await expect(input).toHaveValue("");
    await expect(input).toBeFocused();
    await expect(
      page.getByRole("button", { name: "기간: 최근 1년" }),
    ).toBeVisible();
  });

  test("다른 탭에 갔다 탭 바로 돌아오면 검색 전 상태", async ({ page }) => {
    await page.goto(
      "/search?q=%EC%95%84%EB%AC%B4%EA%B1%B0%EB%82%98&period=all",
    );
    const input = page.getByRole("textbox", { name: "검색어" });
    await expect(input).toHaveValue("아무거나");

    const nav = page.getByRole("navigation", { name: "주요 화면" });
    await nav.getByRole("link", { name: "카테고리" }).click();
    await expect(page).toHaveURL(/\/categories/);
    await nav.getByRole("link", { name: "검색" }).click();
    await expect(page).toHaveURL(/\/search$/);
    await expect(input).toHaveValue("");
    await expect(
      page.getByText("제목이나 내용으로 검색할 수 있습니다."),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "기간: 최근 1년" }),
    ).toBeVisible();
  });

  test("결과를 달마다 보여주고 일치 부분을 강조하며, 항목을 누르면 상세 시트가 열리고 뒤로 닫힌다", async ({
    page,
  }) => {
    await create(page, "2039-02-03", "목록검색 생필품", 32400);
    await create(
      page,
      "2039-01-21",
      "장보기",
      12900,
      "메모\n오늘 목록검색 주문",
    );

    await page.goto(
      "/search?q=%EB%AA%A9%EB%A1%9D%EA%B2%80%EC%83%89&from=2039-01&to=2039-02",
    );
    await expect(
      page.getByRole("heading", { name: "2039년 2월" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "2039년 1월" }),
    ).toBeVisible();
    const first = page.getByRole("button", { name: /^목록검색 생필품/ });
    await expect(first.locator("mark")).toHaveText("목록검색");
    const second = page.getByRole("button", { name: /^장보기/ });
    await expect(second).toContainText("1.21 · 오늘 목록검색 주문");
    await expect(second.locator("mark")).toHaveText("목록검색");

    await second.click();
    const sheet = page.getByRole("dialog", { name: "기록 상세" });
    await expect(sheet).toBeVisible();
    await expect(page).toHaveURL(/expense=/);
    await page.goBack();
    await expect(sheet).toBeHidden();
    await expect(
      page.getByRole("textbox", { name: "검색어" }),
    ).not.toBeFocused();
  });

  test("목록 끝까지 내리면 50건 뒤를 이어 불러온다", async ({ page }) => {
    test.slow();
    for (let i = 1; i <= 55; i += 1)
      await create(page, "2039-06-01", `넘김검색 ${i}`, i);

    await page.goto(
      "/search?q=%EB%84%98%EA%B9%80%EA%B2%80%EC%83%89&from=2039-06&to=2039-06",
    );
    await expect(page.getByText("55건", { exact: true })).toBeVisible();
    const items = page.getByRole("button", { name: /^넘김검색 / });
    await expect(items).toHaveCount(50);
    await items.last().scrollIntoViewIfNeeded();
    await expect(items).toHaveCount(55);
  });
});
