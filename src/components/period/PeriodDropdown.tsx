import Dropdown from "@/components/overlays/Dropdown";
import {
  convertQuickPeriod,
  formatPeriodLabel,
  matchQuickPeriod,
} from "@/lib/periodUtils";
import { CATEGORY_PERIOD_RULES } from "@/shared/expenseConstants";
import { ARIA_LABELS, PERIOD_TEXTS } from "@/shared/sharedConstants";
import type { Period, SearchPeriodType } from "@/types/expenseTypes";

interface PeriodDropdownProps {
  /** 지금 기간. "all"(전체 기간)은 onSelectAll이 있을 때만 */
  period: SearchPeriodType;
  thisMonth: string;
  /** 빠른 선택을 고르면 바로 그 기간으로 */
  onSelect: (period: Period) => void;
  /** 있으면 빠른 선택 맨 앞에 전체 기간을 둔다 (검색, 화면 명세 SC-05) */
  onSelectAll?: () => void;
}

// 메뉴 항목 값: 전체 기간 · 직접 정한 기간 (빠른 선택의 개월 수와 겹치지 않는다)
const ALL = "all";
const CUSTOM = "custom";

const QUICK_OPTIONS = CATEGORY_PERIOD_RULES.quickMonths.map((months) => ({
  value: String(months),
  label: PERIOD_TEXTS.quick[months],
}));

// 기간 드롭다운 (화면 명세 SC-04·SC-05, 와이어프레임 SC-04 ① ⑨ ⑮, SC-05 ③ ⑧).
// 빠른 선택 4개(검색은 전체 기간까지 5개). 직접 정한 기간이 적용 중이면 메뉴 맨 위에 그 기간을 선택으로 보여준다
const PeriodDropdown = ({
  period,
  thisMonth,
  onSelect,
  onSelectAll,
}: PeriodDropdownProps) => {
  const quick = period === ALL ? null : matchQuickPeriod(period, thisMonth);
  const isCustom = period !== ALL && quick === null;
  const options = [
    ...(isCustom
      ? [{ value: CUSTOM, label: formatPeriodLabel(period, thisMonth) }]
      : []),
    ...(onSelectAll ? [{ value: ALL, label: PERIOD_TEXTS.all }] : []),
    ...QUICK_OPTIONS,
  ];
  const value = period === ALL ? ALL : isCustom ? CUSTOM : String(quick);

  return (
    <Dropdown
      aria-label={ARIA_LABELS.period}
      options={options}
      value={value}
      onValueChange={(next) => {
        if (next === value || next === CUSTOM) return;
        if (next === ALL) onSelectAll?.();
        else onSelect(convertQuickPeriod(Number(next), thisMonth));
      }}
    />
  );
};

export default PeriodDropdown;
