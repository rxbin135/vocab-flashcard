// 오프라인용 서비스 워커: 온라인이면 최신 파일을 받아 캐시를 갱신하고, 오프라인이면 캐시로 연다.
const CACHE = "vocab-flashcard-v3";
const FILES = ["./", "./index.html", "./manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // 이 페이지 밖(GitHub API 등) 요청은 캐시하지 않고 그대로 보낸다.
  // 동기화 데이터가 캐시에 가려 낡은 값으로 보이지 않게 하기 위함이다.
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(request, { ignoreSearch: true })
          .then((cached) => cached || caches.match("./index.html")))
  );
});
