import { isValidDate } from "@/lib/date";
import { validationFailed, withApiErrors } from "@/server/apiResponse";
import { decodeListCursor } from "@/server/cursorUtils";
import { createExpense, getDayExpenses } from "@/server/expenseService";
import { getCategoryExpenses } from "@/server/listService";
import { getSessionUser, unauthorized } from "@/server/session";
import {
  categoryListQuerySchema,
  createExpenseSchema,
  fieldErrorCodes,
} from "@/shared/expenseSchema";

// 지출 등록 (데이터 아키텍처 8-1·8-2)
export const POST = withApiErrors(async (request: Request) => {
  const body: unknown = await request.json().catch(() => undefined);
  if (body === undefined) return validationFailed({});
  const parsed = createExpenseSchema.safeParse(body);
  if (!parsed.success) return validationFailed(fieldErrorCodes(parsed.error));

  const user = await getSessionUser();
  if (!user) return unauthorized();

  return Response.json(await createExpense(user.id, parsed.data), {
    status: 201,
  });
});

// 카테고리별 목록 (데이터 아키텍처 8-1). 50건씩, 커서로 이어 받는다
const getCategoryList = async (params: URLSearchParams) => {
  const parsed = categoryListQuerySchema.safeParse(Object.fromEntries(params));
  if (!parsed.success) return validationFailed(fieldErrorCodes(parsed.error));
  const { cursor: rawCursor, category, ...query } = parsed.data;
  const cursor =
    rawCursor === undefined ? null : decodeListCursor(rawCursor, query.sort);
  if (rawCursor !== undefined && cursor === null)
    return validationFailed({ cursor: "INVALID" });

  const user = await getSessionUser();
  if (!user) return unauthorized();

  return Response.json(
    await getCategoryExpenses(
      user.id,
      { ...query, category: category ?? null },
      cursor,
    ),
  );
};

// 하루 기록 목록(date) 또는 카테고리별 목록(from·to) (데이터 아키텍처 8-1)
export const GET = withApiErrors(async (request: Request) => {
  const params = new URL(request.url).searchParams;
  if (params.has("from") || params.has("to")) return getCategoryList(params);

  const date = params.get("date");
  if (date === null || !isValidDate(date))
    return validationFailed({ date: "INVALID" });

  const user = await getSessionUser();
  if (!user) return unauthorized();

  return Response.json({ items: await getDayExpenses(user.id, date) });
});
