/// <reference types="@sveltejs/kit" />

import { self } from '$app/service-worker';
import { version } from '$app/env';
import { immutable, assets } from '$app/manifest';
import { resolve } from '$app/paths';

const CACHE = `sexy-checklist-${version}`;
const APP_ASSETS = [
    ...immutable.map((asset) => resolve(asset.path)),
    ...assets.map((asset) => resolve(asset.path))
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE).then((cache) => cache.addAll(APP_ASSETS))
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        (async () => {
            for (const key of await caches.keys()) {
                if (key !== CACHE) await caches.delete(key);
            }
            await self.clients.claim();
        })()
    );
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    event.respondWith(
        (async () => {
            const url = new URL(event.request.url);

            if (APP_ASSETS.includes(url.pathname)) {
                const cache = await caches.open(CACHE);
                const cached = await cache.match(url.pathname);
                if (cached) return cached;
            }

            try {
                const response = await fetch(event.request);
                if (response.status === 200) {
                    const cache = await caches.open(CACHE);
                    await cache.put(event.request, response.clone());
                }
                return response;
            } catch {
                const cache = await caches.open(CACHE);
                const cached = await cache.match(event.request);
                if (cached) return cached;
                return cache.match(resolve('/'));
            }
        })()
    );
});
