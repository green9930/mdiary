import { z } from "zod";

import { isValidDate } from "@/lib/date";
import { EXPENSE_RULES } from "@/shared/expenseConstants";
import type { ListSortType } from "@/types/expenseTypes";

// 목록 커서: 마지막 항목의 정렬 키를 묶은 불투명 문자열 (데이터 아키텍처 6장).
// 화면은 받은 그대로 다음 요청에 돌려보낸다

/**
 * 목록 커서의 정렬 키. 최신순은 `date DESC, id DESC`,
 * 큰 금액순은 amount를 더해 `amount DESC, date DESC, id DESC`
 */
export interface ListCursor {
  date: string;
  id: string;
  amount?: number;
}

const latestSchema = z.strictObject({
  date: z.string().refine(isValidDate),
  id: z.uuid(),
});

const cursorSchemas = {
  latest: latestSchema,
  amount: latestSchema.extend({
    amount: z
      .number()
      .int()
      .min(EXPENSE_RULES.amountMin)
      .max(EXPENSE_RULES.amountMax),
  }),
};

/** 정렬 키를 커서 문자열로 (base64url JSON) */
export const encodeListCursor = (keys: ListCursor) =>
  Buffer.from(JSON.stringify(keys)).toString("base64url");

/** 커서 문자열을 그 정렬의 키로. 깨졌거나 정렬에 맞지 않으면 null */
export const decodeListCursor = (
  cursor: string,
  sort: ListSortType,
): ListCursor | null => {
  try {
    const parsed = cursorSchemas[sort].safeParse(
      JSON.parse(Buffer.from(cursor, "base64url").toString()),
    );
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};
