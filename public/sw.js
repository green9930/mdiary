// 서비스 워커 (F10-2): 오프라인에서 페이지를 열면 안내 페이지(offline.html)를 보여 준다.
// 오프라인 기록 기능은 없으므로 화면·API 응답은 저장하지 않고, 페이지 이동 말고는 요청을 건드리지 않는다
const CACHE_NAME = "mdiary-offline-v1";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" })))
      .then(() => self.skipWaiting()),
  );
});

// 이름이 바뀐 이전 캐시를 지운다
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(OFFLINE_URL)),
  );
});
