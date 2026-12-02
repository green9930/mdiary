import { useMutation } from "@tanstack/react-query";

import { deleteAccount } from "@/api/accountAPIs";
import { hardNavigate } from "@/lib/navigation";
import type { LoginReasonType } from "@/shared/nextPath";
import { PATHS } from "@/shared/sharedConstants";

const WITHDRAWN: LoginReasonType = "withdrawn";

/** 회원 탈퇴 (화면 명세 SC-10). 성공하면 페이지를 새로 불러와 화면에 남은 데이터를 버리고 로그인 화면(탈퇴 안내)으로 간다 */
export const useDeleteAccount = () =>
  useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => hardNavigate(`${PATHS.login}?reason=${WITHDRAWN}`),
  });
