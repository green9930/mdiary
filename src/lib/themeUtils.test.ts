// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";

import { applyTheme } from "@/lib/themeUtils";

const cookieOf = (name: string) =>
  document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${name}=`))
    ?.split("=")[1];

describe("applyTheme (SC-10 화면 모드)", () => {
  afterEach(() => {
    document.cookie = "theme=; max-age=0; path=/";
    delete document.documentElement.dataset.theme;
  });

  it.each(["light", "dark"] as const)(
    "%s는 쿠키에 저장하고 html의 data-theme에 바로 적용한다",
    (theme) => {
      applyTheme(theme);
      expect(cookieOf("theme")).toBe(theme);
      expect(document.documentElement.dataset.theme).toBe(theme);
    },
  );

  it("시스템 설정 따름은 data-theme를 지운다", () => {
    applyTheme("dark");
    applyTheme("system");
    expect(cookieOf("theme")).toBe("system");
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });
});
