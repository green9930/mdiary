import { QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import CategoryExpenseList from "@/components/categories/CategoryExpenseList";
import type { CategoriesQuery } from "@/lib/categoriesUtils";
import { createQueryClient } from "@/states/tanstackQuery/queryClient";
import type { CategoryStats } from "@/types/expenseTypes";

const stats: CategoryStats = {
  total: 1_234_500,
  count: 42,
  categories: [
    { category: "LIVING", total: 888_800, count: 19 },
    { category: "FOOD", total: 345_700, count: 23 },
  ],
};

const item = (id: string, date = "2026-10-18") => ({
  id,
  date,
  title: `기록 ${id}`,
  category: "FOOD",
  amount: 8000,
});

// 관찰 중인 목록 끝 표시를 화면에 들어온 것처럼 알린다
let intersect: (() => void) | null = null;
class MockIntersectionObserver {
  constructor(callback: IntersectionObserverCallback) {
    intersect = () =>
      callback(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        this as unknown as IntersectionObserver,
      );
  }
  observe() {}
  disconnect() {
    intersect = null;
  }
}

interface ServerOptions {
  pages?: Record<string, { items: unknown[]; nextCursor: string | null }>;
  failCursor?: string;
  failFirst?: boolean;
}

const mockServer = ({ pages = {}, failCursor, failFirst }: ServerOptions) =>
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = new URL(String(input), "http://localhost");
    const cursor = url.searchParams.get("cursor") ?? "first";
    if ((failFirst && cursor === "first") || cursor === failCursor)
      return Response.json({ code: "INTERNAL" }, { status: 500 });
    return Response.json(pages[cursor] ?? { items: [], nextCursor: null });
  });

const query: CategoriesQuery = {
  from: "2026-10",
  to: "2026-10",
  category: null,
  sort: "latest",
};

const setup = (overrides: Partial<CategoriesQuery> = {}) => {
  const onSortChange = vi.fn();
  const onSelect = vi.fn();
  const client = createQueryClient({ onUnauthorized: () => {} });
  client.setDefaultOptions({
    queries: { ...client.getDefaultOptions().queries, retry: false },
  });
  render(
    <QueryClientProvider client={client}>
      <CategoryExpenseList
        query={{ ...query, ...overrides }}
        stats={stats}
        onSortChange={onSortChange}
        onSelect={onSelect}
      />
    </QueryClientProvider>,
  );
  return { onSortChange, onSelect };
};

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("CategoryExpenseList (화면 명세 SC-04 내역 목록, 와이어프레임 ⑥~⑩)", () => {
  it("요약은 고른 칩·건수·합계, 항목은 날짜와 함께", async () => {
    mockServer({ pages: { first: { items: [item("a")], nextCursor: null } } });
    setup();

    expect(screen.getByText("전체 42건").parentElement).toHaveTextContent(
      "전체 42건1,234,500원",
    );
    expect(
      await screen.findByRole("button", { name: /기록 a/ }),
    ).toHaveTextContent("기록 a10.188,000원");
  });

  it("카테고리를 고르면 그 카테고리의 합계로 요약한다", () => {
    mockServer({});
    setup({ category: "FOOD" });
    expect(screen.getByText("식비 23건").parentElement).toHaveTextContent(
      "식비 23건345,700원",
    );
  });

  it("고른 카테고리에 기록이 없으면 그 카테고리의 빈 상태", async () => {
    mockServer({});
    setup({ category: "EDUCATION" });
    expect(screen.getByText("교육 0건").parentElement).toHaveTextContent(
      "교육 0건0원",
    );
    expect(
      await screen.findByText("해당 기간 내 교육 기록이 없습니다."),
    ).toBeInTheDocument();
  });

  it("기간이 여러 해에 걸치면 날짜에 해를 붙인다", async () => {
    mockServer({
      pages: { first: { items: [item("a", "2025-12-01")], nextCursor: null } },
    });
    setup({ from: "2025-11", to: "2026-10" });
    expect(
      await screen.findByRole("button", { name: /기록 a/ }),
    ).toHaveTextContent("2025.12.1");
  });

  it("목록 끝에 닿으면 다음 장을 이어 붙인다", async () => {
    const fetch = mockServer({
      pages: {
        first: { items: [item("a")], nextCursor: "c1" },
        c1: { items: [item("b")], nextCursor: null },
      },
    });
    setup();
    await screen.findByRole("button", { name: /기록 a/ });

    act(() => intersect?.());

    expect(await screen.findByRole("button", { name: /기록 b/ })).toBeVisible();
    expect(String(fetch.mock.calls[1]?.[0])).toContain("cursor=c1");
  });

  it("다음 장이 실패하면 목록 끝에 [다시 시도]. 누르면 다시 불러온다", async () => {
    const fetch = mockServer({
      pages: { first: { items: [item("a")], nextCursor: "c1" } },
      failCursor: "c1",
    });
    setup();
    await screen.findByRole("button", { name: /기록 a/ });
    act(() => intersect?.());

    expect(await screen.findByText("더 불러오지 못했습니다.")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(3));
  });

  it("첫 장이 실패하면 목록 자리에 [다시 시도]", async () => {
    mockServer({ failFirst: true });
    setup();
    expect(await screen.findByText("불러오지 못했습니다.")).toBeVisible();
  });

  it("정렬을 고르면 알리고, 항목을 누르면 그 기록을 연다", async () => {
    mockServer({ pages: { first: { items: [item("a")], nextCursor: null } } });
    const { onSortChange, onSelect } = setup();

    await userEvent.click(screen.getByRole("button", { name: "정렬: 최신순" }));
    await userEvent.click(screen.getByRole("option", { name: "큰 금액순" }));
    expect(onSortChange).toHaveBeenCalledWith("amount");

    await userEvent.click(
      await screen.findByRole("button", { name: /기록 a/ }),
    );
    expect(onSelect).toHaveBeenCalledWith("a");
  });
});
