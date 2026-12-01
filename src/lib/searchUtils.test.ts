import { describe, expect, it } from "vitest";

import {
  convertContentSnippet,
  convertSearchPeriod,
  groupByMonth,
  resolveSearchQuery,
  splitMatches,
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

describe("splitMatches (와이어프레임 SC-05 ⑥ 일치 부분 강조)", () => {
  it("대소문자를 무시하고 모든 일치 부분을 나눈다", () => {
    expect(splitMatches("쿠팡 Coupang COUPANG", "coupang")).toEqual([
      { text: "쿠팡 ", isMatch: false },
      { text: "Coupang", isMatch: true },
      { text: " ", isMatch: false },
      { text: "COUPANG", isMatch: true },
    ]);
  });

  it("특수문자는 글자 그대로 찾는다", () => {
    expect(splitMatches("할인 100% a.b", "100%")).toEqual([
      { text: "할인 ", isMatch: false },
      { text: "100%", isMatch: true },
      { text: " a.b", isMatch: false },
    ]);
    expect(splitMatches("abc", ".")).toEqual([{ text: "abc", isMatch: false }]);
  });

  it("일치가 없으면 한 덩어리", () => {
    expect(splitMatches("점심", "쿠팡")).toEqual([
      { text: "점심", isMatch: false },
    ]);
  });
});

describe("convertContentSnippet (와이어프레임 SC-05 ⑦ 내용 일치 줄)", () => {
  it("첫 일치가 있는 줄 하나를 앞 공백 없이", () => {
    expect(convertContentSnippet("쿠팡프레시 주문", "쿠팡")).toBe(
      "쿠팡프레시 주문",
    );
    expect(
      convertContentSnippet("장보기 목록\n  오늘 쿠팡 주문\n쿠팡", "쿠팡"),
    ).toBe("오늘 쿠팡 주문");
  });

  it("일치 앞은 10자까지 남기고, 잘랐으면 앞에 …", () => {
    expect(
      convertContentSnippet("가나다라마바사아자차카타파하 쿠팡 주문", "쿠팡"),
    ).toBe("…바사아자차카타파하 쿠팡 주문");
    expect(convertContentSnippet("가나다라마바사아자차 쿠팡", "쿠팡")).toBe(
      "…나다라마바사아자차 쿠팡",
    );
    expect(convertContentSnippet("가나다라마바사아자 쿠팡", "쿠팡")).toBe(
      "가나다라마바사아자 쿠팡",
    );
  });

  it("내용이 없거나 일치하지 않으면 null", () => {
    expect(convertContentSnippet(null, "쿠팡")).toBeNull();
    expect(convertContentSnippet("점심", "쿠팡")).toBeNull();
  });
});

describe("groupByMonth (와이어프레임 SC-05 ⑤ 월 구분 줄)", () => {
  it("날짜 내림차순 목록을 순서대로 달마다 묶는다", () => {
    const items = [
      { id: "a", date: "2026-10-12" },
      { id: "b", date: "2026-10-03" },
      { id: "c", date: "2026-09-21" },
    ];
    expect(groupByMonth(items)).toEqual([
      { month: "2026-10", items: [items[0], items[1]] },
      { month: "2026-09", items: [items[2]] },
    ]);
  });
});
