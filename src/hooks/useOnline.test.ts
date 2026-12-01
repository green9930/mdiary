// @vitest-environment jsdom
import { onlineManager } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { useOnline } from "@/hooks/useOnline";

afterEach(() => onlineManager.setOnline(true));

describe("useOnline (화면 명세 공통 오류: 오프라인)", () => {
  it("연결 상태를 따라 바뀐다", () => {
    const { result } = renderHook(() => useOnline());
    expect(result.current).toBe(true);

    act(() => onlineManager.setOnline(false));
    expect(result.current).toBe(false);

    act(() => onlineManager.setOnline(true));
    expect(result.current).toBe(true);
  });
});
