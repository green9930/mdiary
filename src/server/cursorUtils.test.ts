import { describe, expect, it } from "vitest";

import { decodeListCursor, encodeListCursor } from "@/server/cursorUtils";

const id = "01a222a2-f1e9-7127-9692-395d9f458cf3";

describe("encodeListCursor · decodeListCursor (데이터 아키텍처 6장 커서)", () => {
  it("정렬 키를 불투명 문자열로 묶고 다시 푼다", () => {
    const latest = { date: "2026-10-18", id };
    const amount = { amount: 8000, date: "2026-10-18", id };
    expect(decodeListCursor(encodeListCursor(latest), "latest")).toEqual(
      latest,
    );
    expect(decodeListCursor(encodeListCursor(amount), "amount")).toEqual(
      amount,
    );
    expect(encodeListCursor(latest)).toMatch(/^[\w-]+$/);
  });

  it("정렬에 맞지 않거나 깨진 커서는 null", () => {
    expect(
      decodeListCursor(encodeListCursor({ date: "2026-10-18", id }), "amount"),
    ).toBeNull();
    expect(decodeListCursor("not-a-cursor", "latest")).toBeNull();
    expect(
      decodeListCursor(encodeListCursor({ date: "2026-13-01", id }), "latest"),
    ).toBeNull();
    expect(
      decodeListCursor(
        encodeListCursor({ date: "2026-10-18", id: "x" }),
        "latest",
      ),
    ).toBeNull();
  });
});
