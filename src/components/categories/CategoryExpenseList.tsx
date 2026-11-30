"use client";

import { useRef } from "react";

import ListItem from "@/components/elements/ListItem";
import SeriesBadge from "@/components/expense/SeriesBadge";
import Dropdown from "@/components/overlays/Dropdown";
import EmptyState from "@/components/states/EmptyState";
import LoadError from "@/components/states/LoadError";
import LoadMoreStatus from "@/components/states/LoadMoreStatus";
import RefreshErrorBar from "@/components/states/RefreshErrorBar";
import { SkeletonArea, SkeletonListItem } from "@/components/states/Skeleton";
import { useCategoryExpenses } from "@/hooks/useCategoryExpenses";
import { useLoadMoreTrigger } from "@/hooks/useLoadMoreTrigger";
import { formatAmount } from "@/lib/amount";
import {
  type CategoriesQuery,
  convertCategoryLabel,
} from "@/lib/categoriesUtils";
import { formatListDate } from "@/lib/date";
import { getQueryView } from "@/lib/queryView";
import {
  ARIA_LABELS,
  SORT_TEXTS,
  STATE_TEXTS,
  STATS_TEXTS,
} from "@/shared/sharedConstants";
import type { CategoryStats, ListSortType } from "@/types/expenseTypes";

interface CategoryExpenseListProps {
  query: CategoriesQuery;
  /** 기간 합계. 목록 요약의 건수·합계를 여기서 꺼낸다 (따로 조회하지 않음) */
  stats: CategoryStats;
  onSortChange: (sort: ListSortType) => void;
  /** 항목을 누르면 그 기록의 상세 시트를 연다 */
  onSelect: (id: string) => void;
}

const SORT_OPTIONS = [
  { value: "latest", label: SORT_TEXTS.latest },
  { value: "amount", label: SORT_TEXTS.amount },
] as const;

// 카테고리별 내역 목록 (화면 명세 SC-04, 와이어프레임 ⑥~⑩): 요약·정렬 + 항목, 50건씩 무한 스크롤
const CategoryExpenseList = ({
  query,
  stats,
  onSortChange,
  onSelect,
}: CategoryExpenseListProps) => {
  const listQuery = useCategoryExpenses(query);
  const view = getQueryView(listQuery);
  const summaryRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const {
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = listQuery;

  useLoadMoreTrigger(
    endRef,
    view.view === "data" &&
      hasNextPage &&
      !isFetchingNextPage &&
      !isFetchNextPageError,
    () => void fetchNextPage(),
  );

  const { category } = query;
  const label = category ? convertCategoryLabel(category) : STATS_TEXTS.all;
  const summary = category
    ? (stats.categories.find((row) => row.category === category) ?? {
        total: 0,
        count: 0,
      })
    : stats;
  // 기간이 여러 해에 걸치면 날짜에 해를 붙인다
  const withYear = query.from.slice(0, 4) !== query.to.slice(0, 4);
  const items = listQuery.data?.pages.flatMap((page) => page.items) ?? [];

  // 정렬을 바꾸면 목록 맨 위로: 요약 줄이 화면 위로 지나갔을 때만 되돌린다
  const changeSort = (sort: ListSortType) => {
    const summaryRow = summaryRef.current;
    if (summaryRow && summaryRow.getBoundingClientRect().top < 0)
      summaryRow.scrollIntoView?.({ block: "start" });
    onSortChange(sort);
  };

  const renderItems = () => {
    if (view.view === "loadError")
      return (
        <LoadError
          onRetry={() => void listQuery.refetch()}
          retrying={listQuery.isFetching}
        />
      );
    if (view.view === "skeleton")
      return (
        <SkeletonArea>
          <SkeletonListItem />
          <SkeletonListItem />
          <SkeletonListItem />
        </SkeletonArea>
      );
    if (items.length === 0)
      return (
        <EmptyState
          message={
            category
              ? STATE_TEXTS.noCategoryRecords(label)
              : STATE_TEXTS.noPeriodRecords
          }
        />
      );
    return (
      <>
        <ul>
          {items.map((item) => (
            <li key={item.id}>
              <ListItem
                category={item.category}
                title={item.title}
                badge={item.series && <SeriesBadge series={item.series} />}
                subtitle={formatListDate(item.date, withYear)}
                amount={formatAmount(item.amount)}
                onClick={() => onSelect(item.id)}
              />
            </li>
          ))}
        </ul>
        <div ref={endRef} />
        <LoadMoreStatus
          loading={isFetchingNextPage}
          failed={isFetchNextPageError}
          onRetry={() => void fetchNextPage()}
        />
      </>
    );
  };

  return (
    <section className="flex flex-col">
      {view.refreshFailed && (
        <RefreshErrorBar
          onRetry={() => void listQuery.refetch()}
          retrying={listQuery.isFetching}
        />
      )}
      <div
        ref={summaryRef}
        className="flex h-12 scroll-mt-2 items-center justify-between gap-2 border-b border-line"
      >
        <p className="flex min-w-0 items-baseline gap-2 text-body text-text01">
          <span className="truncate">
            {STATS_TEXTS.listSummary(label, summary.count)}
          </span>
          <span className="shrink-0 text-body-strong text-primary tabular-nums">
            {formatAmount(summary.total)}
          </span>
        </p>
        <Dropdown
          aria-label={ARIA_LABELS.sort}
          align="end"
          options={SORT_OPTIONS}
          value={query.sort}
          onValueChange={changeSort}
        />
      </div>
      {renderItems()}
    </section>
  );
};

export default CategoryExpenseList;
