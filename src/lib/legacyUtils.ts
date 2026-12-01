// 구버전 데이터 이전 (데이터 아키텍처 10장): Firestore `expend` 문서를 반복 없는 기록 값으로 바꾼다.
// 검증은 등록 요청과 같은 규칙(createExpenseSchema)을 쓴다

import { monthOf } from "@/lib/date";
import { createExpenseSchema, fieldErrorCodes } from "@/shared/expenseSchema";
import type { CategoryType } from "@/types/expenseTypes";

/** 내보낸 JSON의 문서 한 건. 구버전 데이터라 값의 형태를 믿지 않는다 */
export interface LegacyExpenseDoc {
  id: string;
  title?: unknown;
  content?: unknown;
  category?: unknown;
  date?: unknown;
  price?: unknown;
  username?: unknown;
}

/** 옮길 기록 한 건 (반복 없음) */
export interface LegacyExpenseValue {
  date: string;
  title: string;
  category: CategoryType;
  amount: number;
  content: string | null;
}

export type LegacyConvertResultType =
  | { ok: true; value: LegacyExpenseValue }
  | { ok: false; id: string; date: string; errors: Record<string, string> };

export type LegacyConvertFailureType = Extract<
  LegacyConvertResultType,
  { ok: false }
>;

export interface MonthSummary {
  month: string;
  count: number;
  total: number;
}

// 구버전 카테고리 9종. 학비·문화생활만 이름이 바뀌었다
const LEGACY_CATEGORIES: Record<string, CategoryType> = {
  식비: "FOOD",
  가전: "APPLIANCE",
  교통: "TRANSPORT",
  의료: "MEDICAL",
  의류: "CLOTHING",
  미용: "BEAUTY",
  문화생활: "CULTURE",
  학비: "EDUCATION",
  기타: "ETC",
};

// 금액은 숫자만 있는 문자열이어야 한다. 아니면 NaN으로 넘겨 범위 오류가 나게 한다
const convertPrice = (price: unknown) =>
  typeof price === "string" && /^\d+$/.test(price.trim())
    ? Number(price.trim())
    : Number.NaN;

/** 문서 한 건을 바꾼다. 바꿀 수 없으면 오류 필드와 코드를 돌려준다 */
export const convertLegacyExpense = (
  doc: LegacyExpenseDoc,
): LegacyConvertResultType => {
  const parsed = createExpenseSchema.safeParse({
    date: doc.date,
    title: doc.title,
    category:
      typeof doc.category === "string"
        ? LEGACY_CATEGORIES[doc.category]
        : undefined,
    amount: convertPrice(doc.price),
    content: doc.content,
    repeat: { type: "none" },
  });
  if (!parsed.success)
    return {
      ok: false,
      id: doc.id,
      date: typeof doc.date === "string" ? doc.date : "",
      errors: fieldErrorCodes(parsed.error),
    };
  const { date, title, category, amount, content } = parsed.data;
  return { ok: true, value: { date, title, category, amount, content } };
};

/** 문서 전체를 바꾼다. 기록은 날짜순(같은 날은 원래 순서)으로 둔다: 이 순서대로 id(UUID v7)를 만든다 */
export const convertLegacyExpenses = (docs: LegacyExpenseDoc[]) => {
  const expenses: LegacyExpenseValue[] = [];
  const failures: LegacyConvertFailureType[] = [];
  for (const doc of docs) {
    const result = convertLegacyExpense(doc);
    if (result.ok) expenses.push(result.value);
    else failures.push(result);
  }
  // Array.prototype.sort는 안정 정렬이라 같은 날은 원래 순서가 유지된다
  expenses.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return { expenses, failures };
};

/** 월별 건수·합계 (달 순서). 구버전과 새 서비스를 대조할 때 쓴다 */
export const summarizeByMonth = (
  items: { date: string; amount: number }[],
): MonthSummary[] => {
  const byMonth = new Map<string, MonthSummary>();
  for (const { date, amount } of items) {
    const month = monthOf(date);
    const summary = byMonth.get(month) ?? { month, count: 0, total: 0 };
    summary.count += 1;
    summary.total += amount;
    byMonth.set(month, summary);
  }
  return [...byMonth.values()].sort((a, b) => (a.month < b.month ? -1 : 1));
};
