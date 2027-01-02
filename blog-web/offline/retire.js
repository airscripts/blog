// Takes the place of the worker when the site shall not work offline any more. A worker that is only
// deleted would stay in the browsers that have it.

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(retire());
});

async function retire() {
  const names = await caches.keys();

  await Promise.all(
    names
      .filter((name) => /^(airscript-|(assets|content|offline|404)-v1(\.|$))/.test(name))
      .map((name) => caches.delete(name)),
  );

  await self.registration.unregister();
}
