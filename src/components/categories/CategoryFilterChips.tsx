"use client";

import { useEffect, useRef } from "react";

import Chip from "@/components/elements/Chip";
import { CATEGORY_LIST } from "@/shared/expenseConstants";
import { ARIA_LABELS, STATS_TEXTS } from "@/shared/sharedConstants";
import type { CategoryType } from "@/types/expenseTypes";

interface CategoryFilterChipsProps {
  /** null = 전체 */
  selected: CategoryType | null;
  onSelect: (category: CategoryType | null) => void;
}

const OPTIONS = [
  { value: null, label: STATS_TEXTS.all },
  ...CATEGORY_LIST,
] as const;

// 칩 줄을 가로로만 밀어 고른 칩이 보이게 한다. 페이지는 세로로 움직이지 않는다
const scrollChipIntoView = (row: HTMLElement) => {
  const chip = row.querySelector<HTMLElement>('[aria-pressed="true"]');
  if (!chip) return;
  const start = chip.offsetLeft;
  const end = start + chip.offsetWidth;
  const padding = parseFloat(getComputedStyle(row).paddingLeft) || 0;
  if (start - padding < row.scrollLeft)
    row.scrollTo?.({ left: start - padding, behavior: "smooth" });
  else if (end + padding > row.scrollLeft + row.clientWidth)
    row.scrollTo?.({
      left: end + padding - row.clientWidth,
      behavior: "smooth",
    });
};

// 카테고리 필터 칩 (화면 명세 SC-04, 와이어프레임 ⑤⑥): 전체 + 10개, 한 줄 가로 스크롤.
// 지출이 없는 카테고리도 고를 수 있다. 그래프 줄로 바꾸면 그 칩이 보이도록 민다
const CategoryFilterChips = ({
  selected,
  onSelect,
}: CategoryFilterChipsProps) => {
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (rowRef.current) scrollChipIntoView(rowRef.current);
  }, [selected]);

  return (
    <div
      ref={rowRef}
      role="group"
      aria-label={ARIA_LABELS.categoryFilter}
      // 화면 가장자리까지 밀리게 좌우 여백을 줄 안으로 옮긴다
      className="relative -mx-4 scrollbar-none flex gap-2 overflow-x-auto px-4 py-1.5"
    >
      {OPTIONS.map(({ value, label }) => (
        <Chip
          key={value ?? "all"}
          selected={value === selected}
          onClick={() => onSelect(value)}
        >
          {label}
        </Chip>
      ))}
    </div>
  );
};

export default CategoryFilterChips;
