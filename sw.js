// Gỡ bản cũ đã cài: xóa bộ nhớ đệm, tự hủy, rồi tải lại để hiện trang báo chuyển địa chỉ
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil((async () => { for (const n of await caches.keys()) if (n.startsWith('ong-cham')) await caches.delete(n); await registration.unregister(); for (const c of await clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {}); })()));
