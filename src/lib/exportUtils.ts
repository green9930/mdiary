// CSV 내보내기 (화면 명세 SC-10): 기록을 엑셀에서 열 수 있는 CSV로 바꾸고, 받은 파일을 기기에 저장한다

import { convertCategoryLabel } from "@/lib/categoriesUtils";
import { EXPORT_RULES, EXPORT_TEXTS } from "@/shared/sharedConstants";
import type { CategoryType, SeriesKindType } from "@/types/expenseTypes";

/** 내보낼 기록 한 건 */
export interface ExportExpense {
  date: string;
  category: CategoryType;
  title: string;
  amount: number;
  content: string | null;
  series: {
    type: SeriesKindType;
    seq: number;
    totalCount: number | null;
    isContinuous: boolean;
  } | null;
}

type CsvCellType = string | number;

// 엑셀에 BOM이 있어야 UTF-8 한글이 깨지지 않는다
const BOM = "﻿";
// 엑셀이 수식으로 실행하는 시작 글자
const FORMULA_START = /^[=+\-@]/;

/** CSV 칸 하나. 쉼표·따옴표·줄바꿈이 있으면 따옴표로 감싸고, 수식 시작 글자 앞에는 '를 붙인다 */
export const escapeCsvCell = (value: CsvCellType): string => {
  if (typeof value === "number") return String(value);
  const text = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

// 회차: 할부·정기 N개월은 `회차/전체`, 계속 반복은 회차만
const convertRound = (series: NonNullable<ExportExpense["series"]>) =>
  series.isContinuous || series.totalCount === null
    ? String(series.seq)
    : `${series.seq}/${series.totalCount}`;

/** 기록 한 건 → 칸 (EXPORT_TEXTS.headers 순서) */
export const convertExportRow = (expense: ExportExpense): CsvCellType[] => [
  expense.date,
  convertCategoryLabel(expense.category),
  expense.title,
  expense.amount,
  expense.content ?? "",
  expense.series
    ? EXPORT_TEXTS.repeat[expense.series.type]
    : EXPORT_TEXTS.repeat.none,
  expense.series ? convertRound(expense.series) : "",
];

/** CSV 파일 내용: BOM + 머리 줄 + 행. 줄 끝은 CRLF */
export const convertExportCsv = (rows: CsvCellType[][]): string =>
  BOM +
  [EXPORT_TEXTS.headers, ...rows]
    .map((row) => `${row.map(escapeCsvCell).join(",")}\r\n`)
    .join("");

/** 파일 이름 (내려받은 날, 한국 시간) */
export const convertExportFileName = (date: string) =>
  EXPORT_RULES.fileName(date);

/** 받은 파일을 기기에 저장한다 (브라우저 내려받기, iOS는 공유·저장 화면) */
export const saveBlobAsFile = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  // 내려받기가 시작된 뒤에 주소를 해제한다
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};
