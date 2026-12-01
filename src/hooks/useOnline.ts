import { onlineManager } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

const subscribe = (onChange: () => void) => onlineManager.subscribe(onChange);
const isOnline = () => onlineManager.isOnline();
// 서버 렌더링에서는 연결된 것으로 본다
const isOnlineOnServer = () => true;

/**
 * 연결 상태 (화면 명세 공통 오류: 오프라인). TanStack Query가 요청을 멈추는 기준과 같은 값을 쓴다
 */
export const useOnline = () =>
  useSyncExternalStore(subscribe, isOnline, isOnlineOnServer);
