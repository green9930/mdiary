import { prisma } from "@/server/db";

/**
 * 탈퇴: 사용자를 지운다. 기록·반복·세션·로그인 계정은 CASCADE로 함께 지워진다.
 * 삭제 문 하나라 일부만 지워진 상태가 생기지 않는다 (데이터 아키텍처 9장)
 */
export const deleteUserAccount = async (userId: string) => {
  await prisma.user.delete({ where: { id: userId } });
};
