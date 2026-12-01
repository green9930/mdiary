import { describe, expect, it } from "vitest";

import {
  convertLegacyExpense,
  convertLegacyExpenses,
  type LegacyExpenseDoc,
  summarizeByMonth,
} from "@/lib/legacyUtils";

const doc = (overrides: Partial<LegacyExpenseDoc> = {}): LegacyExpenseDoc => ({
  id: "doc-1",
  title: "점심 김밥",
  content: "회사 앞",
  category: "식비",
  date: "2023-05-01",
  price: "8000",
  username: "그나",
  ...overrides,
});

describe("convertLegacyExpense (데이터 아키텍처 10장)", () => {
  it("구버전 문서를 반복 없는 기록 값으로 바꾼다", () => {
    expect(convertLegacyExpense(doc())).toEqual({
      ok: true,
      value: {
        date: "2023-05-01",
        title: "점심 김밥",
        category: "FOOD",
        amount: 8000,
        content: "회사 앞",
      },
    });
  });

  it.each([
    ["식비", "FOOD"],
    ["가전", "APPLIANCE"],
    ["교통", "TRANSPORT"],
    ["의료", "MEDICAL"],
    ["의류", "CLOTHING"],
    ["미용", "BEAUTY"],
    ["문화생활", "CULTURE"],
    ["학비", "EDUCATION"],
    ["기타", "ETC"],
  ])("카테고리 %s → %s", (legacy, category) => {
    const result = convertLegacyExpense(doc({ category: legacy }));
    expect(result.ok && result.value.category).toBe(category);
  });

  it("제목 앞뒤 공백을 지우고, 빈 내용은 null로 둔다", () => {
    const result = convertLegacyExpense(doc({ title: "  커피 ", content: "" }));
    expect(result).toMatchObject({
      ok: true,
      value: { title: "커피", content: null },
    });
  });

  it.each([
    ["금액이 숫자가 아님", { price: "8,000원" }, { amount: "OUT_OF_RANGE" }],
    ["금액이 0", { price: "0" }, { amount: "OUT_OF_RANGE" }],
    ["금액이 범위 밖", { price: "1000000000" }, { amount: "OUT_OF_RANGE" }],
    ["금액이 문자열이 아님", { price: 8000 }, { amount: "OUT_OF_RANGE" }],
    ["제목 25자 초과", { title: "가".repeat(26) }, { title: "TOO_LONG" }],
    ["제목 없음", { title: " " }, { title: "REQUIRED" }],
    ["내용 200자 초과", { content: "가".repeat(201) }, { content: "TOO_LONG" }],
    ["날짜 형식 오류", { date: "2023.05.01" }, { date: "INVALID" }],
    ["2020년 이전", { date: "2019-12-31" }, { date: "INVALID" }],
    ["모르는 카테고리", { category: "생활비" }, { category: "REQUIRED" }],
  ])("%s이면 바꾸지 않고 오류 필드를 알려 준다", (_, overrides, errors) => {
    expect(convertLegacyExpense(doc(overrides))).toEqual({
      ok: false,
      id: "doc-1",
      date: "date" in overrides ? overrides.date : "2023-05-01",
      errors,
    });
  });
});

describe("convertLegacyExpenses", () => {
  it("바꾼 기록은 날짜순(같은 날은 원래 순서)으로, 못 바꾼 문서는 따로 모은다", () => {
    const result = convertLegacyExpenses([
      doc({ id: "a", date: "2023-05-02", title: "둘째 날" }),
      doc({ id: "b", date: "2023-05-01", title: "첫날 1" }),
      doc({ id: "c", price: "abc" }),
      doc({ id: "d", date: "2023-05-01", title: "첫날 2" }),
    ]);

    expect(result.expenses.map(({ title }) => title)).toEqual([
      "첫날 1",
      "첫날 2",
      "둘째 날",
    ]);
    expect(result.failures).toEqual([
      {
        ok: false,
        id: "c",
        date: "2023-05-01",
        errors: { amount: "OUT_OF_RANGE" },
      },
    ]);
  });
});

describe("summarizeByMonth", () => {
  it("월별 건수와 합계를 달 순서로 돌려준다", () => {
    expect(
      summarizeByMonth([
        { date: "2023-06-03", amount: 1000 },
        { date: "2023-05-01", amount: 8000 },
        { date: "2023-05-31", amount: 2000 },
      ]),
    ).toEqual([
      { month: "2023-05", count: 2, total: 10_000 },
      { month: "2023-06", count: 1, total: 1000 },
    ]);
  });
});
