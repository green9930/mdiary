import { beforeEach, describe, expect, it, vi } from "vitest";

import { DELETE } from "@/app/api/me/route";
import { deleteUserAccount } from "@/server/accountService";
import { clearSessionCookies, getSessionUser } from "@/server/session";

vi.mock("@/server/session", async () => ({
  getSessionUser: vi.fn(),
  clearSessionCookies: vi.fn(),
  unauthorized: () => Response.json({ code: "UNAUTHORIZED" }, { status: 401 }),
}));
vi.mock("@/server/accountService", () => ({
  deleteUserAccount: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(getSessionUser)
    .mockReset()
    .mockResolvedValue({ id: "user-1", email: "user@mdiary.local" });
  vi.mocked(deleteUserAccount).mockReset().mockResolvedValue();
  vi.mocked(clearSessionCookies).mockReset().mockResolvedValue();
});

describe("DELETE /api/me (데이터 아키텍처 9장 탈퇴)", () => {
  it("사용자를 지우고 세션 쿠키를 지운 뒤 204", async () => {
    const response = await DELETE();

    expect(response.status).toBe(204);
    expect(deleteUserAccount).toHaveBeenCalledWith("user-1");
    expect(clearSessionCookies).toHaveBeenCalled();
  });

  it("세션이 없으면 401, 아무것도 지우지 않는다", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(null);

    expect((await DELETE()).status).toBe(401);
    expect(deleteUserAccount).not.toHaveBeenCalled();
  });

  it("지우다 실패하면 500, 쿠키는 그대로", async () => {
    vi.mocked(deleteUserAccount).mockRejectedValue(new Error("db"));

    expect((await DELETE()).status).toBe(500);
    expect(clearSessionCookies).not.toHaveBeenCalled();
  });
});
