import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { convertToKSTStr, dateOrToday } from "@/lib/date";
import { newExpensePath } from "@/lib/navigation";
import { PATHS, TABS_LIST } from "@/shared/sharedConstants";
import type { TabType } from "@/types/tabTypes";

/** 경로가 속한 탭. 하위 경로도 그 탭으로 본다 */
const findTab = (pathname: string): TabType | undefined =>
  TABS_LIST.find((tab) =>
    tab.path === "/"
      ? pathname === "/"
      : pathname === tab.path || pathname.startsWith(`${tab.path}/`),
  );

// 탭마다 마지막으로 본 주소. 다른 탭에 갔다 돌아오면 이 주소로 간다.
// 조회 조건이 URL에 있으므로 주소만 기억하면 기간·필터가 유지된다.
// 검색 탭은 기억하지 않고 늘 기본 상태로 간다
const lastUrls = new Map<string, string>();
const RESET_TAB_PATHS: string[] = [PATHS.search];

/** 테스트용 */
export const clearTabUrls = () => {
  lastUrls.clear();
};

/** 하단 탭 바의 이동 (화면 명세 SC-01): 현재 탭과 각 버튼이 갈 주소 */
export const useTabNavigation = () => {
  const pathname = usePathname();
  const params = useSearchParams();
  const search = params.toString();
  const url = search ? `${pathname}?${search}` : pathname;
  const current = findTab(pathname);

  useEffect(() => {
    if (current && !RESET_TAB_PATHS.includes(current.path))
      lastUrls.set(current.path, url);
  }, [current, url]);

  // 현재 탭을 다시 누르면 기본 상태, 다른 탭은 마지막으로 본 상태
  const tabHref = (tab: TabType) =>
    tab === current ? tab.path : (lastUrls.get(tab.path) ?? tab.path);

  // ＋ 버튼: 달력에서 날짜를 골라둔 상태면 그 날짜, 그 밖에는 오늘 (와이어프레임 SC-01)
  const pickedDate =
    pathname === PATHS.calendar ? (params.get("date") ?? undefined) : undefined;
  const newExpenseHref = newExpensePath(
    dateOrToday(pickedDate, convertToKSTStr()),
  );

  return { current, tabHref, newExpenseHref };
};
