import { formatAmount } from "@/lib/amount";
import { formatMonth, monthGridDates, monthOf } from "@/lib/date";
import { CALENDAR_TEXTS, WEEKDAY_LABELS } from "@/shared/sharedConstants";

/** 칠할 날짜(일)와 금액 막대 길이(%). 예시 값이다 */
const PREVIEW_FILLED_DAYS: Record<number, number> = {
  2: 45,
  3: 80,
  5: 30,
  8: 60,
  9: 100,
  11: 35,
  13: 70,
  16: 50,
  17: 90,
  19: 40,
  22: 65,
  24: 30,
  26: 80,
};

/** 미리보기의 월 합계. 예시 값이다 */
const PREVIEW_TOTAL = 1_234_000;

// 칸이 칠해지기 시작하는 시각과 칸 사이 간격 (토큰 4장 로그인 미리보기)
const START_MS = 400;
const STEP_MS = 120;
// 막대는 칸보다 조금 늦게 채운다
const FILL_OFFSET_MS = 100;

const WEEK = WEEKDAY_LABELS.length;

interface LoginCalendarPreviewProps {
  /** 그릴 달 (YYYY-MM). 서울 기준 이번 달 */
  month: string;
}

// 로그인 화면의 꾸밈용 달력 (화면 명세 SC-02). 예시 날짜가 차례로 칠해진다.
// 스크린 리더는 읽지 않고, 누를 수 없다. 낮은 화면에서는 숨겨 로그인 버튼을 첫 화면에 둔다
const LoginCalendarPreview = ({ month }: LoginCalendarPreviewProps) => {
  const filledDays = Object.keys(PREVIEW_FILLED_DAYS).map(Number);
  // 6줄 고정 달력에서 그 달 날짜가 없는 마지막 줄은 그리지 않는다
  const allDates = monthGridDates(month);
  const lastIndex = allDates.findLastIndex((date) => monthOf(date) === month);
  const dates = allDates.slice(0, Math.ceil((lastIndex + 1) / WEEK) * WEEK);

  return (
    <div
      aria-hidden
      data-testid="login-calendar-preview"
      className="pointer-events-none mt-8 w-full rounded-lg border border-line p-3 text-left select-none short:hidden"
    >
      <div className="flex items-center justify-between px-1 pb-2">
        <span className="text-body-strong text-text01">
          {formatMonth(month)}
        </span>
        <span className="text-caption text-text02">
          {CALENDAR_TEXTS.totalLabel}{" "}
          <span className="font-num text-text01">
            {formatAmount(PREVIEW_TOTAL)}
          </span>
        </span>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {dates.map((date) => {
          if (monthOf(date) !== month) return <span key={date} />;
          const day = Number(date.slice(8));
          const width = PREVIEW_FILLED_DAYS[day];
          if (width === undefined)
            return (
              <span
                key={date}
                className="h-8.5 px-1 pt-1 font-num text-num-cal text-text03"
              >
                {day}
              </span>
            );
          const delay = START_MS + filledDays.indexOf(day) * STEP_MS;
          return (
            <span
              key={date}
              data-filled
              style={{ animationDelay: `${delay}ms` }}
              className="relative h-8.5 animate-preview-tint rounded-sm bg-tint px-1 pt-1 font-num text-num-cal text-on-tint motion-reduce:animate-none"
            >
              {day}
              <span className="absolute inset-x-1 bottom-1 h-1">
                <span
                  style={{
                    width: `${width}%`,
                    animationDelay: `${delay + FILL_OFFSET_MS}ms`,
                  }}
                  className="block h-full origin-left animate-preview-fill rounded-full bg-primary motion-reduce:animate-none"
                />
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
};

export default LoginCalendarPreview;
