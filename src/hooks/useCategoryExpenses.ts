import { useInfiniteQuery } from "@tanstack/react-query";

import { getCategoryExpenses } from "@/api/expenseAPIs";
import type { CategoriesQuery } from "@/lib/categoriesUtils";
import { QUERY_KEYS } from "@/states/tanstackQuery/queryConstants";

/**
 * 카테고리별 목록, 50건씩 무한 스크롤 (화면 명세 SC-04 내역 목록).
 * 조건을 바꾸면 이전 목록을 보여준 채 갱신한다 (앱 기본값)
 */
export const useCategoryExpenses = ({
  from,
  to,
  category,
  sort,
}: CategoriesQuery) =>
  useInfiniteQuery({
    queryKey: [QUERY_KEYS.categoryExpenses, from, to, category, sort],
    queryFn: ({ pageParam }) =>
      getCategoryExpenses({ from, to, category, sort }, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
  });
