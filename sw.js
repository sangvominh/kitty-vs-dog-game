// Service worker: keeps a copy of the game on the device, so it opens without a network.
// build-tools/offline.ts fills in the version and the file list after each build.

const CACHE = 'game-77811b382f60';
/** Every file of this build, as [path, integrity] */
const FILES = [
  [
    "assets/baloo-2-devanagari-wght-normal-uUtaqOn1.woff2",
    "sha256-uthzMtIO7h885wQMTAJglj+Z4WnpPWYcsVU/4FVOmBQ="
  ],
  [
    "assets/baloo-2-extra-wght-normal-Ddok7sTR.woff2",
    "sha256-eAdrPplFYDXSX8TQLOHZOCGkU4XvTlraITpAmJCoKsk="
  ],
  [
    "assets/baloo-2-latin-ext-wght-normal-DXwNjimK.woff2",
    "sha256-sdC0Q5PiMVkoKcxzUWK2iXXVvFCdzIwT9J9VoNEtXss="
  ],
  [
    "assets/baloo-2-latin-wght-normal-BLAU-FGs.woff2",
    "sha256-CCYz/mdIxG/zkbdIp/bvwDE5zqfTkD7JNCmq7lHaIuQ="
  ],
  [
    "assets/baloo-2-vietnamese-wght-normal-DrJaXoM1.woff2",
    "sha256-7uiEF+onY17bdxXT8TOsjjuGSkr008YOjKIDhaYNKls="
  ],
  [
    "assets/coin.svg",
    "sha256-T4h4jgOZnkSY1IDb4XEqLrUnmZTEcjlnYftakyF5kGk="
  ],
  [
    "assets/doggo.svg",
    "sha256-K6p4AgbVV+7GnnfNC19tvlqIOLSo/Ue4uVw5Sd7I0eU="
  ],
  [
    "assets/enemy-bill.svg",
    "sha256-IGe0slPWCfRqrHaOaIn/dW3EciBMN1iU+ovGUz0AwpI="
  ],
  [
    "assets/enemy-deadline.svg",
    "sha256-snVF5WJw+H3Lpa1ayQCnFDhrpD7DHjht5EkKG07kFe0="
  ],
  [
    "assets/enemy-ex-lover.svg",
    "sha256-0LIJlMBzX+DxiyuPW30dTY/I2L8dI8IVJEzFWvjwt34="
  ],
  [
    "assets/index-BDBUG5MJ.css",
    "sha256-Rdy2KwddgzFgylKaqsX+Puq5CoYnnVgDDn/M9d+7JAs="
  ],
  [
    "assets/index-DalgYrK4.js",
    "sha256-Jcj9c51rWsUn1BBe8S3a45nm9Hw8/KT2v/XlbhFymjo="
  ],
  [
    "assets/kitty.svg",
    "sha256-2F3HJGyGkzzODpU5CwGf+QIFD5Uto3kexVKl5UCJnLs="
  ],
  [
    "assets/material-icons-round-icons-400-normal-DLlQOr8E.woff2",
    "sha256-YDbM0ycJA67Ik3ThHchh1RByJ9iD0Dn/kzvKmQrpsDg="
  ],
  [
    "assets/particle-heart.svg",
    "sha256-eKX4HZXSE/FZ42QPVRPLAzpPQHXcvqZq76XeGEnhZQI="
  ],
  [
    "assets/plus-jakarta-sans-extra-wght-normal-D8krLrL-.woff2",
    "sha256-cxeNnoNuCb+beeQw2IhjoyLpKVr+4EWMhQT7lvvBdeU="
  ],
  [
    "assets/plus-jakarta-sans-latin-ext-wght-normal-lDTdmkD6.woff2",
    "sha256-PZvalMB3wPLsiyr1Qh5/QBznQyOZApT8HjOLUKPXIJw="
  ],
  [
    "assets/plus-jakarta-sans-latin-wght-normal-Bt7XTwU7.woff2",
    "sha256-aPvdU4gBdcIfng2EopS3qV9+8MdII3sGerf5jbJPzSw="
  ],
  [
    "assets/plus-jakarta-sans-vietnamese-wght-normal-DitgXHDQ.woff2",
    "sha256-aWZWAl75i2dAh1+Jb5KjbcBbEomEkl/VGB88sOB/sH0="
  ],
  [
    "assets/projectile-baggage.svg",
    "sha256-UVRU+0DnE2/VHl+5Tnm64ScfPVqLjnFOxRoeRESH7II="
  ],
  [
    "assets/projectile-ranged.svg",
    "sha256-A64YO22WRL9cXNkFAWbdShSuOKejgP/kTSwSuJE3dBk="
  ],
  [
    "icons/icon-192.png",
    "sha256-aIzOhZh1kVBGbBCmL06UJmQISk1cewUOp71sQTxL9xU="
  ],
  [
    "icons/icon-512.png",
    "sha256-pvLjfJkG1kLVLDC8RSkZIw5FIozlwc+PsDBHsV5q/GM="
  ],
  [
    "icons/the-xem-truoc.jpg",
    "sha256-TFKXFBUUVsI2gzwPvGgCVH3cNf2UpYMR3jBkdtotCAE="
  ],
  [
    "index.html",
    "sha256-UKJ8XOyLAME8QwPoD8TStakDauz2LH3N01EnChbbojc="
  ],
  [
    "manifest.webmanifest",
    "sha256-LLVJ4Kh52ynJ/XRy4YExICEy2pARfjv3WcUSA068CXo="
  ],
  [
    "vite.svg",
    "sha256-SnSK/UQ5GLsWWRyDTEAdrjPoeGGrXbrQgRw6O0qSFPs="
  ]
];

/** How long a weak network may take before the copy on the device is used */
const PATIENCE_MS = 3000;

const ROOT = self.registration.scope;
const INDEX = new URL('index.html', ROOT).href;
const urls = new Set(FILES.map(([file]) => new URL(file, ROOT).href));

/**
 * Vite puts a hash in these names, so the same name always means the same content.
 * The capital or digit tells a hash from a word, as in enemy-deadline.svg.
 */
const isHashed = (url) => /\/assets\/.+-(?=[\w-]*[A-Z\d])[\w-]{8}\.\w+$/.test(url);

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // The integrity check keeps files of two builds from mixing if a deploy lands midway.
      // If any file fails, this install is dropped and the browser tries again on a later visit.
      await cache.addAll(
        FILES.map(([file, integrity]) => {
          const url = new URL(file, ROOT).href;
          return new Request(url, { integrity, cache: isHashed(url) ? 'default' : 'no-cache' });
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith('game-') && name !== CACHE) await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  // Links to the game open the same page, whatever a chat app adds after the "?"
  const href = url.href === ROOT ? INDEX : url.href;
  if (!urls.has(href)) return;
  event.respondWith(isHashed(href) ? cacheFirst(request, href) : networkFirst(event, href));
});

async function cacheFirst(request, href) {
  const cache = await caches.open(CACHE);
  return (await cache.match(href)) ?? fetch(request);
}

/** Ask the network first, so a new deploy shows on the very next open */
async function networkFirst(event, href) {
  const cache = await caches.open(CACHE);
  const fresh = fetch(event.request, { cache: 'no-cache' });
  const slow = new Promise((resolve) => setTimeout(resolve, PATIENCE_MS));
  try {
    const response = await Promise.race([fresh, slow]);
    if (response?.ok) return response;
  } catch {
    // No network: use the copy
  }
  return (await cache.match(href)) ?? fresh;
}
