import { describe, expect, it } from "vitest";

import {
  convertSearchPeriod,
  resolveSearchQuery,
  toSearchKeyword,
} from "@/lib/searchUtils";

const empty = { q: null, from: null, to: null, period: null };

describe("toSearchKeyword (화면 명세 SC-05 검색어 1~50자)", () => {
  it("앞뒤 공백을 지운다. 가운데 띄어쓰기는 그대로", () => {
    expect(toSearchKeyword("  쿠팡 프레시 ")).toBe("쿠팡 프레시");
  });

  it("비었거나 공백뿐이면 null", () => {
    expect(toSearchKeyword("")).toBeNull();
    expect(toSearchKeyword("   ")).toBeNull();
  });

  it("보이는 글자 50자까지. 넘으면 null", () => {
    expect(toSearchKeyword("가".repeat(50))).toBe("가".repeat(50));
    expect(toSearchKeyword("👍🏻".repeat(50))).toBe("👍🏻".repeat(50));
    expect(toSearchKeyword("가".repeat(51))).toBeNull();
  });
});

describe("resolveSearchQuery (화면 명세 SC-05 쿼리)", () => {
  it("쿼리가 없으면 검색어 없음 · 최근 1년", () => {
    expect(resolveSearchQuery(empty, "2026-10")).toEqual({
      q: null,
      period: { from: "2025-11", to: "2026-10" },
    });
  });

  it("검색어는 앞뒤 공백을 지우고, 맞지 않으면 없음", () => {
    expect(resolveSearchQuery({ ...empty, q: " 쿠팡 " }, "2026-10").q).toBe(
      "쿠팡",
    );
    expect(
      resolveSearchQuery({ ...empty, q: "가".repeat(51) }, "2026-10").q,
    ).toBeNull();
  });

  it("period=all이면 전체 기간", () => {
    expect(
      resolveSearchQuery({ ...empty, period: "all" }, "2026-10").period,
    ).toBe("all");
  });

  it("직접 정한 기간은 60개월 한도가 없다", () => {
    expect(
      resolveSearchQuery(
        { ...empty, from: "2020-01", to: "2030-12" },
        "2026-10",
      ).period,
    ).toEqual({ from: "2020-01", to: "2030-12" });
  });

  it("잘못된 기간은 최근 1년", () => {
    for (const input of [
      { from: "2026-11", to: "2026-10" },
      { from: "2026-10", to: null },
      { from: "abc", to: "2026-10" },
    ])
      expect(
        resolveSearchQuery({ ...empty, ...input }, "2026-10").period,
      ).toEqual({ from: "2025-11", to: "2026-10" });
    expect(
      resolveSearchQuery({ ...empty, period: "year" }, "2026-10").period,
    ).toEqual({ from: "2025-11", to: "2026-10" });
  });
});

describe("convertSearchPeriod (화면 명세 공통 정책값 · 검색 기간)", () => {
  it("전체 기간은 2020년 1월 ~ 이번 달", () => {
    expect(convertSearchPeriod("all", "2026-10")).toEqual({
      from: "2020-01",
      to: "2026-10",
    });
  });

  it("그 밖에는 그대로", () => {
    const period = { from: "2026-11", to: "2027-03" };
    expect(convertSearchPeriod(period, "2026-10")).toBe(period);
  });
});
