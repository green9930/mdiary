import { useInfiniteQuery } from "@tanstack/react-query";

import { getSearchResults } from "@/api/searchAPIs";
import { QUERY_KEYS } from "@/states/tanstackQuery/queryConstants";
import type { SearchPeriodType } from "@/types/expenseTypes";

/**
 * 검색 결과, 50건씩 무한 스크롤 (화면 명세 SC-05). 첫 장에 건수·합계가 붙는다.
 * 검색어가 없으면(검색 전) 부르지 않는다. 조건을 바꾸면 이전 결과를 보여준 채 갱신한다 (앱 기본값)
 */
export const useSearchResults = (q: string | null, period: SearchPeriodType) =>
  useInfiniteQuery({
    queryKey: [
      QUERY_KEYS.searchResults,
      q,
      period === "all" ? period : `${period.from}~${period.to}`,
    ],
    queryFn: ({ pageParam }) =>
      // enabled가 q를 보장한다
      getSearchResults(q ?? "", period, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
    enabled: q !== null,
  });
