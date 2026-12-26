// Lưu trên máy bằng IndexedDB: 'doc' giữ dữ liệu, 'pix' giữ ảnh (dạng data URL).
let db;
const open = () => db ??= new Promise((ok, no) => {
  const r = indexedDB.open('ong-cham', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('doc'); r.result.createObjectStore('pix'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const run = async (store, mode, fn) => {
  const tx = (await open()).transaction(store, mode), q = fn(tx.objectStore(store));
  return new Promise((ok, no) => { tx.oncomplete = () => ok(q?.result); tx.onerror = tx.onabort = () => no(tx.error); });
};
export const read = () => run('doc', 'readonly', s => s.get('main'));
export const write = d => run('doc', 'readwrite', s => s.put(d, 'main'));
// Trạng thái kết nối để riêng, không lẫn vào bản sao lưu vì có khóa đăng nhập
// Trang của con và trang ba mẹ dùng hai bản ghi khác nhau
export const readSync = key => run('doc', 'readonly', s => s.get(key));
export const writeSync = (key, o) => run('doc', 'readwrite', s => s.put(o, key));
export const getPix = id => run('pix', 'readonly', s => s.get(id));
export const putPix = (id, url) => run('pix', 'readwrite', s => s.put(url, id));
export const delPix = id => run('pix', 'readwrite', s => s.delete(id));
export const wipe = async () => { await run('doc', 'readwrite', s => s.clear()); await run('pix', 'readwrite', s => s.clear()); };

// Thu nhỏ ảnh trước khi lưu để không tốn chỗ
export const shrink = async file => {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .8);
  } finally { URL.revokeObjectURL(url); }
};
