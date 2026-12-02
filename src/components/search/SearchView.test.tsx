import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import SearchView from "@/components/search/SearchView";
import { resetHistoryLayers } from "@/hooks/useHistoryLayer";
import { createQueryClient } from "@/states/tanstackQuery/queryClient";

const navigation = { search: "" };
const replace = vi.fn();
const push = vi.fn();
const back = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push, back }),
  usePathname: () => "/search",
  useSearchParams: () => new URLSearchParams(navigation.search),
}));

const today = "2026-10-21";
const COUPANG = "%EC%BF%A0%ED%8C%A1";

const result = (id: string, date: string, title: string) => ({
  id,
  date,
  title,
  content: null,
  category: "LIVING",
  amount: 1000,
});

const found = {
  items: [result("a", "2026-10-12", "쿠팡 생필품")],
  nextCursor: "c1",
  summary: { count: 23, total: 345_000 },
};
const foundNext = {
  items: [result("b", "2026-09-21", "쿠팡 정기배송")],
  nextCursor: null,
};
const none = { items: [], nextCursor: null, summary: { count: 0, total: 0 } };

interface ServerOptions {
  fails?: boolean;
  /** 이 검색어는 응답하지 않는다 (검색 중 상태) */
  pending?: string;
}

const mockServer = ({ fails = false, pending }: ServerOptions = {}) =>
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = new URL(String(input), "http://localhost");
    if (url.pathname !== "/api/search")
      return Response.json({ code: "NOT_FOUND" }, { status: 404 });
    if (fails) return Response.json({ code: "INTERNAL" }, { status: 500 });
    const q = url.searchParams.get("q");
    if (q === pending) return new Promise<Response>(() => {});
    if (q !== "쿠팡") return Response.json(none);
    return Response.json(url.searchParams.get("cursor") ? foundNext : found);
  });

const client = () => {
  const queryClient = createQueryClient({ onUnauthorized: () => {} });
  queryClient.setDefaultOptions({
    queries: { ...queryClient.getDefaultOptions().queries, retry: false },
  });
  return queryClient;
};

const renderView = (search = "") => {
  navigation.search = search;
  const queryClient = client();
  const view = render(
    <QueryClientProvider client={queryClient}>
      <SearchView today={today} />
    </QueryClientProvider>,
  );
  // 주소가 바뀐 것처럼 다시 그린다
  const navigate = (next: string) => {
    navigation.search = next;
    view.rerender(
      <QueryClientProvider client={queryClient}>
        <SearchView today={today} />
      </QueryClientProvider>,
    );
  };
  return { navigate };
};

const input = () => screen.getByRole("textbox", { name: "검색어" });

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

