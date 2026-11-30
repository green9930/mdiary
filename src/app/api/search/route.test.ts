import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/api/search/route";
import { encodeListCursor } from "@/server/cursorUtils";
import { getSearchExpenses } from "@/server/listService";
import { getSessionUser } from "@/server/session";

vi.mock("@/server/session", async () => ({
  getSessionUser: vi.fn(),
  unauthorized: () => Response.json({ code: "UNAUTHORIZED" }, { status: 401 }),
}));
vi.mock("@/server/listService", () => ({ getSearchExpenses: vi.fn() }));

const user = { id: "user-1", email: "user@mdiary.local" };
const page = {
  items: [],
  nextCursor: null,
  summary: { count: 0, total: 0 },
};
const cursor = {
  date: "2026-10-18",
  id: "01a222a2-f1e9-7127-9692-395d9f458cf3",
};

const get = (query: string) =>
  GET(new Request(`http://localhost/api/search${query}`));

beforeEach(() => {
  vi.mocked(getSessionUser).mockReset().mockResolvedValue(user);
  vi.mocked(getSearchExpenses).mockReset().mockResolvedValue(page);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("GET /api/search (데이터 아키텍처 8-1)", () => {
  it("검색어·기간과 풀어 낸 커서로 결과를 돌려준다", async () => {
    const response = await get(
      `?q=%20%EC%BF%A0%ED%8C%A1%20&from=2025-11&to=2026-10&cursor=${encodeListCursor(cursor)}`,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(page);
    expect(getSearchExpenses).toHaveBeenCalledWith(
      "user-1",
      { q: "쿠팡", from: "2025-11", to: "2026-10" },
      cursor,
    );
  });

  it("전체 기간은 2020년 1월 ~ 이번 달(KST)", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    // KST로는 2026-11-01 00:30
    vi.setSystemTime(new Date("2026-10-31T15:30:00Z"));

    await get("?q=쿠팡&period=all");
    expect(getSearchExpenses).toHaveBeenCalledWith(
      "user-1",
      { q: "쿠팡", from: "2020-01", to: "2026-11" },
      null,
    );
  });

  it("커서가 깨졌으면 400 VALIDATION", async () => {
    const response = await get("?q=쿠팡&period=all&cursor=broken");

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: "VALIDATION",
      fields: { cursor: "INVALID" },
    });
    expect(getSearchExpenses).not.toHaveBeenCalled();
  });

  it("검색어·기간이 잘못됐으면 400 VALIDATION", async () => {
    const response = await get("?q=%20&from=2026-11&to=2026-10");

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: "VALIDATION",
      fields: { q: "REQUIRED" },
    });
    expect(getSearchExpenses).not.toHaveBeenCalled();
  });

  it("세션이 없으면 401", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(null);

    expect((await get("?q=쿠팡&period=all")).status).toBe(401);
  });
});
