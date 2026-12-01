import { apiFetch } from "@/api/apiClient";

/** 탈퇴 (데이터 아키텍처 9장 `DELETE /api/me`) */
export const deleteAccount = () =>
  apiFetch<undefined>("/api/me", { method: "DELETE" });
