// Kết nối Supabase. Máy của bé vẫn giữ bản chính trong máy; ở đây chỉ gửi và nhận thay đổi.
// Khóa bên dưới là khóa công khai, quyền xem do các hàm trong supabase/*.sql quyết định.
import * as C from './core.js';
import * as DB from './store.js';
const HOST = 'https://trhucutenrmzaziikgpp.supabase.co', KEY = 'sb_publishable_k0foVaq36ncG8TIpHuiDug_pSnsSjB0';
// Cùng một mã nguồn cho hai trang: / là của con, /ba-me/ là của ba mẹ
export const PARENT = document.documentElement.dataset.view === 'parent', ROOT = new URL('..', import.meta.url).href, HOME = ROOT + 'ba-me/';
const SLOT = PARENT ? 'sync-bm' : 'sync';
export const blank = () => ({ auth: null, pin: null, label: '', kids: {}, watch: {}, drop: [], at: 0 });
export let S = blank();
export const load = async () => { S = { ...blank(), ...await DB.readSync(SLOT) }; if (!PARENT && S.mode === 'parent') await move(); };
// Bản 26/12/2026 để ba mẹ dùng chung trang với con: chuyển kết nối cũ sang trang ba mẹ
const move = async () => { const { mode, watch, ...kid } = S; if (!await DB.readSync('sync-bm')) await DB.writeSync('sync-bm', { ...blank(), auth: S.auth, label: S.label, watch }); S = { ...blank(), ...(Object.keys(S.kids).length ? kid : {}) }; await save(); location.replace(HOME); };
export const save = () => DB.writeSync(SLOT, structuredClone(S)).catch(() => {});

const MSG = { no_access: 'Kết nối này không còn hiệu lực.', wait: 'Cần chờ đủ 24 giờ, hoặc nhờ người đã nối đồng ý.', too_many: 'Đã đủ số lượng cho phép.', bad_class_code: 'Mã không đúng hoặc đã hết hạn. Hỏi người mời mã mới.', in_class: 'Bé đã ở trong một nhóm lớp. Rời nhóm cũ trước đã.', no_class: 'Bé không còn trong nhóm này.', bad_data: 'Thông tin chưa đúng.', bad_code: 'Mã nối không đúng hoặc đã hết hạn. Tạo mã mới trên máy của bé. Mã nhóm lớp thì nhập ở mục Nhóm lớp.', slow_down: 'Nhập sai nhiều lần quá. Thử lại sau một giờ.', own_device: 'Đây là máy của bé. Nhập mã nối trên điện thoại của ba mẹ.', offline: 'Chưa có mạng. Thử lại sau.', no_server: 'Máy có mạng nhưng chưa tới được máy chủ. Thử lại, hoặc đổi sang Wi-Fi khác.', off: 'Máy chủ chưa bật kết nối. Báo người quản trị.' };
export const explain = e => MSG[e.message] ?? 'Chưa kết nối được. Thử lại sau.';
const post = async (path, body, token) => {
  // Tự hẹn giờ thay cho AbortSignal.timeout: iPadOS 15 chưa có hàm đó
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), 15000);
  let r; try { r = await fetch(HOST + path, { method: 'POST', headers: { apikey: KEY, 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: JSON.stringify(body), signal: stop.signal }); } catch { clearTimeout(late); throw new Error(navigator.onLine === false ? 'offline' : 'no_server'); }
  const o = await r.json().catch(() => null); clearTimeout(late); if (r.ok) return o;
  const e = new Error(o?.message ?? o?.msg ?? 'http'); e.status = r.status; if (o?.code === 'PGRST202' || o?.error_code === 'anonymous_provider_disabled') e.message = 'off'; throw e;
};
let turn; // chỉ một lượt đăng nhập tại một thời điểm
const token = create => turn ??= (async () => {
  if (S.auth && S.auth.exp > Date.now() + 60000) return S.auth.token;
  if (!S.auth && !create) throw new Error('no_access');
  let o; try { o = S.auth ? await post('/auth/v1/token?grant_type=refresh_token', { refresh_token: S.auth.refresh }) : await post('/auth/v1/signup', { data: {} }); }
  catch (e) { if (S.auth && [400, 401, 403].includes(e.status)) { S.auth = null; save(); throw new Error('no_access'); } throw e; }
  S.auth = { token: o.access_token, refresh: o.refresh_token, exp: Date.now() + o.expires_in * 1000 }; await save(); return S.auth.token;
})().finally(() => turn = null);
export const rpc = async (fn, args = {}, create = false) => {
  const r = await post(`/rest/v1/rpc/${fn}`, args, await token(create)); if (r?.error) throw new Error(r.error); return r;
};

