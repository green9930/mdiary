import type { Prisma } from "@/generated/prisma/client";
import type { CategoriesQuery } from "@/lib/categoriesUtils";
import { addMonths, convertToDateStr, convertToDbDate } from "@/lib/date";
import { encodeListCursor, type ListCursor } from "@/server/cursorUtils";
import { prisma } from "@/server/db";
import { extendContinuousSeries } from "@/server/seriesService";
import { LIST_RULES } from "@/shared/expenseConstants";
import type {
  ExpenseListItem,
  ExpenseListSeriesType,
  Period,
  SearchResultPage,
  SeriesKindType,
} from "@/types/expenseTypes";

// 목록 조회: 목록 항목 모양과 커서로 나눠 받기 (데이터 아키텍처 6장, 8-1)

/** 목록 항목에 필요한 열 */
export const LIST_ITEM_SELECT = {
  id: true,
  date: true,
  title: true,
  category: true,
  amount: true,
  seq: true,
  series: { select: { id: true, type: true, totalCount: true } },
} satisfies Prisma.ExpenseSelect;

type ListRowType = Prisma.ExpenseGetPayload<{
  select: typeof LIST_ITEM_SELECT;
}>;

/** 목록 항목의 반복 정보. 할부에 총 회차가 없으면 깨진 데이터라 에러를 낸다 */
export const toListSeries = (
  series: { id: string; type: SeriesKindType; totalCount: number | null },
  seq: number,
): ExpenseListSeriesType => {
  const { id, type, totalCount } = series;
  if (type === "RECURRING") return { type, seq, totalCount };
  if (totalCount === null) {
    throw new Error(`할부 묶음에 총 회차가 없습니다: ${id}`);
  }
  return { type, seq, totalCount };
};

/** DB 행을 목록 항목으로 */
export const convertListItem = ({
  series,
  seq,
  ...row
}: ListRowType): ExpenseListItem => ({
  ...row,
  date: convertToDateStr(row.date),
  ...(series && seq !== null ? { series: toListSeries(series, seq) } : {}),
});

// 기간: 시작 달 1일 ~ 끝 달 말일 (데이터 아키텍처 6장)
const periodWhere = ({ from, to }: Period) => ({
  gte: convertToDbDate(`${from}-01`),
  lt: convertToDbDate(`${addMonths(to, 1)}-01`),
});

// 한 건 더 받은 행에서 한 장과 다음 장 커서를 만든다
const toPage = <T extends ExpenseListItem>(items: T[], withAmount: boolean) => {
  const page = items.slice(0, LIST_RULES.pageSize);
  const last = page.at(-1);
  const nextCursor =
    items.length > LIST_RULES.pageSize && last
      ? encodeListCursor({
          date: last.date,
          id: last.id,
          ...(withAmount ? { amount: last.amount } : {}),
        })
      : null;
  return { items: page, nextCursor };
};

// 커서 다음부터: 정렬 키가 커서보다 작은 행
const afterCursor = (
  cursor: ListCursor,
  withAmount: boolean,
): Prisma.ExpenseWhereInput => {
  const date = convertToDbDate(cursor.date);
  const byDate = [{ date: { lt: date } }, { date, id: { lt: cursor.id } }];
  if (!withAmount || cursor.amount === undefined) return { OR: byDate };
  const { amount } = cursor;
  return {
    OR: [
      { amount: { lt: amount } },
      ...byDate.map((condition) => ({ amount, ...condition })),
    ],
  };
};

/**
 * 카테고리별 목록 (데이터 아키텍처 6장 SC-04 목록, `GET /api/expenses?from=`).
 * 최신순 `date DESC, id DESC` / 큰 금액순 `amount DESC, date DESC, id DESC`, 50건씩.
 * 계속 반복은 끝 달까지 먼저 연장한다 (5-4 조회 직전)
 */
export const getCategoryExpenses = async (
  userId: string,
  { from, to, category, sort }: CategoriesQuery,
  cursor: ListCursor | null,
): Promise<{ items: ExpenseListItem[]; nextCursor: string | null }> => {
  await extendContinuousSeries({ userId, untilMonth: to });
  const byAmount = sort === "amount";
  const rows = await prisma.expense.findMany({
    where: {
      userId,
      date: periodWhere({ from, to }),
      ...(category ? { category } : {}),
      ...(cursor ? afterCursor(cursor, byAmount) : {}),
    },
    orderBy: [
      ...(byAmount ? [{ amount: "desc" as const }] : []),
      { date: "desc" },
      { id: "desc" },
    ],
    // 한 건 더 받아 다음 장이 있는지 본다
    take: LIST_RULES.pageSize + 1,
    select: LIST_ITEM_SELECT,
  });

  return toPage(rows.map(convertListItem), byAmount);
};

// LIKE 특수문자(`\`·`%`·`_`)를 글자 그대로 찾도록 이스케이프한다. Prisma contains는 이스케이프하지 않는다
const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");

/**
 * 검색 (데이터 아키텍처 6장 SC-05, `GET /api/search`). 기간 안에서 제목 또는 내용에 검색어가 들어간 기록,
 * `date DESC, id DESC` 50건씩. 대소문자는 무시하고 `%`·`_`·`\`는 글자 그대로 찾는다.
 * 첫 장(cursor 없음)에만 일치 기록 전체의 건수·합계를 붙인다. 계속 반복은 끝 달까지 먼저 연장한다 (5-4)
 */
export const getSearchExpenses = async (
  userId: string,
  { q, from, to }: Period & { q: string },
  cursor: ListCursor | null,
): Promise<SearchResultPage> => {
  await extendContinuousSeries({ userId, untilMonth: to });
  const keyword = escapeLike(q);
  const where: Prisma.ExpenseWhereInput = {
    userId,
    date: periodWhere({ from, to }),
    OR: [
      { title: { contains: keyword, mode: "insensitive" } },
      { content: { contains: keyword, mode: "insensitive" } },
    ],
  };
  const [rows, summary] = await Promise.all([
    prisma.expense.findMany({
      where: cursor ? { AND: [where, afterCursor(cursor, false)] } : where,
      orderBy: [{ date: "desc" }, { id: "desc" }],
      take: LIST_RULES.pageSize + 1,
      select: { ...LIST_ITEM_SELECT, content: true },
    }),
    cursor
      ? null
      : prisma.expense.aggregate({
          where,
          _count: { _all: true },
          _sum: { amount: true },
        }),
  ]);

  const page = toPage(
    rows.map(({ content, ...row }) => ({ ...convertListItem(row), content })),
    false,
  );
  return summary
    ? {
        ...page,
        summary: {
          count: summary._count._all,
          total: summary._sum.amount ?? 0,
        },
      }
    : page;
};
