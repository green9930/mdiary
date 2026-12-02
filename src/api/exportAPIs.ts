import { apiFetchBlob } from "@/api/apiClient";

/** CSV 내보내기 (데이터 아키텍처 8-1 `GET /api/export`) */
export const getExpensesCsv = () => apiFetchBlob("/api/export");
