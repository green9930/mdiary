import { deleteUserAccount } from "@/server/accountService";
import { withApiErrors } from "@/server/apiResponse";
import {
  clearSessionCookies,
  getSessionUser,
  unauthorized,
} from "@/server/session";

// 탈퇴: 사용자와 모든 데이터를 지우고 세션 쿠키를 지운다 (데이터 아키텍처 9장)
export const DELETE = withApiErrors(async () => {
  const user = await getSessionUser();
  if (!user) return unauthorized();

  await deleteUserAccount(user.id);
  await clearSessionCookies();
  return new Response(null, { status: 204 });
});
