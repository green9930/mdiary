/** 카테고리 10개 (데이터 아키텍처 4-4). 순서는 화면 격자·금액이 같을 때 정렬 순서다 */
export const CATEGORY_LIST = [
  { value: "FOOD", label: "식비" },
  { value: "APPLIANCE", label: "가전" },
  { value: "TRANSPORT", label: "교통" },
  { value: "MEDICAL", label: "의료" },
  { value: "CLOTHING", label: "의류" },
  { value: "BEAUTY", label: "미용" },
  { value: "CULTURE", label: "문화" },
  { value: "EDUCATION", label: "교육" },
  { value: "LIVING", label: "생활" },
  { value: "ETC", label: "기타" },
] as const;

/** 지출 규칙 (화면 명세 공통 정책값, 데이터 아키텍처 3-2·6장) */
export const EXPENSE_RULES = {
  /** 제목 최대 글자 수 (화면에 보이는 글자 단위) */
  titleMax: 25,
  /** 내용 최대 글자 수 (줄바꿈 1개 = 1자) */
  contentMax: 200,
  amountMin: 1,
  amountMax: 999_999_999,
  /** 금액 입력 최대 자릿수 */
  amountDigits: 9,
  /** 자주 쓴 제목: 화면에 보여 주는 최대 개수 */
  titleSuggestionMax: 5,
  /** 자주 쓴 제목: 추천 대상이 되는 최소 사용 횟수 (묶음 수) */
  titleSuggestionMinUses: 2,
  /** 자주 쓴 제목: 서버가 한 번에 내려주는 최대 개수 */
  titleSuggestionLoadMax: 300,
  /** 달력 칸에서 금액을 줄이기 시작하는 자릿수 (100만 원 이상 → `108만`) */
  calendarAbbrDigits: 7,
} as const;

/** 계산기 규칙 (화면 명세 SC-07, 공통 정책값 · 계산기 식). 숫자 하나의 자릿수는 EXPENSE_RULES.amountDigits */
export const CALCULATOR_RULES = {
  operatorMax: 10, // 식 하나에 넣을 수 있는 연산자 수
  roundingUnits: [1, 10, 100], // 끝전 처리 단위 (원)
  operatorSymbols: { "+": "+", "-": "−", "*": "×", "/": "÷" },
} as const;

/** 반복 기록 규칙 (화면 명세 공통 정책값, 데이터 아키텍처 5장) */
export const SERIES_RULES = {
  repeatMin: 2, // 최소 반복
  repeatMax: 99, // 최대 반복
  repeatDigits: 2, // 개월 수·회차 입력 최대 자릿수
  extendMonths: 24, // 계속 반복을 미리 만들어 두는 달 수 (이번 달 + 24개월)
  lastDayNoteFrom: 29, // 이 일 이상이면 없는 달이 생겨 말일 안내를 붙인다
} as const;

/** 조회 기간 규칙 (화면 명세 공통 정책값 · 카테고리별 조회 기간, SC-04 기간 드롭다운) */
export const CATEGORY_PERIOD_RULES = {
  maxMonths: 60, // 카테고리별 조회 최대 개월 수 (시작·끝 달 포함)
  quickMonths: [1, 3, 6, 12], // 기간 드롭다운의 빠른 선택: 이번 달을 포함한 N개월
} as const;

/** 검색 규칙 (화면 명세 공통 정책값 · 검색어·검색 기간, SC-05) */
export const SEARCH_RULES = {
  keywordMax: 50, // 검색어 최대 글자 수 (앞뒤 공백 제거 후)
  defaultMonths: 12, // 기본 기간: 이번 달을 포함한 최근 1년
  snippetLead: 10, // 내용 일치 줄에서 일치 앞에 남기는 글자 수
} as const;

/** 목록 규칙 (화면 명세 공통 정책값) */
export const LIST_RULES = {
  pageSize: 50, // 카테고리별·검색 목록을 한 번에 불러오는 건수
} as const;
