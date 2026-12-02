import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import LoginCalendarPreview from "@/components/auth/LoginCalendarPreview";

describe("LoginCalendarPreview (화면 명세 SC-02)", () => {
  it("받은 달과 예시 월 합계를 보여 준다", () => {
    render(<LoginCalendarPreview month="2026-12" />);
    const preview = screen.getByTestId("login-calendar-preview");

    expect(preview).toHaveTextContent("2026년 12월");
    expect(preview).toHaveTextContent("Total. 1,234,000원");
  });

  it("그 달 날짜만 그리고, 예시 날짜를 칠한다", () => {
    render(<LoginCalendarPreview month="2026-02" />);
    const preview = screen.getByTestId("login-calendar-preview");

    expect(preview).toHaveTextContent(/1.*28$/);
    expect(preview).not.toHaveTextContent("29");
    expect(preview.querySelectorAll("[data-filled]")).toHaveLength(13);
  });

  it("스크린 리더가 읽지 않는다", () => {
    render(<LoginCalendarPreview month="2026-12" />);

    expect(screen.getByTestId("login-calendar-preview")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });
});
