// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSearchQuery } from "@/hooks/useSearchQuery";

const navigation = { search: "" };
const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams(navigation.search),
}));

const setup = (search: string) => {
  navigation.search = search;
  return renderHook(() => useSearchQuery("2026-10"));
};

beforeEach(() => {
  replace.mockReset();
});

describe("useSearchQuery (화면 명세 SC-05 쿼리, 공통 규약 상태를 URL에 둔다)", () => {
  it("쿼리가 없으면 검색어 없음 · 최근 1년을 쓰고 주소는 그대로 둔다", () => {
    const { result } = setup("");
    expect(result.current.query).toEqual({
      q: null,
      period: { from: "2025-11", to: "2026-10" },
    });
    expect(replace).not.toHaveBeenCalled();
  });

  it("잘못된 쿼리는 기본값으로 그리고 주소를 바꾼다. 열린 상세 시트는 남긴다", () => {
    const { result } = setup(
      "q=%20%EC%BF%A0%ED%8C%A1%20&period=year&expense=e1",
    );
    expect(result.current.query).toEqual({
      q: "쿠팡",
      period: { from: "2025-11", to: "2026-10" },
    });
    expect(replace).toHaveBeenCalledWith(
      "/search?q=%EC%BF%A0%ED%8C%A1&from=2025-11&to=2026-10&expense=e1",
      { scroll: false },
    );
  });

  it("올바른 쿼리면 주소를 바꾸지 않는다", () => {
    setup("q=%EC%BF%A0%ED%8C%A1&period=all");
    setup("q=%EC%BF%A0%ED%8C%A1&from=2020-01&to=2030-12");
    expect(replace).not.toHaveBeenCalled();
  });

  it("검색어를 바꾸면 기간은 유지한다. 없애면 q를 뺀다 (기록을 쌓지 않음)", () => {
    const { result } = setup("q=%EC%BF%A0%ED%8C%A1&period=all");
    act(() => result.current.setKeyword("노트북"));
    expect(replace).toHaveBeenLastCalledWith(
      "/search?q=%EB%85%B8%ED%8A%B8%EB%B6%81&period=all",
      { scroll: false },
    );
    act(() => result.current.setKeyword(null));
    expect(replace).toHaveBeenLastCalledWith("/search?period=all", {
      scroll: false,
    });
  });

  it("기간을 바꾸면 검색어는 유지한다", () => {
    const { result } = setup("q=%EC%BF%A0%ED%8C%A1&period=all");
    act(() => result.current.setPeriod({ from: "2026-11", to: "2027-03" }));
    expect(replace).toHaveBeenLastCalledWith(
      "/search?q=%EC%BF%A0%ED%8C%A1&from=2026-11&to=2027-03",
      { scroll: false },
    );
  });
});
