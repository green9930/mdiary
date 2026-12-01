"use client";

import { useEffect } from "react";

// 서비스 워커 등록 (public/sw.js). 개발 서버에서는 HMR과 엉키지 않도록 운영 빌드에서만 등록한다
const ServiceWorkerRegister = () => {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    });
  }, []);
  return null;
};

export default ServiceWorkerRegister;
