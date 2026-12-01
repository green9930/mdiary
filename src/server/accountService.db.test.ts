import { v7 as uuidv7 } from "uuid";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { deleteUserAccount } from "@/server/accountService";
import { prisma } from "@/server/db";

afterAll(async () => {
  await prisma.$disconnect();
});

describe("deleteUserAccount (데이터 아키텍처 9장 탈퇴)", () => {
  const leaverId = "account-service-leaver";
  const stayerId = "account-service-stayer";
  const ids = [leaverId, stayerId];

  // 사용자마다 기록·반복·세션·로그인 계정을 하나씩 만든다
  const createOwner = async (id: string) => {
    await prisma.user.create({
      data: { id, name: "탈퇴", email: `${id}@mdiary.local` },
    });
    const seriesId = uuidv7();
    await prisma.series.create({
      data: { id: seriesId, userId: id, type: "RECURRING", billingDay: 5 },
    });
    await prisma.expense.create({
      data: {
        id: uuidv7(),
        userId: id,
        date: new Date("2026-10-05"),
        title: "월세",
        category: "LIVING",
        amount: 500000,
        seriesId,
        seq: 1,
      },
    });
    await prisma.session.create({
      data: {
        id: `${id}-session`,
        token: `${id}-token`,
        userId: id,
        expiresAt: new Date("2099-01-01"),
      },
    });
    await prisma.account.create({
      data: {
        id: `${id}-account`,
        accountId: id,
        providerId: "google",
        userId: id,
      },
    });
  };

  const countRows = async (id: string) => ({
    user: await prisma.user.count({ where: { id } }),
    expense: await prisma.expense.count({ where: { userId: id } }),
    series: await prisma.series.count({ where: { userId: id } }),
    session: await prisma.session.count({ where: { userId: id } }),
    account: await prisma.account.count({ where: { userId: id } }),
  });

  beforeEach(async () => {
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
    await createOwner(leaverId);
    await createOwner(stayerId);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  });

  it("사용자와 기록·반복·세션·로그인 계정을 모두 지우고, 다른 사용자 것은 남긴다", async () => {
    await deleteUserAccount(leaverId);

    expect(await countRows(leaverId)).toEqual({
      user: 0,
      expense: 0,
      series: 0,
      session: 0,
      account: 0,
    });
    expect(await countRows(stayerId)).toEqual({
      user: 1,
      expense: 1,
      series: 1,
      session: 1,
      account: 1,
    });
  });
});
