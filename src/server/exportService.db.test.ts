import { v7 as uuidv7 } from "uuid";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { prisma } from "@/server/db";
import { getExportExpenses } from "@/server/exportService";

const userId = "export-service-user";
const otherId = "export-service-other";

const insert = (
  date: string,
  title: string,
  extra: { owner?: string; seriesId?: string; seq?: number } = {},
) =>
  prisma.expense.create({
    data: {
      id: uuidv7(),
      userId: extra.owner ?? userId,
      date: new Date(date),
      title,
      category: "FOOD",
      amount: 1000,
      content: null,
      seriesId: extra.seriesId ?? null,
      seq: extra.seq ?? null,
    },
  });

beforeAll(async () => {
  await prisma.user.createMany({
    data: [
      { id: userId, name: "내보내기", email: "export-service@mdiary.local" },
      { id: otherId, name: "다른", email: "export-service-o@mdiary.local" },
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

describe("getExportExpenses (화면 명세 SC-10 CSV 내보내기)", () => {
  it("내 기록 중 오늘까지를 날짜순(같은 날은 등록순)으로 돌려준다", async () => {
    await insert("2026-12-02", "둘째 날 1");
    await insert("2026-12-01", "첫날");
    await insert("2026-12-02", "둘째 날 2");
    await insert("2026-12-03", "내일");
    await insert("2026-12-01", "남의 기록", { owner: otherId });

    const rows = await getExportExpenses(userId, "2026-12-02");

    expect(rows.map(({ title }) => title)).toEqual([
      "첫날",
      "둘째 날 1",
      "둘째 날 2",
    ]);
    expect(rows[0]).toEqual({
      date: "2026-12-01",
      category: "FOOD",
      title: "첫날",
      amount: 1000,
      content: null,
      series: null,
    });
  });

  it("반복 기록은 종류·회차·전체 회차·계속 여부를 함께 준다", async () => {
    const seriesId = uuidv7();
    await prisma.series.create({
      data: {
        id: seriesId,
        userId,
        type: "INSTALLMENT",
        billingDay: 2,
        totalCount: 12,
        installmentTotal: 1_200_000,
      },
    });
    await insert("2026-12-02", "노트북", { seriesId, seq: 1 });
    await insert("2027-01-02", "노트북", { seriesId, seq: 2 });

    const rows = await getExportExpenses(userId, "2026-12-02");

    expect(rows).toHaveLength(1);
    expect(rows[0]?.series).toEqual({
      type: "INSTALLMENT",
      seq: 1,
      totalCount: 12,
      isContinuous: false,
    });
  });
});
