import { COOKIES, THEME_RULES } from "@/shared/sharedConstants";
import type { ThemeType } from "@/types/themeTypes";

/**
 * 화면 모드를 이 기기에 저장하고 바로 적용한다 (화면 명세 SC-10).
 * 시스템 설정 따름이면 data-theme를 두지 않는다 (globals.css, 서버 첫 화면과 같은 규칙)
 */
export const applyTheme = (theme: ThemeType) => {
  document.cookie = `${COOKIES.theme}=${theme}; path=/; max-age=${THEME_RULES.cookieMaxAge}; samesite=lax`;
  const root = document.documentElement;
  if (theme === "system") delete root.dataset.theme;
  else root.dataset.theme = theme;
};
