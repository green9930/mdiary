import { type RefObject, useEffect, useEffectEvent } from "react";

// 목록 끝 표시가 화면 아래 이만큼 앞에 오면 미리 다음 장을 부른다
const ROOT_MARGIN = "0px 0px 320px 0px";

/**
 * 무한 스크롤 (화면 명세 공통 규약 · 로딩): 목록 끝 표시(ref)가 화면에 들어오면 onLoadMore.
 * enabled가 false면(다음 장 없음, 불러오는 중, 실패) 부르지 않는다. 실패는 자동으로 다시 시도하지 않는다
 */
export const useLoadMoreTrigger = (
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
  onLoadMore: () => void,
) => {
  const loadMore = useEffectEvent(onLoadMore);

  useEffect(() => {
    const target = ref.current;
    if (!enabled || !target || typeof IntersectionObserver === "undefined")
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMore();
      },
      { rootMargin: ROOT_MARGIN },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [ref, enabled]);
};
