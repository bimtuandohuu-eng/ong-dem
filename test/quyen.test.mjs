// Thử phân quyền giữa các nhà. Chạy: PGLITE=... node --test test/quyen.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDb } from './gia_lap.mjs';
const { db, user, as, rpc } = await makeDb();
const no = (p, m) => assert.rejects(p, e => (m ?? /no_access|permission denied/).test(e.message));
const [ipad, ba, me, la, ipad2, ba2] = await Promise.all([1, 2, 3, 4, 5, 6].map(user));
const T = (id, u, o) => ({ id, kind: 'task', u, data: { id, t: 'Bài ' + id, u, ...o } });
const sync = (who, k, ch = [], after = 0, seen = []) => rpc(who, 'kid_sync', { k, prof: { name: 'Thử' }, changes: JSON.stringify(ch), after_ver: after, seen });
const kids = (who, a = {}) => rpc(who, 'my_kids', { after_ver: a });
const code = (who, k) => rpc(who, 'code_new', { k }), use = (who, c, w) => rpc(who, 'code_use', { c, who: w });
let k, k2;
test('tạo bé, đồng bộ, bản mới hơn thắng', async () => {
  k = await rpc(ipad, 'kid_create', { profile: { name: 'A' } }); k2 = await rpc(ipad2, 'kid_create', { profile: { name: 'B' } });
  let r = await sync(ipad, k, [T('1', 10), T('2', 10)]); assert.equal(r.items.length, 2);
  r = await sync(ipad, k, [T('1', 9, { t: 'cũ' }), T('2', 11, { t: 'mới' })], r.ver); assert.equal(r.items.length, 1); assert.equal(r.items[0].data.t, 'mới');
  assert.equal((await sync(ipad, k, [], r.ver)).items.length, 0);
});
test('mã: người đầu vào ngay, người sau chờ duyệt, dùng một lần, hết hạn', async () => {
  const c = await code(ipad, k); assert.match(c, /^[A-Z2-9]{6}$/);
  assert.deepEqual(await use(ba, c.toLowerCase(), 'Ba'), { kid: k, active: true }); assert.equal((await use(la, c, 'Lạ')).error, 'bad_code');
  assert.deepEqual(await use(me, await code(ipad, k), 'Mẹ'), { kid: k, active: false });
  assert.deepEqual(await kids(me), [{ id: k, pending: true }]);
  await no(rpc(me, 'guardian_ok', { k, p: me })); await no(rpc(ipad, 'guardian_ok', { k, p: me }), /wait/); await no(rpc(la, 'guardian_ok', { k, p: me }));
  await rpc(ba, 'guardian_ok', { k, p: me }); assert.equal((await kids(me))[0].items.length, 2);
  const old = await code(ipad, k); await db.query("update public.codes set expires_at = now() - interval '1 second'"); assert.equal((await use(la, old, 'x')).error, 'bad_code');
  assert.equal((await use(ipad, await code(ipad, k), 'x')).error, 'own_device');
});
test('một người lớn có hai bé; nhà khác không thấy gì', async () => {
  await use(ba, await code(ipad2, k2), 'Ba'); assert.equal((await kids(ba)).length, 2);
  await use(ba2, await code(ipad2, k2), 'Mẹ'); assert.deepEqual(await kids(la), []); assert.equal((await kids(ba2))[0].pending, true);
  for (const w of [la, ba2, ipad2]) {
    await no(sync(w, k)); await no(code(w, k)); await no(rpc(w, 'task_add', { k, s: 'toan', t: 'x', due: '2026-12-30', min: 15 })); await no(rpc(w, 'note_add', { k, what: 'nhac', tk: '1', m: '' }));
    await no(rpc(w, 'guardian_out', { k, p: ba })); await rpc(w, 'kid_delete', { k });
  }
  await no(sync(ba, k)); await rpc(ba, 'kid_delete', { k }); assert.equal((await kids(me)).length, 1);
});
test('không đọc ghi thẳng vào bảng, không gọi hàm nội bộ, khách chưa đăng nhập bị chặn', async () => {
  for (const t of ['kids', 'guardians', 'items', 'notes', 'codes', 'tries']) for (const w of [ba, la, null]) { await no(as(w, `select * from public.${t}`)); await no(as(w, `delete from public.${t}`)); }
  await no(rpc(la, 'bundle', { k, after_ver: 0 })); await no(rpc(null, 'my_kids', { after_ver: {} })); await no(rpc(null, 'kid_create', { profile: {} }));
});
test('thêm bài, nhắc không trùng giữa ba và mẹ, bé xác nhận đã thấy', async () => {
  const v = (await sync(ipad, k)).ver; await rpc(me, 'task_add', { k, s: 'toan', t: ' Bài cô giao ', due: '2026-12-30', min: 15 });
  let r = await sync(ipad, k, [], v); assert.equal(r.items.length, 1); assert.deepEqual([r.items[0].data.by, r.items[0].data.t, r.items[0].data.plan], ['Mẹ', 'Bài cô giao', null]);
  assert.equal(await rpc(ba, 'note_add', { k, what: 'nhac', tk: '1', m: 'x' }), 'ok'); assert.equal(await rpc(me, 'note_add', { k, what: 'nhac', tk: '1', m: 'x' }), 'already');
  r = await sync(ipad, k, [], v); assert.equal(r.notes.length, 1); assert.equal(r.notes[0].label, 'Ba'); assert.equal(r.notes[0].seen_at, null); assert.equal('person' in r.notes[0], false);
  r = await sync(ipad, k, [], v, [r.notes[0].id]); assert.ok(r.notes[0].seen_at);
  await no(rpc(ba, 'note_add', { k, what: 'xxx', tk: '1', m: '' }), /check constraint/); await no(rpc(ba, 'task_add', { k, s: 'toan', t: '', due: '2026-12-30', min: 15 }), /bad_data/);
});
test('đoán mã sai 10 lần thì bị chặn; mất máy cũ thì bé duyệt được sau 24 giờ', async () => {
  for (let i = 0; i < 9; i++) await use(la, 'SAISAI', 'x'); await use(la, 'SAISAI', 'x'); assert.equal((await use(la, 'SAISAI', 'x')).error, 'slow_down');
  await db.query("update public.guardians set created_at = now() - interval '25 hours' where person = $1", [ba2]); await rpc(ipad2, 'guardian_ok', { k: k2, p: ba2 }); assert.equal((await kids(ba2))[0].pending, undefined);
});
test('rời đi và xóa bé là xóa hết trên mạng', async () => {
  await rpc(me, 'guardian_out', { k, p: me }); assert.deepEqual(await kids(me), []);
  await rpc(ipad, 'kid_delete', { k }); assert.equal((await db.query('select count(*)::int n from public.items where kid = $1', [k])).rows[0].n, 0); assert.equal((await kids(ba)).length, 1);
});
