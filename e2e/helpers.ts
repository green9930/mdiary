import { expect, type Page } from "@playwright/test";

/**
 * 테스트 로그인(P3): 테스트 사용자(test@mdiary.local)로 세션을 만든다.
 * email을 주면 그 이메일의 1회용 사용자로 들어온다 (탈퇴 테스트)
 */
export const loginAsTestUser = async (page: Page, email?: string) => {
  const response = await page.request.post("/api/auth/test-login", {
    data: email ? { email } : {},
  });
  expect(response.ok()).toBe(true);
};
