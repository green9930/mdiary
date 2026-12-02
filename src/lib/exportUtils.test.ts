// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  convertExportCsv,
  convertExportFileName,
  convertExportRow,
  escapeCsvCell,
  saveBlobAsFile,
} from "@/lib/exportUtils";

const BOM = "﻿";

describe("escapeCsvCell (CSV 칸)", () => {
  it("쉼표·따옴표·줄바꿈이 있으면 따옴표로 감싸고 따옴표는 두 번 쓴다", () => {
    expect(escapeCsvCell("김밥")).toBe("김밥");
    expect(escapeCsvCell("우유, 계란")).toBe('"우유, 계란"');
    expect(escapeCsvCell('그는 "맛있다"')).toBe('"그는 ""맛있다"""');
    expect(escapeCsvCell("회사 앞\n김밥집")).toBe('"회사 앞\n김밥집"');
  });

  it("수식으로 실행될 수 있는 글자(= + - @)로 시작하면 앞에 '를 붙인다", () => {
    expect(escapeCsvCell("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(escapeCsvCell("+82 통화")).toBe("'+82 통화");
    expect(escapeCsvCell("-환불")).toBe("'-환불");
    expect(escapeCsvCell("@메모")).toBe("'@메모");
  });

  it("숫자는 그대로 쓴다", () => {
    expect(escapeCsvCell(8000)).toBe("8000");
  });
});

describe("convertExportRow (기록 한 건 → 칸)", () => {
  const base = {
    date: "2026-12-02",
    category: "FOOD" as const,
    title: "점심",
    amount: 8000,
    content: null,
    series: null,
  };

  it("반복 없는 기록", () => {
    expect(convertExportRow(base)).toEqual([
      "2026-12-02",
      "식비",
      "점심",
      8000,
      "",
      "없음",
      "",
    ]);
  });

  it("할부는 회차/총 회차, 정기 N개월은 회차/개월 수, 계속 반복은 회차만", () => {
    const row = (series: Parameters<typeof convertExportRow>[0]["series"]) =>
      convertExportRow({ ...base, content: "메모", series }).slice(4);

    expect(
      row({ type: "INSTALLMENT", seq: 1, totalCount: 12, isContinuous: false }),
    ).toEqual(["메모", "할부", "1/12"]);
    expect(
      row({ type: "RECURRING", seq: 3, totalCount: 6, isContinuous: false }),
    ).toEqual(["메모", "정기", "3/6"]);
    expect(
      row({ type: "RECURRING", seq: 3, totalCount: null, isContinuous: true }),
    ).toEqual(["메모", "정기", "3"]);
  });
});

describe("convertExportCsv (CSV 파일 내용)", () => {
  it("BOM과 머리 줄로 시작하고, 줄은 CRLF로 나눈다", () => {
    const csv = convertExportCsv([
      ["2026-12-01", "식비", "점심, 김밥", 8000, "", "없음", ""],
    ]);

    expect(csv).toBe(
      `${BOM}날짜,카테고리,제목,금액,내용,반복,회차\r\n` +
        '2026-12-01,식비,"점심, 김밥",8000,,없음,\r\n',
    );
  });
});

describe("convertExportFileName", () => {
  it("내려받은 날로 파일 이름을 만든다", () => {
    expect(convertExportFileName("2026-12-02")).toBe("dasseum-2026-12-02.csv");
  });
});

describe("saveBlobAsFile", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("임시 주소로 링크를 눌러 파일 이름대로 내려받고, 링크와 주소를 정리한다", () => {
    vi.useFakeTimers();
    URL.createObjectURL = vi.fn(() => "blob:mdiary/1");
    URL.revokeObjectURL = vi.fn();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.href).toBe("blob:mdiary/1");
        expect(this.download).toBe("dasseum-2026-12-02.csv");
      });

    saveBlobAsFile(new Blob(["a"]), "dasseum-2026-12-02.csv");

    expect(click).toHaveBeenCalledOnce();
    expect(document.querySelector("a")).toBeNull();
    vi.runAllTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:mdiary/1");
  });
});
