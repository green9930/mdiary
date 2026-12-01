import { onlineManager } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import OfflineBanner from "@/components/layout/OfflineBanner";

const MESSAGE = "오프라인 상태입니다. 연결되면 다시 기록할 수 있습니다.";

afterEach(() => onlineManager.setOnline(true));

describe("OfflineBanner (와이어프레임 SC-01 ②)", () => {
  it("연결이 끊긴 동안만 띠를 보여 준다", () => {
    render(<OfflineBanner />);
    expect(screen.queryByText(MESSAGE)).toBeNull();

    act(() => onlineManager.setOnline(false));
    expect(screen.getByRole("status")).toHaveTextContent(MESSAGE);

    act(() => onlineManager.setOnline(true));
    expect(screen.queryByText(MESSAGE)).toBeNull();
  });
});
