import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET, POST } from "@/app/api/expenses/route";
import { encodeListCursor } from "@/server/cursorUtils";
import { createExpense, getDayExpenses } from "@/server/expenseService";
import { getCategoryExpenses } from "@/server/listService";
import { getSessionUser } from "@/server/session";

vi.mock("@/server/session", async () => ({
  getSessionUser: vi.fn(),
  unauthorized: () => Response.json({ code: "UNAUTHORIZED" }, { status: 401 }),
}));
vi.mock("@/server/expenseService", () => ({
  createExpense: vi.fn(),
  getDayExpenses: vi.fn(),
}));
vi.mock("@/server/listService", () => ({ getCategoryExpenses: vi.fn() }));

const user = { id: "user-1", email: "user@mdiary.local" };

const body = {
  date: "2026-10-18",
  title: " 점심 ",
  category: "FOOD",
  amount: 8000,
  content: "",
  repeat: { type: "none" },
};

const request = (data: unknown) =>
  new Request("http://localhost/api/expenses", {
    method: "POST",
    body: typeof data === "string" ? data : JSON.stringify(data),
  });

beforeEach(() => {
  vi.mocked(getSessionUser).mockReset().mockResolvedValue(user);
  vi.mocked(createExpense)
    .mockReset()
    .mockResolvedValue({ id: "expense-1", date: "2026-10-18" });
});

describe("POST /api/expenses (데이터 아키텍처 8-1·8-3)", () => {
  it("검증을 거친 값으로 로그인 사용자의 기록을 만들고 201로 id와 날짜를 돌려준다", async () => {
    const response = await POST(request(body));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      id: "expense-1",
      date: "2026-10-18",
    });
    expect(createExpense).toHaveBeenCalledWith("user-1", {
      ...body,
      title: "점심",
      content: null,
    });
  });

  it("검증에 실패하면 400과 필드별 코드를 돌려주고 저장하지 않는다", async () => {
    const response = await POST(request({ ...body, title: "", amount: 0 }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: "VALIDATION",
      fields: { title: "REQUIRED", amount: "OUT_OF_RANGE" },
    });
    expect(createExpense).not.toHaveBeenCalled();
  });

  it("반복 등록을 그대로 넘기고, 할부 총액이 회차 수보다 작으면 400", async () => {
    const repeat = { type: "installment", count: 3, basis: "total" };
    expect((await POST(request({ ...body, repeat }))).status).toBe(201);
    expect(createExpense).toHaveBeenCalledWith(
      "user-1",
      expect.objectContaining({ repeat }),
    );

    const response = await POST(request({ ...body, amount: 2, repeat }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: "VALIDATION",
      fields: { amount: "BELOW_COUNT" },
    });
  });

  it("본문이 JSON이 아니면 400", async () => {
    const response = await POST(request("not json"));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: "VALIDATION", fields: {} });
  });

  it("저장 중 오류가 나면 500 INTERNAL로 답한다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(createExpense).mockRejectedValue(new Error("db down"));

    const response = await POST(request(body));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: "INTERNAL" });
  });

  it("세션이 없으면 401이고 저장하지 않는다", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(null);

    const response = await POST(request(body));

    expect(response.status).toBe(401);
    expect(createExpense).not.toHaveBeenCalled();
  });
});

describe("GET /api/expenses?date= (데이터 아키텍처 8-1 하루 목록)", () => {
  const items = [
    {
      id: "expense-1",
      date: "2026-10-18",
      title: "점심",
      category: "FOOD" as const,
      amount: 8000,
    },
  ];
  const get = (query: string) =>
    GET(new Request(`http://localhost/api/expenses${query}`));

  beforeEach(() => {
    vi.mocked(getDayExpenses).mockReset().mockResolvedValue(items);
  });

  it("로그인 사용자의 그날 기록을 돌려준다", async () => {
    const response = await get("?date=2026-10-18");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ items });
    expect(getDayExpenses).toHaveBeenCalledWith("user-1", "2026-10-18");
  });

  it("date가 없거나 잘못됐으면 400 VALIDATION", async () => {
    for (const query of ["", "?date=2026-02-30", "?date=abc"]) {
      const response = await get(query);

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        code: "VALIDATION",
        fields: { date: "INVALID" },
      });
    }
    expect(getDayExpenses).not.toHaveBeenCalled();
  });

  it("세션이 없으면 401", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(null);

    expect((await get("?date=2026-10-18")).status).toBe(401);
  });
});

describe("GET /api/expenses?from= (데이터 아키텍처 8-1 카테고리별 목록)", () => {
  const page = { items: [], nextCursor: null };
  const get = (query: string) =>
    GET(new Request(`http://localhost/api/expenses${query}`));
  const cursor = {
    date: "2026-10-18",
    id: "01a222a2-f1e9-7127-9692-395d9f458cf3",
  };

  beforeEach(() => {
    vi.mocked(getCategoryExpenses).mockReset().mockResolvedValue(page);
  });

  it("기간·카테고리·정렬과 풀어 낸 커서로 목록을 돌려준다", async () => {
    const response = await get(
      `?from=2026-01&to=2026-10&category=FOOD&sort=latest&cursor=${encodeListCursor(cursor)}`,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(page);
    expect(getCategoryExpenses).toHaveBeenCalledWith(
      "user-1",
      { from: "2026-01", to: "2026-10", category: "FOOD", sort: "latest" },
      cursor,
    );
  });

  it("카테고리가 없으면 전체, 커서가 없으면 첫 장", async () => {
    await get("?from=2026-10&to=2026-10");
    expect(getCategoryExpenses).toHaveBeenCalledWith(
      "user-1",
      { from: "2026-10", to: "2026-10", category: null, sort: "latest" },
      null,
    );
  });

  it("커서가 깨졌거나 정렬에 맞지 않으면 400 VALIDATION", async () => {
    const response = await get(
      `?from=2026-10&to=2026-10&sort=amount&cursor=${encodeListCursor(cursor)}`,
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: "VALIDATION",
      fields: { cursor: "INVALID" },
    });
  });

  it("기간이 잘못됐으면 400 VALIDATION", async () => {
    const response = await get("?from=2026-11&to=2026-10");

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: "VALIDATION",
      fields: { to: "OUT_OF_RANGE" },
    });
    expect(getCategoryExpenses).not.toHaveBeenCalled();
  });

  it("세션이 없으면 401", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(null);

    expect((await get("?from=2026-10&to=2026-10")).status).toBe(401);
  });
});
