import { apiFetch } from "@/api/apiClient";
import type { SearchPeriodType, SearchResultPage } from "@/types/expenseTypes";

/**
 * 검색 결과 한 장 (데이터 아키텍처 8-1 `GET /api/search`). cursor가 null이면 첫 장이고 건수·합계가 붙는다.
 * 전체 기간은 `period=all`로 보내 서버가 이번 달까지로 정한다
 */
export const getSearchResults = (
  q: string,
  period: SearchPeriodType,
  cursor: string | null,
) => {
  const params = new URLSearchParams({ q });
  if (period === "all") params.set("period", period);
  else {
    params.set("from", period.from);
    params.set("to", period.to);
  }
  if (cursor) params.set("cursor", cursor);
  return apiFetch<SearchResultPage>(`/api/search?${params}`);
};
