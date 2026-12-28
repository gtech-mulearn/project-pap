// Offline reading (#111): keeps the pages a reader opened, and shows them again when there is no internet.
// Registered by src/components/offline/OfflineReading.tsx, which also shows the "saved copy" notice.
// Never touches the staff console (/admin) or the API (/api): personal data is not saved.
const PAGES = "pap-pages-v1";
const FILES = "pap-files-v1";
const MAX_PAGES = 50;
const MAX_FILES = 500;
/** A page opened by a link click is fetched again to be saved, but not when its copy is newer than this. */
const FRESH_MS = 60 * 60 * 1000;

/** The page's own words, not from src/messages: this file is served as it is. ML: needs a native check. */
const OFFLINE = {
  en: {
    title: "You are offline",
    body: "This page is not saved on this device. Pages you opened before can be read without internet.",
    retry: "Try again",
  },
  ml: {
    title: "ഇന്റർനെറ്റ് ഇല്ല",
    body: "ഈ പേജ് ഈ ഉപകരണത്തിൽ സേവ് ചെയ്തിട്ടില്ല. മുമ്പ് തുറന്ന പേജുകൾ ഇന്റർനെറ്റ് ഇല്ലാതെയും വായിക്കാം.",
    retry: "വീണ്ടും ശ്രമിക്കുക",
  },
};

const isPage = (url) => url.origin === location.origin && !/^\/(admin|api|_next)(\/|$)/.test(url.pathname);
const pageKey = (url) => url.origin + url.pathname + url.search;

async function trim(cache, max) {
  const keys = await cache.keys(); // oldest first: putting an entry again moves it to the end
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((key) => cache.delete(key)));
}

/** Pages being saved now, so a page load and its component's message do not both fetch it. */
const saving = new Set();

async function savePage(url, response) {
  if (response.status !== 200 || response.redirected || !response.headers.get("content-type")?.includes("text/html")) return;
  const html = await response.text();
  // "Could not be loaded" also answers 200: it must not replace a good copy. PlaceError marks itself; the other two
  // are React's marks for a part that failed on the server (a BAILOUT is a normal browser-only part).
  if (/data-load-error|<template data-dgst="(?!BAILOUT)|\$RX\("/.test(html)) return;
  const cache = await caches.open(PAGES);
  await cache.put(
    pageKey(url),
    new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "x-saved-at": new Date().toISOString() } }),
  );
  await trim(cache, MAX_PAGES);
  // Also the pictures further down, which the browser loads only when the reader scrolls to them.
  await saveFiles(html.match(/\/(?:art|assets|_next\/static)\/[^"'\\\s()<>?&]+\.\w+/g) ?? []);
}

/** Saves the files it does not have yet, and marks the others as used just now (see trim). */
async function saveFiles(files) {
  const cache = await caches.open(FILES);
  const save = async (file) => {
    const response = (await cache.match(file, { ignoreVary: true })) ?? (await fetch(file));
    if (response.status === 200) await cache.put(file, response);
  };
  await Promise.all([...new Set(files)].map((file) => save(file).catch(() => {})));
  await trim(cache, MAX_FILES);
}

async function openPage(event, url) {
  const key = pageKey(url);
  try {
    const response = await fetch(event.request);
    saving.add(key);
    event.waitUntil(
      savePage(url, response.clone())
        .catch(() => {}) // storage full or the connection dropped: the page itself is still shown
        .finally(() => saving.delete(key)),
    );
    return response;
  } catch {
    const saved = await caches.open(PAGES).then((cache) => cache.match(key));
    return saved ? savedCopy(saved) : offlinePage(url);
  }
}

/** The saved page, with its date where OfflineReading reads it. */
async function savedCopy(saved) {
  const html = await saved.text();
  const meta = `<meta name="pap-saved-at" content="${saved.headers.get("x-saved-at")}">`;
  return new Response(html.replace(/<head[^>]*>/, (head) => head + meta), { headers: { "content-type": "text/html; charset=utf-8" } });
}

function offlinePage(url) {
  const lang = /^\/ml(\/|$)/.test(url.pathname) ? "ml" : "en";
  const { title, body, retry } = OFFLINE[lang];
  return new Response(
    `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
<style>body{margin:0;padding:40px 20px;background:#fbf6e8;color:#1b1a14;font:17px/1.6 system-ui,sans-serif}main{max-width:36rem;margin:auto}h1{font-size:1.75rem;line-height:1.3}a{display:inline-block;margin-top:12px;padding:10px 20px;border:2px solid #1b1a14;border-radius:99px;color:inherit;font-weight:700;text-decoration:none}</style></head>
<body><main><h1>${title}</h1><p>${body}</p><a href="">${retry}</a></main></body></html>`,
    { status: 503, headers: { "content-type": "text/html; charset=utf-8" } },
  );
}

/** Next's hashed files never change, so the saved one is used first; pictures come from the network when there is one. */
async function openFile(event, url) {
  const cache = await caches.open(FILES);
  const saved = () => cache.match(event.request, { ignoreVary: true });
  if (url.pathname.startsWith("/_next/static/")) {
    const hit = await saved();
    if (hit) return hit;
  }
  try {
    const response = await fetch(event.request);
    if (response.status === 200) event.waitUntil(cache.put(event.request, response.clone()).catch(() => {}));
    return response;
  } catch (error) {
    const hit = await saved();
    if (hit) return hit;
    throw error;
  }
}

/** From OfflineReading: save this page, unless it was just saved, and the files it used. */
async function keep(url, files) {
  const key = pageKey(url);
  const pages = await caches.open(PAGES);
  const saved = await pages.match(key);
  const fresh = saved && Date.now() - Date.parse(saved.headers.get("x-saved-at")) < FRESH_MS;
  if (!fresh && !saving.has(key)) {
    saving.add(key);
    // Without cookies: the answer must not change the reader's language cookie.
    await fetch(key, { credentials: "omit" })
      .then((response) => savePage(url, response))
      .catch(() => {})
      .finally(() => saving.delete(key));
  }
  await saveFiles(files);
}

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  const old = (name) => name.startsWith("pap-") && name !== PAGES && name !== FILES;
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter(old).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type !== "keep") return;
  const url = new URL(event.data.url);
  if (isPage(url)) event.waitUntil(keep(url, event.data.files));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  if (request.mode === "navigate") {
    if (isPage(url)) event.respondWith(openPage(event, url));
  } else if (/^\/(_next\/(static|image)|art|assets)(\/|$)/.test(url.pathname)) {
    event.respondWith(openFile(event, url));
  }
});