beforeEach(async () => {
  vi.clearAllMocks();
  await new Promise((resolve) => setTimeout(resolve, 20));
  resetHistoryLayers();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("SearchView (화면 명세 SC-05)", () => {
  it("상단 고정 헤더에 제목과 검색창을 둔다", () => {
    mockServer();
    renderView();

    const header = screen.getByRole("banner");
    expect(header).toHaveClass("sticky");
    expect(
      within(header).getByRole("heading", { level: 1, name: "지출 내역 검색" }),
    ).toBeVisible();
    expect(within(header).getByRole("textbox", { name: "검색어" })).toBe(
      input(),
    );
  });

  it("검색어 없이 들어오면 입력에 포커스하고 안내 문구를 보여준다. 기간은 최근 1년", () => {
    const fetch = mockServer();
    renderView();

    expect(input()).toHaveFocus();
    expect(
      screen.getByText("제목이나 내용으로 검색할 수 있습니다."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "기간: 최근 1년" }),
    ).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("입력을 멈추고 0.3초 뒤 앞뒤 공백을 지운 검색어로 검색한다. 기간은 유지한다", async () => {
    mockServer();
    renderView("from=2026-01&to=2026-10");

    await userEvent.type(input(), " 쿠팡 ");
    expect(replace).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith(
        `/search?q=${COUPANG}&from=2026-01&to=2026-10`,
        { scroll: false },
      ),
    );
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it("키보드 검색(Enter)은 기다리지 않고 바로 검색한다", async () => {
    mockServer();
    renderView();

    await userEvent.type(input(), "쿠팡{Enter}");
    expect(replace).toHaveBeenCalledWith(
      `/search?q=${COUPANG}&from=2025-11&to=2026-10`,
      { scroll: false },
    );
  });

  it("검색어가 있으면 포커스하지 않고, 건수 · 합계 요약을 보여준다", async () => {
    mockServer();
    renderView(`q=${COUPANG}`);

    expect(input()).toHaveValue("쿠팡");
    expect(input()).not.toHaveFocus();
    expect(await screen.findByText("23건")).toBeInTheDocument();
    expect(screen.getByText("345,000원")).toBeInTheDocument();
  });

  it("결과가 없으면 기간을 정했을 때와 전체 기간일 때 문구가 다르다", async () => {
    mockServer();
    const { navigate } = renderView("q=%EB%85%B8%ED%8A%B8%EB%B6%81");
    expect(
      await screen.findByText("해당 기간 내 '노트북' 검색 결과가 없습니다."),
    ).toBeInTheDocument();

    navigate("q=%EB%85%B8%ED%8A%B8%EB%B6%81&period=all");
    expect(
      await screen.findByText("'노트북' 검색 결과가 없습니다."),
    ).toBeInTheDocument();
  });

  it("[지우기]는 입력이 있을 때만 보이고, 누르면 검색 전 상태 + 포커스", async () => {
    mockServer();
    renderView(`q=${COUPANG}&period=all`);

    await userEvent.click(
      screen.getByRole("button", { name: "검색어 지우기" }),
    );
    expect(input()).toHaveValue("");
    expect(input()).toHaveFocus();
    expect(replace).toHaveBeenCalledWith("/search?period=all", {
      scroll: false,
    });
    expect(
      screen.queryByRole("button", { name: "검색어 지우기" }),
    ).not.toBeInTheDocument();
  });

  it("주소에서 검색어가 사라지면(탭을 다시 누름) 입력을 비우고 포커스", async () => {
    mockServer();
    const { navigate } = renderView(`q=${COUPANG}`);
    await screen.findByText("23건");

    navigate("");
    expect(input()).toHaveValue("");
    expect(input()).toHaveFocus();
    expect(
      screen.getByText("제목이나 내용으로 검색할 수 있습니다."),
    ).toBeInTheDocument();
  });

  it("검색 중에는 이전 결과를 흐리게 두고 입력칸 오른쪽에 로딩을 보여준다", async () => {
    mockServer({ pending: "쿠팡프" });
    const { navigate } = renderView(`q=${COUPANG}`);
    await screen.findByText("23건");

    navigate("q=%EC%BF%A0%ED%8C%A1%ED%94%84");
    expect(
      await screen.findByRole("status", { name: "검색 중" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("search-results")).toHaveClass("opacity-50");
    expect(screen.getByText("23건")).toBeInTheDocument();
  });

  it("조회에 실패하면 결과 영역을 [다시 시도]로 바꾼다", async () => {
    mockServer({ fails: true });
    renderView(`q=${COUPANG}`);

    expect(await screen.findByText("불러오지 못했습니다.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "다시 시도" }),
    ).toBeInTheDocument();
  });

  it("기간 드롭다운의 전체 기간을 고르면 period=all로 검색어는 유지한다", async () => {
    mockServer();
    renderView(`q=${COUPANG}`);

    await userEvent.click(
      screen.getByRole("button", { name: "기간: 최근 1년" }),
    );
    await userEvent.click(screen.getByRole("option", { name: "전체 기간" }));
    expect(replace).toHaveBeenCalledWith(`/search?q=${COUPANG}&period=all`, {
      scroll: false,
    });
  });

  it("기간 선택 시트는 60개월 한도가 없고, 전체 기간이면 2020년 1월 ~ 이번 달에서 시작한다", async () => {
    mockServer();
    renderView(`q=${COUPANG}&period=all`);

    await userEvent.click(screen.getByRole("button", { name: "기간 선택" }));
    expect(
      screen.getByRole("radio", { name: "시작 2020년 1월", hidden: true }),
    ).toBeChecked();
    expect(
      screen.getByRole("radio", { name: "끝 2026년 10월", hidden: true }),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "적용", hidden: true }),
    );
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith(
        `/search?q=${COUPANG}&from=2020-01&to=2026-10`,
        { scroll: false },
      ),
    );
  });

  it("요약 아래에 결과 목록을 달마다 보여주고, 목록 끝에서 다음 장을 이어 받는다", async () => {
    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
    const fetch = mockServer();
    renderView(`q=${COUPANG}`);

    expect(
      await screen.findByRole("heading", { name: "2026년 10월" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "2026년 9월" }),
    ).toBeInTheDocument();
    expect(
      fetch.mock.calls.some(([request]) =>
        String(request).includes("cursor=c1"),
      ),
    ).toBe(true);
  });

  it("항목을 누르면 상세 시트를 연다 (기록을 쌓음)", async () => {
    mockServer();
    renderView(`q=${COUPANG}&period=all`);

    await userEvent.click(
      await screen.findByRole("button", { name: /^쿠팡 생필품/ }),
    );
    expect(push).toHaveBeenCalledWith(
      `/search?q=${COUPANG}&period=all&expense=a`,
      { scroll: false },
    );
  });
});
