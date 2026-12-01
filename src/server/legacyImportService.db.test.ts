import { afterAll, beforeEach, describe, expect, it } from "vitest";

import type { LegacyExpenseValue } from "@/lib/legacyUtils";
import { prisma } from "@/server/db";
import {
  importLegacyExpenses,
  LegacyImportError,
  summarizeStoredByMonth,
} from "@/server/legacyImportService";

const userId = "legacy-import-user";
const email = "legacy-import@mdiary.local";

const expense = (
  date: string,
  title: string,
  amount = 1000,
): LegacyExpenseValue => ({
  date,
  title,
  category: "FOOD",
  amount,
  content: null,
});

const expenses = [
  expense("2023-05-01", "첫날 1", 8000),
  expense("2023-05-01", "첫날 2", 2000),
  expense("2023-06-10", "다음 달", 5000),
];

beforeEach(async () => {
  await prisma.user.deleteMany({ where: { id: userId } });
  await prisma.user.create({ data: { id: userId, name: "이전", email } });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: userId } });
  await prisma.$disconnect();
});

describe("importLegacyExpenses (데이터 아키텍처 10장)", () => {
  it("이메일의 사용자에게 반복 없는 기록으로 넣고, 넣은 순서대로 id를 매긴다", async () => {
    const result = await importLegacyExpenses(prisma, { email, expenses });

    expect(result).toEqual({ userId, inserted: 3 });
    const rows = await prisma.expense.findMany({
      where: { userId },
      orderBy: { id: "asc" },
    });
    expect(rows.map((row) => row.title)).toEqual([
      "첫날 1",
      "첫날 2",
      "다음 달",
    ]);
    expect(rows.every((row) => row.seriesId === null)).toBe(true);
  });

  it("대상 계정에 기록이 이미 있으면 아무것도 넣지 않는다", async () => {
    await importLegacyExpenses(prisma, {
      email,
      expenses: expenses.slice(0, 1),
    });

    await expect(
      importLegacyExpenses(prisma, { email, expenses }),
    ).rejects.toEqual(new LegacyImportError("HAS_EXPENSES"));
    expect(await prisma.expense.count({ where: { userId } })).toBe(1);
  });

  it("대상 사용자가 없으면 실패한다", async () => {
    await expect(
      importLegacyExpenses(prisma, { email: "nobody@mdiary.local", expenses }),
    ).rejects.toEqual(new LegacyImportError("USER_NOT_FOUND"));
  });

  it("넣다가 실패하면 전부 되돌린다", async () => {
    const broken = [
      ...expenses,
      { ...expense("2023-07-01", "깨진 기록"), category: "NOPE" as never },
    ];

    await expect(
      importLegacyExpenses(prisma, { email, expenses: broken }),
    ).rejects.toThrow();
    expect(await prisma.expense.count({ where: { userId } })).toBe(0);
  });
});

describe("summarizeStoredByMonth", () => {
  it("저장된 기록의 월별 건수·합계를 돌려준다", async () => {
    await importLegacyExpenses(prisma, { email, expenses });

    expect(await summarizeStoredByMonth(prisma, userId)).toEqual([
      { month: "2023-05", count: 2, total: 10_000 },
      { month: "2023-06", count: 1, total: 5000 },
    ]);
  });
});
