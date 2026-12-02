"use client";

import { useRouter } from "next/navigation";
import {
  type SubmitEvent,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";

import IconButton from "@/components/elements/IconButton";
import Spinner from "@/components/elements/Spinner";
import TextInput from "@/components/elements/TextInput";
import ExpenseDetailSheet from "@/components/expense/ExpenseDetailSheet";
import PeriodDropdown from "@/components/period/PeriodDropdown";
import PeriodPickerSheet from "@/components/period/PeriodPickerSheet";
import SearchResultList from "@/components/search/SearchResultList";
import EmptyState from "@/components/states/EmptyState";
import LoadError from "@/components/states/LoadError";
import RefreshErrorBar from "@/components/states/RefreshErrorBar";
import { SkeletonArea, SkeletonLine } from "@/components/states/Skeleton";
import { useExpenseSheetQuery } from "@/hooks/useExpenseSheetQuery";
import { runAfterLayerPops } from "@/hooks/useHistoryLayer";
import { useSearchQuery } from "@/hooks/useSearchQuery";
import { useSearchResults } from "@/hooks/useSearchResults";
import { formatAmount } from "@/lib/amount";
import { cn } from "@/lib/cn";
import { monthOf } from "@/lib/date";
import { editExpensePath } from "@/lib/navigation";
import { getQueryView } from "@/lib/queryView";
import { convertSearchPeriod, toSearchKeyword } from "@/lib/searchUtils";
import { SEARCH_RULES } from "@/shared/expenseConstants";
import { ARIA_LABELS, SEARCH_TEXTS, UNITS } from "@/shared/sharedConstants";
import { QUERY_RULES } from "@/states/tanstackQuery/queryConstants";
import type { Period } from "@/types/expenseTypes";
import CalendarIcon from "@/assets/icon_calendar.svg";
import CloseIcon from "@/assets/icon_close.svg";

interface SearchViewProps {
  today: string; // yyyy-mm-dd
}

// 결과 요약 첫 로딩
const ResultsSkeleton = () => {
  return (
    <SkeletonArea>
      <SkeletonLine width="1/2" />
      <SkeletonLine width="full" />
      <SkeletonLine width="full" />
    </SkeletonArea>
  );
};

// 검색 (화면 명세 SC-05): 검색 입력 + 기간 드롭다운·[기간 선택] + 결과 요약 + 결과 목록.
// 입력을 멈추고 0.3초 뒤(Enter는 바로) 주소의 q를 바꿔 검색한다. 항목을 누르면 상세 시트
const SearchView = ({ today }: SearchViewProps) => {
  const thisMonth = monthOf(today);
  const router = useRouter();
  const sheet = useExpenseSheetQuery();
  const { query, setKeyword, setPeriod } = useSearchQuery(thisMonth);
  const results = useSearchResults(query.q, query.period);
  const view = getQueryView(results);
  const inputRef = useRef<HTMLInputElement>(null);

  // 입력값과, 이 화면이 마지막으로 주소에 넣은 검색어
  const [text, setText] = useState(query.q ?? "");
  const [committed, setCommitted] = useState(query.q);
  // 주소의 검색어가 밖에서 바뀌면(탭 다시 누름, 뒤로 가기) 입력을 맞춘다.
  // 이 화면이 넣은 검색어면 그대로 둔다 (그사이 더 친 글자를 지우지 않게)
  const [shownQ, setShownQ] = useState(query.q);
  if (query.q !== shownQ) {
    setShownQ(query.q);
    if (query.q !== committed) {
      setCommitted(query.q);
      setText(query.q ?? "");
    }
  }

  const commit = (keyword: string | null) => {
    setCommitted(keyword);
    if (keyword !== query.q) setKeyword(keyword);
  };

  const commitTyped = useEffectEvent(() => commit(toSearchKeyword(text)));

  useEffect(() => {
    if (toSearchKeyword(text) === committed) return;
    const timer = setTimeout(commitTyped, QUERY_RULES.searchDelay);
    return () => clearTimeout(timer);
  }, [text, committed]);

  // 검색 전이면(들어올 때, 탭을 다시 눌렀을 때) 입력에 포커스
  useEffect(() => {
    if (query.q === null) inputRef.current?.focus();
  }, [query.q]);

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    commit(toSearchKeyword(text));
  };

  const clear = () => {
    setText("");
    commit(null);
    inputRef.current?.focus();
  };

  const [pickerOpen, setPickerOpen] = useState(false);
  // 시트가 쌓은 기록을 되돌린 뒤 옮긴다. 먼저 옮기면 되돌릴 때 바뀐 주소가 사라진다
  const [picked, setPicked] = useState<Period | null>(null);
  const applyAfterSheet = useEffectEvent((target: Period) => {
    runAfterLayerPops(() => setPeriod(target));
  });
  useEffect(() => {
    if (picked) applyAfterSheet(picked);
  }, [picked]);

  // 조건을 바꿔 다시 찾는 중: 이전 결과를 흐리게 두고 입력칸 오른쪽에 로딩
  const searching =
    query.q !== null && results.isFetching && results.isPlaceholderData;

  const renderResults = () => {
    if (query.q === null) return <EmptyState message={SEARCH_TEXTS.guide} />;
    if (view.view === "loadError")
      return (
        <LoadError
          onRetry={() => void results.refetch()}
          retrying={results.isFetching}
        />
      );
    if (view.view === "skeleton" || !results.data) return <ResultsSkeleton />;

    const summary = results.data.pages[0]?.summary ?? { count: 0, total: 0 };
    return (
      <div
        data-testid="search-results"
        className={cn("flex flex-col gap-3", searching && "opacity-50")}
      >
        {view.refreshFailed && (
          <RefreshErrorBar
            onRetry={() => void results.refetch()}
            retrying={results.isFetching}
          />
        )}
        {summary.count === 0 ? (
          <EmptyState
            message={
              query.period === "all"
                ? SEARCH_TEXTS.noResults(query.q)
                : SEARCH_TEXTS.noResultsInPeriod(query.q)
            }
          />
        ) : (
          <>
            <p className="flex min-w-0 items-baseline gap-2 text-body text-text01">
              <span className="truncate">{`${summary.count}${UNITS.count}`}</span>
              <span className="shrink-0 text-body-strong text-primary tabular-nums">
                {formatAmount(summary.total)}
              </span>
            </p>
            <SearchResultList
              items={results.data.pages.flatMap((page) => page.items)}
              keyword={query.q}
              hasNextPage={results.hasNextPage}
              loadingMore={results.isFetchingNextPage}
              loadMoreFailed={results.isFetchNextPageError}
              onLoadMore={() => void results.fetchNextPage()}
              onSelect={sheet.open}
            />
          </>
        )}
      </div>
    );
  };

  return (
    <main className="flex flex-col">
      <header className="sticky top-0 z-20 bg-bg px-4 pb-2">
        <div className="flex h-13 items-center">
          <h1 className="text-title-md">{SEARCH_TEXTS.title}</h1>
        </div>
        <form role="search" onSubmit={submit}>
          <TextInput
            ref={inputRef}
            aria-label={ARIA_LABELS.searchInput}
            placeholder={SEARCH_TEXTS.placeholder}
            enterKeyHint="search"
            value={text}
            onValueChange={setText}
            maxLength={SEARCH_RULES.keywordMax}
            showCounter={false}
            trailing={
              searching ? (
                <span className="text-text03">
                  <Spinner label={ARIA_LABELS.searching} />
                </span>
              ) : (
                text && (
                  <button
                    type="button"
                    aria-label={ARIA_LABELS.clearSearch}
                    onClick={clear}
                    className="touch-44 grid size-6 shrink-0 place-items-center text-text03 [&>svg]:size-5"
                  >
                    <CloseIcon />
                  </button>
                )
              )
            }
          />
        </form>
      </header>
      <div className="flex h-13 items-center justify-between px-4">
        <PeriodDropdown
          period={query.period}
          thisMonth={thisMonth}
          onSelect={setPeriod}
          onSelectAll={() => setPeriod("all")}
        />
        <IconButton
          aria-label={ARIA_LABELS.openPeriodPicker}
          onClick={() => setPickerOpen(true)}
        >
          <CalendarIcon />
        </IconButton>
      </div>
      <div className="flex flex-col gap-3 px-4 pb-6">{renderResults()}</div>
      <PeriodPickerSheet
        open={pickerOpen}
        period={convertSearchPeriod(query.period, thisMonth)}
        thisMonth={thisMonth}
        onApply={(target) => setPicked({ ...target })}
        onClose={() => setPickerOpen(false)}
      />
      <ExpenseDetailSheet
        expenseId={sheet.expenseId}
        onClose={sheet.close}
        onEdit={(id) =>
          sheet.handleAfterClose(() => router.push(editExpensePath(id)))
        }
      />
    </main>
  );
};

export default SearchView;
