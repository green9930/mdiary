import { convertToKSTStr, monthOf } from "@/lib/date";
import { convertSearchPeriod } from "@/lib/searchUtils";
import { validationFailed, withApiErrors } from "@/server/apiResponse";
import { decodeListCursor } from "@/server/cursorUtils";
import { getSearchExpenses } from "@/server/listService";
import { getSessionUser, unauthorized } from "@/server/session";
import { fieldErrorCodes, searchQuerySchema } from "@/shared/expenseSchema";

// 검색 (데이터 아키텍처 8-1). 50건씩, 커서로 이어 받는다. 첫 장에만 건수·합계
export const GET = withApiErrors(async (request: Request) => {
  const parsed = searchQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return validationFailed(fieldErrorCodes(parsed.error));
  const { q, period, cursor: rawCursor } = parsed.data;
  const cursor =
    rawCursor === undefined ? null : decodeListCursor(rawCursor, "latest");
  if (rawCursor !== undefined && cursor === null)
    return validationFailed({ cursor: "INVALID" });

  const user = await getSessionUser();
  if (!user) return unauthorized();

  // 전체 기간은 2020년 1월 ~ 이번 달(KST)
  const { from, to } = convertSearchPeriod(period, monthOf(convertToKSTStr()));
  return Response.json(
    await getSearchExpenses(user.id, { q, from, to }, cursor),
  );
});
