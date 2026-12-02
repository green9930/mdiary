import { convertToDateStr, convertToDbDate } from "@/lib/date";
import type { ExportExpense } from "@/lib/exportUtils";
import { prisma } from "@/server/db";

/**
 * CSV로 내보낼 기록 (화면 명세 SC-10): 그 사용자의 오늘까지 기록 전체.
 * 미리 만들어 둔 미래 반복 건은 넣지 않는다. 날짜순, 같은 날은 등록순(id, UUID v7)
 */
export const getExportExpenses = async (
  userId: string,
  today: string,
): Promise<ExportExpense[]> => {
  const rows = await prisma.expense.findMany({
    where: { userId, date: { lte: convertToDbDate(today) } },
    orderBy: [{ date: "asc" }, { id: "asc" }],
    select: {
      date: true,
      category: true,
      title: true,
      amount: true,
      content: true,
      seq: true,
      series: {
        select: { type: true, totalCount: true, isContinuous: true },
      },
    },
  });
  return rows.map(({ date, seq, series, ...rest }) => ({
    ...rest,
    date: convertToDateStr(date),
    series:
      series && seq !== null
        ? {
            type: series.type,
            seq,
            totalCount: series.totalCount,
            isContinuous: series.isContinuous,
          }
        : null,
  }));
};
