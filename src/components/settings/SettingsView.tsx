"use client";

import { useState } from "react";

import SignOutButton from "@/components/auth/SignOutButton";
import Segment from "@/components/elements/Segment";
import WithdrawButton from "@/components/settings/WithdrawButton";
import { applyTheme } from "@/lib/themeUtils";
import {
  PAGE_TITLES,
  SETTINGS_TEXTS,
  THEME_TEXTS,
  THEMES,
} from "@/shared/sharedConstants";
import type { ThemeType } from "@/types/themeTypes";

interface SettingsViewProps {
  email: string;
  /** 이 기기에 저장된 화면 모드 (쿠키) */
  theme: ThemeType;
}

const THEME_OPTIONS = THEMES.map((value) => ({
  value,
  label: THEME_TEXTS[value],
}));

// 설정 (화면 명세 SC-10): 계정 · 화면 모드 · [로그아웃] · 오른쪽 아래 [회원 탈퇴]
const SettingsView = ({ email, theme: savedTheme }: SettingsViewProps) => {
  const [theme, setTheme] = useState(savedTheme);

  const changeTheme = (next: ThemeType) => {
    setTheme(next);
    applyTheme(next);
  };

  return (
    <main className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 flex h-13 items-center bg-bg px-4">
        <h1 className="text-title-md">{PAGE_TITLES.settings}</h1>
      </header>
      <div className="flex flex-1 flex-col gap-6 px-4 pt-2 pb-6">
        <section className="flex flex-col gap-2">
          <h2 className="text-body text-text02">{SETTINGS_TEXTS.account}</h2>
          <p className="text-body text-text01">{email}</p>
        </section>
        <section className="flex flex-col gap-2">
          <h2 className="text-body text-text02">{SETTINGS_TEXTS.theme}</h2>
          <Segment
            aria-label={SETTINGS_TEXTS.theme}
            options={THEME_OPTIONS}
            value={theme}
            onValueChange={changeTheme}
          />
        </section>
        <SignOutButton />
        <div className="mt-auto flex justify-end">
          <WithdrawButton />
        </div>
      </div>
    </main>
  );
};

export default SettingsView;
