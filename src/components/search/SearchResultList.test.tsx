import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import SearchResultList from "@/components/search/SearchResultList";
import type { SearchResultItem } from "@/types/expenseTypes";

// 목록 끝이 바로 보이는 것처럼 알린다
class MockIntersectionObserver {
  constructor(callback: IntersectionObserverCallback) {
    queueMicrotask(() =>
      callback(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        this as unknown as IntersectionObserver,
      ),
    );
  }
  observe() {}
  disconnect() {}
}

const item = (
  id: string,
  date: string,
  title: string,
  content: string | null = null,
  extra: Partial<SearchResultItem> = {},
): SearchResultItem => ({
  id,
  date,
  title,
  content,
  category: "LIVING",
  amount: 32400,
  ...extra,
});

const items = [
  item("a", "2026-10-12", "쿠팡 생필품"),
  item("b", "2026-10-03", "장보기", "목록\n오늘 쿠팡프레시 주문"),
  item("c", "2026-09-21", "Coupang 쿠팡", "쿠팡 정기배송"),
  item("d", "2026-09-01", "쿠팡 할부", null, {
    series: { type: "INSTALLMENT", seq: 3, totalCount: 12 },
  }),
];

interface SetupOptions {
  hasNextPage?: boolean;
  loadingMore?: boolean;
  loadMoreFailed?: boolean;
}

const setup = (options: SetupOptions = {}) => {
  const onLoadMore = vi.fn();
  const onSelect = vi.fn();
  render(
    <SearchResultList
      items={items}
      keyword="쿠팡"
      hasNextPage={options.hasNextPage ?? false}
      loadingMore={options.loadingMore ?? false}
      loadMoreFailed={options.loadMoreFailed ?? false}
      onLoadMore={onLoadMore}
      onSelect={onSelect}
    />,
  );
  return { onLoadMore, onSelect };
};

const row = (title: RegExp) => screen.getByRole("button", { name: title });
const marks = (element: HTMLElement) =>
  Array.from(element.querySelectorAll("mark"), (mark) => mark.textContent);

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
});

afterEach(() => vi.unstubAllGlobals());

describe("SearchResultList (화면 명세 SC-05 결과 목록, 와이어프레임 ②⑤⑥⑦)", () => {
  it("달마다 구분 줄을 두고 그 아래에 항목을 날짜 내림차순 그대로", () => {
    setup();
    const october = screen.getByRole("heading", { name: "2026년 10월" });
    const september = screen.getByRole("heading", { name: "2026년 9월" });
    expect(october.compareDocumentPosition(september)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(
      within(screen.getByRole("region", { name: "2026년 10월" }))
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual([
      "쿠팡 생필품10.1232,400원",
      "장보기10.3 · 오늘 쿠팡프레시 주문32,400원",
    ]);
  });

  it("제목에서 일치한 부분을 강조한다", () => {
    setup();
    expect(marks(row(/^쿠팡 생필품/))).toEqual(["쿠팡"]);
  });

  it("내용에서 일치했으면 날짜 옆에 일치 줄을 보여주고 강조한다", () => {
    setup();
    const target = row(/^장보기/);
    expect(target).toHaveTextContent("10.3 · 오늘 쿠팡프레시 주문");
    expect(marks(target)).toEqual(["쿠팡"]);
  });

  it("제목과 내용이 모두 일치하면 제목만 강조하고 내용 줄은 두지 않는다", () => {
    setup();
    const target = row(/^Coupang 쿠팡/);
    expect(marks(target)).toEqual(["쿠팡"]);
    expect(target).not.toHaveTextContent("정기배송");
  });

  it("반복 기록은 배지를 붙인다", () => {
    setup();
    expect(row(/^쿠팡 할부/)).toHaveTextContent("할부 3/12");
  });

  it("항목을 누르면 그 기록을 고른다", async () => {
    const { onSelect } = setup();
    await userEvent.click(row(/^장보기/));
    expect(onSelect).toHaveBeenCalledWith("b");
  });

  it("다음 장이 있으면 목록 끝에서 불러온다", async () => {
    const { onLoadMore } = setup({ hasNextPage: true });
    await vi.waitFor(() => expect(onLoadMore).toHaveBeenCalled());
  });

  it("다음 장이 실패하면 저절로 다시 부르지 않고 [다시 시도]", async () => {
    const { onLoadMore } = setup({ hasNextPage: true, loadMoreFailed: true });
    expect(screen.getByText("더 불러오지 못했습니다.")).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onLoadMore).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });
});
