// 구버전 데이터 이전 (데이터 아키텍처 10장). 이전 스크립트가 대상 DB 연결을 넘겨 부른다
// (앱의 prisma는 앱 환경 변수 전체를 요구하므로 쓰지 않는다)

import { v7 as uuidv7 } from "uuid";

import type { PrismaClient } from "@/generated/prisma/client";
import { convertToDateStr, convertToDbDate } from "@/lib/date";
import { type LegacyExpenseValue, summarizeByMonth } from "@/lib/legacyUtils";

type LegacyImportErrorCodeType = "USER_NOT_FOUND" | "HAS_EXPENSES";

export class LegacyImportError extends Error {
  constructor(readonly code: LegacyImportErrorCodeType) {
    super(code);
    this.name = "LegacyImportError";
  }
}

/**
 * 이메일의 사용자에게 기록을 한 트랜잭션으로 넣는다. 모두 반복 없는 기록이다.
 * 기록이 이미 있으면 두 번 넣지 않도록 멈춘다. id(UUID v7)는 넘긴 순서대로 만든다
 */
export const importLegacyExpenses = (
  db: PrismaClient,
  { email, expenses }: { email: string; expenses: LegacyExpenseValue[] },
) =>
  db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (!user) throw new LegacyImportError("USER_NOT_FOUND");
    if ((await tx.expense.count({ where: { userId: user.id } })) > 0)
      throw new LegacyImportError("HAS_EXPENSES");

    const { count } = await tx.expense.createMany({
      data: expenses.map((expense) => ({
        ...expense,
        id: uuidv7(),
        userId: user.id,
        date: convertToDbDate(expense.date),
      })),
    });
    return { userId: user.id, inserted: count };
  });

/** 저장된 기록의 월별 건수·합계 (구버전과 대조) */
export const summarizeStoredByMonth = async (
  db: PrismaClient,
  userId: string,
) => {
  const rows = await db.expense.findMany({
    where: { userId },
    select: { date: true, amount: true },
  });
  return summarizeByMonth(
    rows.map(({ date, amount }) => ({ date: convertToDateStr(date), amount })),
  );
};
