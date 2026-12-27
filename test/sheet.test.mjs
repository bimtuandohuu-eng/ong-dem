// Thử bản chép Google Sheet: khóa đọc trên máy chủ giả, và mã trong sheet/Code.js với một Sheet giả. Chạy: PGLITE=... node --test test/sheet.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { makeDb } from './gia_lap.mjs';
import { SUB } from '../app/js/core.js';
const { db, user, rpc } = await makeDb();
const key = (await db.query('select public.sheet_key_new() k')).rows[0].k, ipad = await user();
const T = (n, o) => ({ id: 't' + n, kind: 'task', u: n, data: { s: 'toan', t: 'Bài ' + n, due: '2026-12-30', min: 15, x: 0, ...o } });
const k = await rpc(ipad, 'kid_create', { profile: { name: 'An', grade: 4, limit: 60, custom: [{ id: 'c_1', n: '=Võ' }] } });
const push = ch => rpc(ipad, 'kid_sync', { k, prof: { name: 'An', grade: 4, limit: 60, custom: [{ id: 'c_1', n: '=Võ' }] }, changes: JSON.stringify(ch), after_ver: 0, seen: [] });
await push([T(1, { t: '=IMPORTXML("http://x")', due: '2020-01-01' }), T(2, { done: '2026-12-26T10:00:00Z' }), T(3, { x: 1 }), T(4, { s: 'c_1', plan: { d: '2026-12-29', s: '17:00' }, by: 'Mẹ' }), { id: 'f', kind: 'focus', u: 1, data: { task: 't2', day: '2026-12-26', min: 25 } }, { id: 'e', kind: 'test', u: 1, data: { s: 'van', t: '', due: '2026-12-31' } }]);

const makeSheet = () => {
  const tabs = {}, props = {}, calls = [], triggers = [];
  const tab = n => { const g = []; const tr = { g, getLastRow: () => g.length, max: 1000, getMaxRows: () => tr.max, insertRowsAfter: (_, n) => { tr.max += n; }, setFrozenRows() {}, hideSheet() { tr.hidden = true; }, setColumnWidths() {}, setColumnWidth() {}, appendRow: r => g.push(r), insertRowAfter: n => g.splice(n, 0, []), deleteRows: (a, n) => g.splice(a - 1, n),
    getRange: (r, c, h) => ({ setValues(v) { assert.ok(r - 1 + h <= tr.max, 'ngoài trang'); v.forEach((x, i) => { g[r - 1 + i] = [...x]; }); return this; }, clearContent() { g.splice(r - 1, h); return this; }, setNumberFormat() { return this; }, setFontWeight() { return this; }, setBackground() { return this; } }) }; return tabs[n] = tr; };
  const ss = { getSheetByName: n => tabs[n] ?? null, insertSheet: tab, tz: 'America/Los_Angeles', getSpreadsheetTimeZone: () => ss.tz, setSpreadsheetTimeZone: z => { ss.tz = z; } }, world = { status: 200 };
  const ctx = vm.createContext({ console, SpreadsheetApp: { getActive: () => ss }, LockService: { getDocumentLock: () => ({ tryLock: () => true, releaseLock() {} }) }, PropertiesService: { getScriptProperties: () => ({ getProperty: n => props[n], setProperty: (n, v) => { props[n] = v; } }) },
    UrlFetchApp: { fetch: (u, o) => { calls.push(o); const a = JSON.parse(o.payload); return { getResponseCode: () => world.status, getContentText: () => world.status === 200 ? JSON.stringify(world.reply(a)) : world.text ?? '' }; } } });
  vm.runInContext(readFileSync(new URL('../sheet/Code.js', import.meta.url), 'utf8') + ';this.X = { chep, MON };', ctx); return { ss, tabs, props, calls, world, X: ctx.X };
};
test('khóa: sai thì bị chặn, khách không tạo được khóa, tạo mới thì khóa cũ hết hiệu lực', async () => {
  await assert.rejects(rpc(null, 'sheet_export', { key: 'x', after_ver: 0 }), /bad_key/); await assert.rejects(rpc(ipad, 'sheet_export', { key: null, after_ver: 0 }), /bad_key/);
  for (const w of [null, ipad]) await assert.rejects(rpc(w, 'sheet_key_new', {}), /permission denied/);
  assert.equal((await rpc(null, 'sheet_export', { key, after_ver: 0 })).items.length, 6);
});
test('chép đúng, chặn công thức, bỏ bài đã xóa, giữ bản cũ khi máy chủ trống hoặc lỗi', async () => {
  const all = await rpc(null, 'sheet_export', { key, after_ver: 0 }), S = makeSheet(); S.props.KHOA = key; S.world.reply = () => all;
  assert.match(S.X.chep(false), /1 bé, 3 bài tập, 1 bài kiểm tra/); assert.equal(S.ss.tz, 'Asia/Ho_Chi_Minh');
  const b = S.tabs['Bài tập'].g; assert.equal(b.length, 4); const f = n => b.find(r => String(r[2]).includes(n));
  assert.equal(f('IMPORTXML')[2], '\'=IMPORTXML("http://x")'); assert.equal(f('IMPORTXML')[8], 'Quá hạn'); assert.equal(f('Bài 2')[8], 'Xong'); assert.deepEqual([f('Bài 4')[1], f('Bài 4')[8], f('Bài 4')[9]], ["'=Võ", 'Đã xếp giờ', 'Mẹ']);
  for (const t of Object.values(S.tabs)) for (const r of t.g) for (const c of r) assert.ok(!/^[=+@]/.test(String(c)), String(c));
  assert.equal(S.tabs['Tập trung'].g[1][3], 'Bài 2'); assert.equal(S.tabs['Gốc'].hidden, true); assert.equal(S.tabs['Gốc'].g.length, 8);
  S.world.reply = () => ({ kids: [], items: [] }); assert.match(S.X.chep(false), /giữ nguyên/); assert.equal(b.length, 4);
  S.world.status = 500; assert.throws(() => S.X.chep(false), /lỗi 500/); assert.equal(b.length, 4);
  S.world.status = 400; S.world.text = '{"message":"bad_key"}'; assert.throws(() => S.X.chep(false), /Khóa không đúng/);
  S.world.status = 200; S.X.chep(true); assert.equal(b.length, 1); assert.equal(S.tabs['Gốc'].g.length, 1);
});
test('nhiều hơn 3000 bản ghi thì tải nhiều lượt, đủ và không trùng', async () => {
  for (let a = 0; a < 13; a++) await push(Array.from({ length: 250 }, (_, i) => T(100 + a * 250 + i)));
  const pages = {}; for (let v = 0; ;) { const p = pages[v] = await rpc(null, 'sheet_export', { key, after_ver: v }); if (p.items.length < 3000) break; v = p.items.at(-1).ver; }
  const S = makeSheet(); S.props.KHOA = key; S.world.reply = a => pages[a.after_ver]; assert.match(S.X.chep(false), /1 bé, 3253 bài tập/); assert.equal(S.calls.length, 2); assert.equal(new Set(S.tabs['Gốc'].g.map(r => r[2])).size, 3258);
});
test('tên môn giống trong app', () => assert.deepEqual({ ...makeSheet().X.MON }, Object.fromEntries(Object.entries(SUB).map(([a, b]) => [a, b[0]]))));
