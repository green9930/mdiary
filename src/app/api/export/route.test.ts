import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/api/export/route";
import { getExportExpenses } from "@/server/exportService";
import { getSessionUser } from "@/server/session";

vi.mock("@/server/session", async () => ({
  getSessionUser: vi.fn(),
  unauthorized: () => Response.json({ code: "UNAUTHORIZED" }, { status: 401 }),
}));
vi.mock("@/server/exportService", () => ({ getExportExpenses: vi.fn() }));

beforeEach(() => {
  // 한국 시간 2026-12-02 09:00
  vi.useFakeTimers({ now: new Date("2026-12-02T00:00:00Z") });
  vi.mocked(getSessionUser)
    .mockReset()
    .mockResolvedValue({ id: "user-1", email: "user@mdiary.local" });
  vi.mocked(getExportExpenses)
    .mockReset()
    .mockResolvedValue([
      {
        date: "2026-12-01",
        category: "FOOD",
        title: "점심",
        amount: 8000,
        content: null,
        series: null,
      },
    ]);
});

afterEach(() => vi.useRealTimers());

describe("GET /api/export (화면 명세 SC-10 CSV 내보내기)", () => {
  it("오늘(한국 시간)까지의 기록을 CSV 첨부 파일로 돌려준다", async () => {
    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(
      "text/csv; charset=utf-8",
    );
    expect(response.headers.get("content-disposition")).toBe(
      'attachment; filename="dasseum-2026-12-02.csv"',
    );
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(getExportExpenses).toHaveBeenCalledWith("user-1", "2026-12-02");
    // text()는 BOM을 지우므로 바이트로 확인한다
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(new TextDecoder().decode(bytes.slice(3))).toBe(
      "날짜,카테고리,제목,금액,내용,반복,회차\r\n2026-12-01,식비,점심,8000,,없음,\r\n",
    );
  });

  it("세션이 없으면 401", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(null);

    expect((await GET()).status).toBe(401);
    expect(getExportExpenses).not.toHaveBeenCalled();
  });
});