/* ---------- Máy của bé ---------- */
const KINDS = { task: 'tasks', test: 'tests', focus: 'focus' };
const profile = k => ({ name: k.name, grade: k.grade, theme: k.theme, color: k.color, limit: k.limit, tt: k.tt, times: k.times, slots: k.slots, busy: k.busy, custom: k.custom, names: k.names, story: k.story });
const strip = ({ kid, photo, feel, ...r }) => r; // ảnh và cảm nhận ở lại trong máy của bé
const one = (kid, i) => C.clean({ v: 1, kids: [kid], [KINDS[i.kind]]: [{ ...i.data, id: i.id, kid: kid.id, u: i.u }] })[KINDS[i.kind]][0];
export const state = k => k.cloud ? S.kids[k.cloud] ??= { sent: {}, ver: 0, guardians: [], notes: [], seen: [] } : null;
export const connect = async k => { if (k.cloud && !state(k).lost) return; k.cloud = await rpc('kid_create', { profile: profile(k) }, true); state(k); save(); };
export const syncKid = async (get, k) => {
  const st = state(k); let changed = false;
  for (let more = true; more;) {
    const all = Object.entries(KINDS).flatMap(([kind, n]) => get()[n].filter(r => r.kid === k.id && st.sent[r.id] !== r.u).map(r => ({ id: r.id, kind, u: r.u, data: strip(r) }))), part = all.slice(0, 200), seen = [...st.seen];
    more = all.length > part.length;
    let r; try { r = await rpc('kid_sync', { k: k.cloud, prof: profile(k), changes: part, after_ver: st.ver, seen }); } catch (e) { if (e.message === 'no_access') { st.lost = true; save(); } throw e; }
    st.lost = false; st.seen = st.seen.filter(x => !seen.includes(x)); for (const c of part) st.sent[c.id] = c.u;
    for (const i of r.items) {
      const list = get()[KINDS[i.kind]], old = list.find(x => x.id === i.id); if (old && old.u >= i.u) continue;
      const n = one(k, i); if (!n) continue; changed = true; st.sent[i.id] = i.u;
      if (old) Object.assign(old, n, i.kind === 'task' ? { photo: old.photo, feel: old.feel } : {}); else list.push(n);
    }
    const sig = JSON.stringify([st.guardians, st.notes]); st.ver = r.ver; st.guardians = r.guardians; st.notes = r.notes; if (sig !== JSON.stringify([r.guardians, r.notes])) changed = true;
  }
  changed = await syncClass(get, k, st).catch(() => false) || changed; // chưa có nhóm hay mất mạng thì vẫn dùng app bình thường
  save(); return changed;
};
// Nhóm lớp: báo bài chung nào bé đã nhận hoặc đã xong, dựa vào bài có `post` trùng mã
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const syncClass = async (get, k, st) => {
  const was = JSON.stringify(st.cls ?? null); let cls = await rpc('class_feed', { k: k.cloud }), sent = false;
  for (const p of cls?.posts ?? []) {
    if (p.kind !== 'task' && p.kind !== 'test') continue;
    const list = get()[KINDS[p.kind]].filter(r => r.kid === k.id && !r.x); let mine = list.filter(r => r.post === String(p.id));
    if (!mine.length) { const t = list.find(r => !r.post && r.s === p.data.s && r.due === p.data.due && same(p.kind === 'test' ? C.testName(r) : r.t, p.data.t)); if (t) { t.post = String(p.id); t.u = Math.max(Date.now(), t.u + 1); mine = [t]; } } // tự ghi trùng bài lớp chia sẻ
    const state = !mine.length ? 0 : p.kind === 'task' && mine.every(r => r.done) ? 2 : 1;
    if (state !== p.st) { await rpc('class_mark', { k: k.cloud, p: p.id, state, say: null }); sent = true; }
  }
  if (sent) cls = await rpc('class_feed', { k: k.cloud });
  st.cls = cls; return sent || was !== JSON.stringify(cls);
};
export const flushDrop = async () => { for (const id of [...S.drop]) { try { await rpc('kid_delete', { k: id }); } catch (e) { if (e.message !== 'no_access') throw e; } S.drop = S.drop.filter(x => x !== id); delete S.kids[id]; save(); } };

