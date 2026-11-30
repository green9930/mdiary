import { monthOf } from "@/lib/date";
import { convertQuickPeriod, resolvePeriodQuery } from "@/lib/periodUtils";
import { countChars } from "@/lib/text";
import { SEARCH_RULES } from "@/shared/expenseConstants";
import { DATE_RULES } from "@/shared/sharedConstants";
import type { Period, SearchPeriodType } from "@/types/expenseTypes";

// 검색 화면의 검색어·기간 (화면 명세 SC-05)

interface SearchQueryInput {
  q: string | null;
  from: string | null;
  to: string | null;
  period: string | null;
}

export interface SearchQuery {
  /** 앞뒤 공백을 지운 검색어. null = 검색 전 */
  q: string | null;
  period: SearchPeriodType;
}

/** 검색어: 앞뒤 공백을 지운 1~50자. 비었거나 넘으면 null (가운데 띄어쓰기는 나누지 않는다) */
export const toSearchKeyword = (value: string) => {
  const keyword = value.trim();
  return keyword && countChars(keyword) <= SEARCH_RULES.keywordMax
    ? keyword
    : null;
};

/** 전체 기간은 2020년 1월 ~ 이번 달, 그 밖의 기간은 그대로 (화면 명세 공통 정책값 · 검색 기간) */
export const convertSearchPeriod = (
  period: SearchPeriodType,
  thisMonth: string,
): Period =>
  period === "all"
    ? { from: monthOf(DATE_RULES.minDate), to: thisMonth }
    : period;

/**
 * 검색 쿼리를 정한다. 잘못된 값은 오류 없이 기본값(검색어 없음 · 최근 1년)으로 바꾼다.
 * 직접 정한 기간은 60개월 한도가 없다
 */
export const resolveSearchQuery = (
  input: SearchQueryInput,
  thisMonth: string,
): SearchQuery => ({
  q: input.q === null ? null : toSearchKeyword(input.q),
  period:
    input.period === "all"
      ? "all"
      : (resolvePeriodQuery(input.from, input.to, Infinity) ??
        convertQuickPeriod(SEARCH_RULES.defaultMonths, thisMonth)),
});
