/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/*
 * The last service worker of this address. The BLOK.AI viewer moved to https://blokai.gykovacszoltan.hu/ (31 Dec 2026);
 * a phone that installed the old copy here still holds the service worker of 5 Nov 2026, which keeps opening this
 * address from its own caches. This one replaces it at the same path. It takes over at once, deletes the old viewer's
 * caches, sends the windows it finds in this scope to the new address (each keeping its #/p/<id>), and removes itself.
 * It answers no requests, so nothing is left to serve from here.
 */

const NEW_ADDRESS = 'https://blokai.gykovacszoltan.hu/';
// The cache names the old viewer's worker made (blok-ai-viewer-shell-<version>, blok-ai-viewer-scenery-<version>).
const OURS = /^blok-ai-viewer-(shell|scenery)-/;

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(retire());
});

/** Each step on its own: one that fails must not keep the others from running. */
async function retire() {
  await clearCaches().catch(() => {});
  await self.clients.claim().catch(() => {});
  await moveWindows().catch(() => {});
  await self.registration.unregister().catch(() => {});
}

async function clearCaches() {
  const names = await caches.keys();
  await Promise.all(names.filter((name) => OURS.test(name)).map((name) => caches.delete(name)));
}

/** The open windows of this scope only: the intro page beside it, at the same origin, is left where it is. */
async function moveWindows() {
  const windows = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
  await Promise.all(
    windows
      .filter((client) => client.url.startsWith(self.registration.scope))
      .map((client) => client.navigate(NEW_ADDRESS + new URL(client.url).hash).catch(() => {})),
  );
}
