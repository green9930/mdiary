import { monthOf } from "@/lib/date";
import { convertQuickPeriod, resolvePeriodQuery } from "@/lib/periodUtils";
import { countChars, takeLastChars } from "@/lib/text";
import { SEARCH_RULES } from "@/shared/expenseConstants";
import { DATE_RULES, SEARCH_TEXTS } from "@/shared/sharedConstants";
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

// 검색어를 글자 그대로, 대소문자 무시로 찾는 정규식
const keywordPattern = (keyword: string) =>
  new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu");

/** 일치 부분과 나머지로 나눈다 (대소문자 무시, 모든 일치). 강조에 쓴다 */
export const splitMatches = (text: string, keyword: string) => {
  const parts: { text: string; isMatch: boolean }[] = [];
  let last = 0;
  for (const match of text.matchAll(keywordPattern(keyword))) {
    if (match.index > last)
      parts.push({ text: text.slice(last, match.index), isMatch: false });
    parts.push({ text: match[0], isMatch: true });
    last = match.index + match[0].length;
  }
  if (last < text.length)
    parts.push({ text: text.slice(last), isMatch: false });
  return parts;
};

/**
 * 내용 일치 줄: 첫 일치가 있는 줄 하나 (앞 공백 없이). 일치 앞은 10자까지 남기고 잘랐으면 앞에 `…`.
 * 뒤가 넘치면 화면이 말줄임한다. 내용이 없거나 일치하지 않으면 null
 */
export const convertContentSnippet = (
  content: string | null,
  keyword: string,
) => {
  if (content === null) return null;
  const pattern = keywordPattern(keyword);
  for (const raw of content.split("\n")) {
    const line = raw.trimStart();
    const match = pattern.exec(line);
    pattern.lastIndex = 0;
    if (!match) continue;
    const before = line.slice(0, match.index);
    const kept = takeLastChars(before, SEARCH_RULES.snippetLead);
    return `${kept === before ? "" : SEARCH_TEXTS.cutMark}${kept}${line.slice(match.index)}`;
  }
  return null;
};

/** 날짜 내림차순 목록을 순서대로 달마다 묶는다 (월 구분 줄) */
export const groupByMonth = <T extends { date: string }>(items: T[]) => {
  const groups: { month: string; items: T[] }[] = [];
  for (const item of items) {
    const month = monthOf(item.date);
    const group = groups.at(-1);
    if (group?.month === month) group.items.push(item);
    else groups.push({ month, items: [item] });
  }
  return groups;
};
