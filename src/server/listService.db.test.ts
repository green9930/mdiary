import { v7 as uuidv7 } from "uuid";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { decodeListCursor } from "@/server/cursorUtils";
import { prisma } from "@/server/db";
import { getCategoryExpenses, getSearchExpenses } from "@/server/listService";
import type { CategoryType, ListSortType } from "@/types/expenseTypes";

const userId = "list-service-user";
const otherId = "list-service-other";

interface Row {
  date: string;
  amount: number;
  category?: CategoryType;
  owner?: string;
  title?: string;
  content?: string;
}

// id는 v7이라 넣는 순서대로 커진다
const insert = async (rows: Row[]) => {
  const data = rows.map((row) => ({
    id: uuidv7(),
    userId: row.owner ?? userId,
    date: new Date(row.date),
    title: row.title ?? "기록",
    category: row.category ?? "FOOD",
    amount: row.amount,
    content: row.content ?? null,
  }));
  await prisma.expense.createMany({ data });
  return data.map(({ id }) => id);
};

const october = { from: "2026-10", to: "2026-10", category: null };

// 커서를 따라 끝까지 모은다
const collectAll = async (sort: ListSortType) => {
  const ids: string[] = [];
  let cursor: string | null = null;
  let pages = 0;
  do {
    const page = await getCategoryExpenses(
      userId,
      { ...october, sort },
      cursor === null ? null : decodeListCursor(cursor, sort),
    );
    ids.push(...page.items.map(({ id }) => id));
    cursor = page.nextCursor;
    pages += 1;
  } while (cursor !== null);
  return { ids, pages };
};

beforeAll(async () => {
  await prisma.user.createMany({
    data: [
      { id: userId, name: "테스트", email: "list-service@mdiary.local" },
      { id: otherId, name: "다른", email: "list-service-o@mdiary.local" },
    ],
  });
});

beforeEach(async () => {
  await prisma.expense.deleteMany({
    where: { userId: { in: [userId, otherId] } },
  });
  await prisma.series.deleteMany({
    where: { userId: { in: [userId, otherId] } },
  });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: { in: [userId, otherId] } } });
  await prisma.$disconnect();
});

describe("getCategoryExpenses (데이터 아키텍처 6장 SC-04 목록)", () => {
  it("최신순: 날짜 내림차순, 같으면 id 내림차순. 기간 밖·다른 사용자는 뺀다", async () => {
    const [a, b, c] = await insert([
      { date: "2026-10-01", amount: 1000 },
      { date: "2026-10-31", amount: 2000 },
      { date: "2026-10-31", amount: 3000 },
      { date: "2026-09-30", amount: 1000 },
      { date: "2026-11-01", amount: 1000 },
      { date: "2026-10-05", amount: 1000, owner: otherId },
    ]);

    const page = await getCategoryExpenses(
      userId,
      { ...october, sort: "latest" },
      null,
    );
    expect(page.items.map(({ id }) => id)).toEqual([c, b, a]);
    expect(page.items[0]).toEqual({
      id: c,
      date: "2026-10-31",
      title: "기록",
      category: "FOOD",
      amount: 3000,
    });
    expect(page.nextCursor).toBeNull();
  });

  it("큰 금액순: 금액 내림차순, 같으면 날짜 내림차순, 같으면 id 내림차순", async () => {
    const [a, b, c, d] = await insert([
      { date: "2026-10-01", amount: 5000 },
      { date: "2026-10-20", amount: 5000 },
      { date: "2026-10-20", amount: 5000 },
      { date: "2026-10-02", amount: 9000 },
    ]);

    const page = await getCategoryExpenses(
      userId,
      { ...october, sort: "amount" },
      null,
    );
    expect(page.items.map(({ id }) => id)).toEqual([d, c, b, a]);
  });

  it("카테고리를 고르면 그 카테고리만", async () => {
    const [food] = await insert([
      { date: "2026-10-01", amount: 1000, category: "FOOD" },
      { date: "2026-10-01", amount: 1000, category: "LIVING" },
    ]);

    const page = await getCategoryExpenses(
      userId,
      { ...october, category: "FOOD", sort: "latest" },
      null,
    );
    expect(page.items.map(({ id }) => id)).toEqual([food]);
  });

  it("50건씩 나눠 받고, 커서로 이어 받으면 겹치거나 빠지는 건이 없다", async () => {
    // 같은 날짜·같은 금액이 페이지 경계에 걸치게 한다
    const ids = await insert(
      Array.from({ length: 103 }, (_, i) => ({
        date: `2026-10-${String((i % 3) + 1).padStart(2, "0")}`,
        amount: (i % 2) + 1,
      })),
    );

    for (const sort of ["latest", "amount"] as const) {
      const { ids: collected, pages } = await collectAll(sort);
      expect(pages).toBe(3);
      expect(new Set(collected).size).toBe(103);
      expect([...collected].sort()).toEqual([...ids].sort());
    }
  });

  it("반복 기록은 반복 정보를 붙인다", async () => {
    const seriesId = uuidv7();
    await prisma.series.create({
      data: {
        id: seriesId,
        userId,
        type: "INSTALLMENT",
        billingDay: 10,
        totalCount: 12,
        installmentTotal: 120000,
      },
    });
    await prisma.expense.create({
      data: {
        id: uuidv7(),
        userId,
        seriesId,
        seq: 3,
        date: new Date("2026-10-10"),
        title: "노트북",
        category: "APPLIANCE",
        amount: 10000,
      },
    });

    const page = await getCategoryExpenses(
      userId,
      { ...october, sort: "latest" },
      null,
    );
    expect(page.items[0]?.series).toEqual({
      type: "INSTALLMENT",
      seq: 3,
      totalCount: 12,
    });
  });

  it("조회 직전에 계속 반복을 끝 달까지 연장한다 (데이터 아키텍처 5-4)", async () => {
    const seriesId = uuidv7();
    await prisma.series.create({
      data: {
        id: seriesId,
        userId,
        type: "RECURRING",
        billingDay: 10,
        isContinuous: true,
        generatedUntil: new Date("2027-01-01"),
      },
    });
    await prisma.expense.create({
      data: {
        id: uuidv7(),
        userId,
        seriesId,
        seq: 1,
        date: new Date("2027-01-10"),
        title: "월세",
        category: "LIVING",
        amount: 500000,
      },
    });

    const page = await getCategoryExpenses(
      userId,
      { from: "2027-03", to: "2027-03", category: null, sort: "latest" },
      null,
    );
    expect(page.items.map(({ date }) => date)).toEqual(["2027-03-10"]);
  });
});

