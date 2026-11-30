import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { searchPath } from "@/lib/navigation";
import { resolveSearchQuery, type SearchQuery } from "@/lib/searchUtils";
import { URL_PARAMS } from "@/shared/sharedConstants";
import type { SearchPeriodType } from "@/types/expenseTypes";

/**
 * 검색 화면의 검색어·기간을 URL 쿼리로 다룬다 (화면 명세 SC-05, 공통 규약 상태를 URL에 둔다).
 * 바꿀 때는 기록을 쌓지 않는다(replace). 잘못된 쿼리는 기본값으로 그리고 주소도 바꾼다
 */
export const useSearchQuery = (thisMonth: string) => {
  const router = useRouter();
  const params = useSearchParams();
  const raw = {
    q: params.get(URL_PARAMS.keyword),
    from: params.get(URL_PARAMS.from),
    to: params.get(URL_PARAMS.to),
    period: params.get(URL_PARAMS.period),
  };
  const query = resolveSearchQuery(raw, thisMonth);
  // 열린 상세 시트는 조건을 바꿔도 남긴다
  const expense = params.get(URL_PARAMS.expense);
  const path = searchPath(query, expense);
  const hasQuery = Object.values(raw).some((value) => value !== null);
  const periodChanged =
    query.period === "all"
      ? raw.period !== "all" || raw.from !== null || raw.to !== null
      : raw.period !== null ||
        raw.from !== query.period.from ||
        raw.to !== query.period.to;
  const needsReplace = hasQuery && (raw.q !== query.q || periodChanged);

  useEffect(() => {
    if (needsReplace) router.replace(path, { scroll: false });
  }, [needsReplace, router, path]);

  const go = (next: Partial<SearchQuery>) => {
    router.replace(searchPath({ ...query, ...next }, expense), {
      scroll: false,
    });
  };

  return {
    query,
    /** 검색어를 바꾼다. null = 검색 전. 기간은 유지한다 */
    setKeyword: (q: string | null) => go({ q }),
    /** 기간을 바꾼다. 검색어는 유지한다 */
    setPeriod: (period: SearchPeriodType) => go({ period }),
  };
};
