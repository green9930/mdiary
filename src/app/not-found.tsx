import Link from "next/link";

import { cn } from "@/lib/cn";
import { BTN_TEXTS, NOT_FOUND_TEXTS, PATHS } from "@/shared/sharedConstants";
import {
  BUTTON_BASE_CLASS,
  BUTTON_PADDING_CLASSES,
  BUTTON_SIZE_CLASSES,
  BUTTON_VARIANT_CLASSES,
} from "@/shared/styleConstants";

// 404 (화면 명세 SC-11): 탭 바 없음, 데이터 조회 없음. 세션 판정은 [홈으로]가 가는 /가 한다
const NotFound = () => {
  return (
    <main className="mx-auto flex min-h-dvh max-w-120 min-w-80 flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-body text-text02">{NOT_FOUND_TEXTS.title}</h1>
      <Link
        href={PATHS.calendar}
        className={cn(
          BUTTON_BASE_CLASS,
          BUTTON_SIZE_CLASSES.md,
          BUTTON_PADDING_CLASSES.md,
          BUTTON_VARIANT_CLASSES.primary,
        )}
      >
        {BTN_TEXTS.home}
      </Link>
    </main>
  );
};

export default NotFound;
