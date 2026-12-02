import type { Metadata, Viewport } from "next";
import { Noto_Sans_KR, Rubik } from "next/font/google";
import localFont from "next/font/local";
import { cookies } from "next/headers";

import InAppHistoryTracker from "@/components/layout/InAppHistoryTracker";
import OfflineBanner from "@/components/layout/OfflineBanner";
import ServiceWorkerRegister from "@/components/layout/ServiceWorkerRegister";
import { env } from "@/env";
import { APP_NAME, COOKIES, LOGIN_TEXTS } from "@/shared/sharedConstants";
import { BROWSER_BG_COLORS } from "@/shared/styleConstants";
import { parseTheme } from "@/shared/theme";
import QueryProvider from "@/states/tanstackQuery/QueryProvider";

import "@/app/globals.css";

const notoSansKr = Noto_Sans_KR({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-noto-sans-kr",
});

const rubik = Rubik({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-rubik",
});

const tenada = localFont({
  src: "../assets/fonts/Tenada.woff2",
  variable: "--font-tenada",
});

export const metadata: Metadata = {
  // 링크 미리보기(opengraph-image)의 주소를 절대 주소로 만든다
  metadataBase: new URL(env.BETTER_AUTH_URL),
  title: APP_NAME.ko,
  description: LOGIN_TEXTS.tagline,
  openGraph: {
    title: APP_NAME.ko,
    description: LOGIN_TEXTS.tagline,
    siteName: APP_NAME.ko,
    locale: "ko_KR",
    type: "website",
  },
  // 이미지는 opengraph-image를 같이 쓴다
  twitter: { card: "summary_large_image" },
  // iOS 홈 화면에 추가했을 때 이름과 상태 표시줄 (아이콘은 app/apple-icon.png)
  appleWebApp: { capable: true, title: APP_NAME.ko, statusBarStyle: "default" },
};

// 안전 여백(env(safe-area-inset-*))을 쓰려면 화면 끝까지 그려야 한다
export const viewport: Viewport = {
  viewportFit: "cover",
  // 상태 표시줄 색은 시스템 라이트·다크를 따른다 (앱의 화면 모드 설정은 따르지 않는다)
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: BROWSER_BG_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: BROWSER_BG_COLORS.dark },
  ],
};

const RootLayout = async ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  // 화면 모드 (SC-10): 시스템 설정 따름이면 data-theme를 두지 않는다 (globals.css)
  const theme = parseTheme((await cookies()).get(COOKIES.theme)?.value);

  return (
    <html
      lang="ko"
      data-theme={theme === "system" ? undefined : theme}
      className={`${notoSansKr.variable} ${rubik.variable} ${tenada.variable}`}
    >
      <body>
        <InAppHistoryTracker />
        <OfflineBanner />
        <ServiceWorkerRegister />
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
};

export default RootLayout;