/* ---------- Mật khẩu 4 số của ba mẹ, chỉ nằm trên máy của bé ---------- */
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const hash = async (pin, salt) => { const e = new TextEncoder(), key = await crypto.subtle.importKey('raw', e.encode(pin), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode(salt), iterations: 100000 }, key, 256)); };
export const setPin = async pin => { const salt = crypto.randomUUID(); S.pin = { salt, h: await hash(pin, salt), bad: 0, till: 0 }; await save(); };
export const pinWait = () => Math.max(0, Math.ceil((S.pin.till - Date.now()) / 6e4)); // số phút còn bị khóa
// Sai 5 lần thì khóa 5 phút, sai tiếp mỗi lần khóa lâu gấp đôi, tối đa một ngày
export const checkPin = async pin => { const p = S.pin; if (pinWait()) return false; const ok = await hash(pin, p.salt) === p.h; p.bad = ok ? 0 : p.bad + 1; p.till = p.bad >= 5 ? Date.now() + Math.min(1440, 5 * 2 ** (p.bad - 5)) * 6e4 : 0; await save(); return ok; };
// Quên mật khẩu: ba mẹ đã nối bấm "Quên mật khẩu máy con" trên điện thoại để lấy mã. Máy chủ trả own_device nghĩa là mã đúng của bé trên máy này.
export const proveParent = async c => {
  try { const x = await rpc('code_use', { c, who: 'Máy của con' }); await rpc('my_kids', { after_ver: {} }).then(l => Promise.all(l.filter(k => k.id === x.kid).flatMap(k => (k.guardians ?? []).filter(g => g.me).map(g => rpc('guardian_out', { k: k.id, p: g.id }))))); }
  catch (e) { if (e.message === 'own_device') return; throw e; }
  throw new Error('bad_code'); // mã của nhà khác: đã rút ra, không tính
};

/* ---------- Máy của ba mẹ ---------- */
export const pull = async () => {
  if (!S.auth) return;
  const list = await rpc('my_kids', { after_ver: Object.fromEntries(Object.entries(S.watch).map(([id, w]) => [id, w.ver ?? 0])) }), next = {};
  for (const r of list) {
    if (r.pending) { next[r.id] = { pending: true }; continue; }
    const items = { ...S.watch[r.id]?.items }; for (const i of r.items) items[i.id] = i;
    next[r.id] = { items, ver: r.ver, profile: r.profile, guardians: r.guardians, notes: r.notes, seen: r.seen_at, cls: await rpc('class_feed', { k: r.id }).catch(() => S.watch[r.id]?.cls ?? null) };
  }
  S.watch = next; S.at = Date.now(); save();
};
// Dựng lại dữ liệu của một bé theo đúng kiểu mà core.js dùng, có lọc như khi đọc bản sao lưu
export const view = id => {
  const w = S.watch[id]; if (!w?.profile) return null;
  const by = kind => Object.values(w.items).filter(i => i.kind === kind).map(i => ({ ...i.data, id: i.id, kid: id, u: i.u }));
  const D = C.clean({ v: 1, kids: [{ ...w.profile, id }], tasks: by('task'), tests: by('test'), focus: by('focus') }); return D.kids[0] ? { D, k: D.kids[0], w } : null;
};

/* ---------- Mã QR ---------- */
export const link = code => `${HOME}#noi=${code}`;
export const classLink = code => `${HOME}#lop=${code}`;
export const readCode = s => /^[A-Z2-9]{6}$/.exec((/#(?:noi|lop)=(\w+)/.exec(s)?.[1] ?? s).trim().toUpperCase())?.[0] ?? '';
export const qr = async text => { const { default: make } = await import('../vendor/qrcode.js'), q = make(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 12, scalable: true }); };
export const scanner = async (video, found) => {
  if (!window.jsQR) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = ROOT + 'vendor/jsqr.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  video.srcObject = stream; await video.play().catch(() => {});
  const t = setInterval(() => {
    if (!video.isConnected) return stop(); if (!video.videoWidth) return;
    const k = Math.min(1, 640 / video.videoWidth); c.width = video.videoWidth * k; c.height = video.videoHeight * k; x.drawImage(video, 0, 0, c.width, c.height);
    const hit = window.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height), code = hit && readCode(hit.data); if (code) { stop(); found(code); }
  }, 250);
  const stop = () => { clearInterval(t); stream.getTracks().forEach(s => s.stop()); }; return stop;
};
