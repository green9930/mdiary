"use client";

import { useOnline } from "@/hooks/useOnline";
import { OFFLINE_TEXTS } from "@/shared/sharedConstants";

// 오프라인 띠 (와이어프레임 SC-01 ②, 토큰 5-6): 연결이 끊긴 동안 모든 화면 위쪽에 헤더를 가리며 겹쳐 띄운다.
// 앱 폭(최대 480) 안에서 좌우 16 여백을 둔다
const OfflineBanner = () => {
  const online = useOnline();
  if (online) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-4 top-8 z-30 mx-auto max-w-112 rounded-md border border-on-notice bg-notice px-4 py-2 text-center text-caption text-on-notice"
    >
      {OFFLINE_TEXTS.banner}
    </div>
  );
};

export default OfflineBanner;
