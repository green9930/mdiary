import { type ReactNode, useId, useRef } from "react";

import ListItem from "@/components/elements/ListItem";
import SeriesBadge from "@/components/expense/SeriesBadge";
import HighlightText from "@/components/search/HighlightText";
import LoadMoreStatus from "@/components/states/LoadMoreStatus";
import { useLoadMoreTrigger } from "@/hooks/useLoadMoreTrigger";
import { formatAmount } from "@/lib/amount";
import { formatListDate, formatMonth } from "@/lib/date";
import {
  convertContentSnippet,
  groupByMonth,
  splitMatches,
} from "@/lib/searchUtils";
import { SEARCH_TEXTS } from "@/shared/sharedConstants";
import type { SearchResultItem } from "@/types/expenseTypes";

interface SearchResultListProps {
  items: SearchResultItem[]; // 불러온 결과 전체, 날짜 내림차순
  keyword: string; // 강조할 검색어
  hasNextPage: boolean;
  loadingMore: boolean; // 다음 장을 불러오는 중
  loadMoreFailed: boolean; // 다음 장 불러오기 실패
  onLoadMore: () => void;
  onSelect: (id: string) => void;
}

interface MonthGroupProps {
  month: string;
  children: ReactNode;
}

// 월 구분 줄 + 그 달의 항목 (토큰 5-4 월 구분 줄: body-strong, 아래 line)
const MonthGroup = ({ month, children }: MonthGroupProps) => {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId}>
      <h2
        id={headingId}
        className="border-b border-line pt-4 pb-2 text-body-strong text-text01"
      >
        {formatMonth(month)}
      </h2>
      <ul>{children}</ul>
    </section>
  );
};

// 검색 결과 목록 (화면 명세 SC-05, 와이어프레임 ②⑤⑥⑦): 달마다 구분 줄, 제목의 일치 부분 강조.
// 제목이 일치하지 않고 내용이 일치하면 날짜 옆에 내용 일치 줄을 강조해 보여준다. 50건씩 무한 스크롤
const SearchResultList = ({
  items,
  keyword,
  hasNextPage,
  loadingMore,
  loadMoreFailed,
  onLoadMore,
  onSelect,
}: SearchResultListProps) => {
  const endRef = useRef<HTMLDivElement>(null);
  useLoadMoreTrigger(
    endRef,
    hasNextPage && !loadingMore && !loadMoreFailed,
    onLoadMore,
  );

  return (
    <div className="flex flex-col">
      {groupByMonth(items).map(({ month, items: monthItems }) => (
        <MonthGroup key={month} month={month}>
          {monthItems.map((item) => {
            const date = formatListDate(item.date, false);
            const titleMatched = splitMatches(item.title, keyword).some(
              (part) => part.isMatch,
            );
            // 제목과 내용이 모두 일치하면 제목만 강조한다
            const snippet = titleMatched
              ? null
              : convertContentSnippet(item.content, keyword);
            return (
              <li key={item.id}>
                <ListItem
                  category={item.category}
                  title={<HighlightText text={item.title} keyword={keyword} />}
                  badge={item.series && <SeriesBadge series={item.series} />}
                  subtitle={
                    snippet ? (
                      <>
                        {date}
                        {SEARCH_TEXTS.contentSeparator}
                        <HighlightText text={snippet} keyword={keyword} />
                      </>
                    ) : (
                      date
                    )
                  }
                  amount={formatAmount(item.amount)}
                  onClick={() => onSelect(item.id)}
                />
              </li>
            );
          })}
        </MonthGroup>
      ))}
      <div ref={endRef} />
      <LoadMoreStatus
        loading={loadingMore}
        failed={loadMoreFailed}
        onRetry={onLoadMore}
      />
    </div>
  );
};

export default SearchResultList;
