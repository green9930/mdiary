import { cookies } from "next/headers";

import SettingsView from "@/components/settings/SettingsView";
import { requireSessionUser } from "@/server/session";
import { COOKIES, PATHS } from "@/shared/sharedConstants";
import { parseTheme } from "@/shared/theme";

// 설정 (화면 명세 SC-10). 이메일은 세션에서, 화면 모드는 이 기기의 쿠키에서 읽는다
const SettingsPage = async () => {
  const user = await requireSessionUser(PATHS.settings);
  const theme = parseTheme((await cookies()).get(COOKIES.theme)?.value);

  return <SettingsView email={user.email} theme={theme} />;
};

export default SettingsPage;
