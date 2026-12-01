import type { BetterAuthPlugin } from "better-auth";
import { createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { z } from "zod";

import { TEST_USER } from "@/server/tests/testUserConstants";

// 테스트 로그인(P3): POST /api/auth/test-login → 테스트 사용자로 세션을 만든다.
// email을 주면 그 이메일의 1회용 사용자로 들어온다 (탈퇴처럼 사용자를 지우는 E2E).
// auth.ts가 E2E_TEST_LOGIN=1이고 운영이 아닐 때만 붙이므로, 운영에는 경로가 없다.
export const testLogin = () =>
  ({
    id: "test-login",
    endpoints: {
      testLogin: createAuthEndpoint(
        "/test-login",
        {
          method: "POST",
          body: z.object({ email: z.email().optional() }),
        },
        async (ctx) => {
          const adapter = ctx.context.internalAdapter;
          const email = ctx.body.email ?? TEST_USER.email;
          const found = await adapter.findUserByEmail(email);
          const user =
            found?.user ??
            (await adapter.createUser(
              {
                // 1회용 사용자의 id는 Better Auth가 만든다
                ...(email === TEST_USER.email && { id: TEST_USER.id }),
                name: TEST_USER.name,
                email,
                emailVerified: true,
              },
              { method: "test-login" },
            ));
          const session = await adapter.createSession(user.id);
          await setSessionCookie(ctx, { session, user });
          return ctx.json({ email: user.email });
        },
      ),
    },
  }) satisfies BetterAuthPlugin;
