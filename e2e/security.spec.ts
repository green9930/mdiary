import { expect, test } from "@playwright/test";

// 모든 응답의 보안 헤더 (F12). 화면·API·정적 파일 모두 같다
test.describe("보안 헤더 (F12)", () => {
  for (const path of ["/login", "/api/calendar?month=2026-10", "/icon.svg"]) {
    test(`${path} 응답에 보안 헤더가 붙는다`, async ({ request }) => {
      const response = await request.get(path);
      const headers = response.headers();

      expect(headers["x-content-type-options"]).toBe("nosniff");
      expect(headers["x-frame-options"]).toBe("DENY");
      expect(headers["referrer-policy"]).toBe(
        "strict-origin-when-cross-origin",
      );
      expect(headers["permissions-policy"]).toBe(
        "camera=(), microphone=(), geolocation=()",
      );
    });
  }
});
