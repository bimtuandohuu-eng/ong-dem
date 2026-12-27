// Đổi số này mỗi khi sửa bất kỳ tệp nào của app, để các máy nhận bản mới.
const V = 'ong-cham-15', FONT = 'ong-cham-font', OCR = 'ong-cham-ocr-1'; // OCR: bộ đọc chữ khoảng 6 MB, chỉ tải khi quét lần đầu, giữ qua các bản
const FILES = ['./', 'app.css', 'js/app.js', 'js/core.js', 'js/store.js', 'js/art.js', 'js/guide.js', 'js/cloud.js', 'js/parent.js', 'js/lop.js', 'js/story.js', 'js/scan.js', 'manifest.webmanifest', 'ba-me/', 'ba-me/manifest.webmanifest', 'ba-me/180.png', 'ba-me/512.png', 'icons/180.png', 'icons/192.png', 'icons/512.png'];
addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(async () => { if (await early()) skipWaiting(); })));
// Bản 9 trở về trước chưa biết trang ba-me và mở nhầm trang của con ở đó: nếu gặp thì thay ngay
const early = async () => (await caches.keys()).some(n => /^ong-cham-\d$/.test(n)) && (await pages()).length;
const pages = async () => (await clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => new URL(c.url).pathname.endsWith('/ba-me/'));
addEventListener('activate', e => e.waitUntil(caches.keys().then(async k => { const old = await early(); await Promise.all(k.filter(n => n.startsWith('ong-cham') && n !== V && n !== FONT && n !== OCR).map(n => caches.delete(n))); await clients.claim(); if (old) for (const c of await pages()) c.navigate(c.url).catch(() => {}); })));
addEventListener('message', e => { if (e.data === 'go') skipWaiting(); });
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin && u.pathname.endsWith('/ba-me')) return e.respondWith(Response.redirect(u.pathname + '/'));
  if (u.origin === location.origin && u.pathname.includes('/vendor/ocr/')) return e.respondWith(caches.open(OCR).then(async c => { const hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }));
  if (u.origin === location.origin) e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? (/\/ba-me\/?$/.test(u.pathname) ? 'ba-me/' : './') : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
  else if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(caches.open(FONT).then(async c => { const hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; }));
});