describe("getSearchExpenses (데이터 아키텍처 6장 SC-05 검색 목록·건수·합계)", () => {
  const year = { from: "2025-11", to: "2026-10" };
  const search = (q: string, period = year, cursor: string | null = null) =>
    getSearchExpenses(
      userId,
      { q, ...period },
      cursor === null ? null : decodeListCursor(cursor, "latest"),
    );
  const titlesOf = (page: Awaited<ReturnType<typeof search>>) =>
    page.items.map(({ title }) => title);

  it("제목 또는 내용에 들어간 기록을 날짜 내림차순으로. 대소문자 무시, 내용도 담는다", async () => {
    await insert([
      {
        date: "2026-10-03",
        amount: 1000,
        title: "장보기",
        content: "Coupang 프레시",
      },
      { date: "2026-10-12", amount: 2000, title: "쿠팡 COUPANG" },
      { date: "2026-09-21", amount: 3000, title: "coupang" },
      { date: "2026-10-05", amount: 4000, title: "점심" },
      { date: "2025-10-31", amount: 5000, title: "coupang 기간 밖" },
      { date: "2026-10-01", amount: 6000, title: "coupang", owner: otherId },
    ]);

    const page = await search("coupang");
    expect(titlesOf(page)).toEqual(["쿠팡 COUPANG", "장보기", "coupang"]);
    expect(page.items[1]?.content).toBe("Coupang 프레시");
    expect(page.items[0]?.content).toBeNull();
  });

  it("띄어쓰기를 나누지 않고 전체 문자열로 찾는다", async () => {
    await insert([
      { date: "2026-10-01", amount: 1000, title: "쿠팡 프레시 주문" },
      { date: "2026-10-02", amount: 1000, title: "쿠팡프레시" },
      { date: "2026-10-03", amount: 1000, title: "프레시 쿠팡" },
    ]);
    expect(titlesOf(await search("쿠팡 프레시"))).toEqual(["쿠팡 프레시 주문"]);
  });

  it("%·_·\\는 글자 그대로 찾는다", async () => {
    await insert([
      { date: "2026-10-01", amount: 1000, title: "할인 100%" },
      { date: "2026-10-02", amount: 1000, title: "할인 1000" },
      { date: "2026-10-03", amount: 1000, title: "a_b" },
      { date: "2026-10-04", amount: 1000, title: "axb" },
      { date: "2026-10-05", amount: 1000, title: "c\\d" },
      { date: "2026-10-06", amount: 1000, title: "cd" },
    ]);
    expect(titlesOf(await search("100%"))).toEqual(["할인 100%"]);
    expect(titlesOf(await search("a_b"))).toEqual(["a_b"]);
    expect(titlesOf(await search("c\\d"))).toEqual(["c\\d"]);
  });

  it("첫 장에 기간 안 일치 기록 전체의 건수·합계를 붙이고, 커서로 이어 받으면 겹치거나 빠지는 건이 없다", async () => {
    const ids = await insert(
      Array.from({ length: 103 }, (_, i) => ({
        date: `2026-10-${String((i % 3) + 1).padStart(2, "0")}`,
        amount: i + 1,
        title: "쿠팡",
      })),
    );
    await insert([{ date: "2026-10-01", amount: 99999, title: "점심" }]);

    const first = await search("쿠팡");
    expect(first.items).toHaveLength(50);
    expect(first.summary).toEqual({ count: 103, total: (103 * 104) / 2 });

    const collected = first.items.map(({ id }) => id);
    let cursor = first.nextCursor;
    while (cursor !== null) {
      const page = await search("쿠팡", year, cursor);
      expect(page.summary).toBeUndefined();
      collected.push(...page.items.map(({ id }) => id));
      cursor = page.nextCursor;
    }
    expect([...collected].sort()).toEqual([...ids].sort());
  });

  it("일치하는 기록이 없으면 빈 목록과 0건·0원", async () => {
    await insert([{ date: "2026-10-01", amount: 1000, title: "점심" }]);
    const page = await search("노트북");
    expect(page).toEqual({
      items: [],
      nextCursor: null,
      summary: { count: 0, total: 0 },
    });
  });

  it("조회 직전에 계속 반복을 끝 달까지 연장한다 (데이터 아키텍처 5-4)", async () => {
    const seriesId = uuidv7();
    await prisma.series.create({
      data: {
        id: seriesId,
        userId,
        type: "RECURRING",
        billingDay: 10,
        isContinuous: true,
        generatedUntil: new Date("2027-01-01"),
      },
    });
    await prisma.expense.create({
      data: {
        id: uuidv7(),
        userId,
        seriesId,
        seq: 1,
        date: new Date("2027-01-10"),
        title: "월세",
        category: "LIVING",
        amount: 500000,
      },
    });

    const page = await search("월세", { from: "2027-03", to: "2027-03" });
    expect(page.items.map(({ date }) => date)).toEqual(["2027-03-10"]);
  });
});
