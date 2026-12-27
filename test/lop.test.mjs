// Thử quyền của nhóm lớp. Chạy: PGLITE=... node --test test/lop.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDb } from './gia_lap.mjs';
const { db, user, as, rpc } = await makeDb();
const no = (p, m = /no_access|permission denied/) => assert.rejects(p, e => m.test(e.message) || assert.fail(e.message));
const home = async (name, label) => { const pad = await user(), ph = await user(), k = await rpc(pad, 'kid_create', { profile: { name } }); await rpc(ph, 'code_use', { c: await rpc(pad, 'code_new', { k }), who: label }); return { pad, ph, k }; };
const [A, B, X] = [await home('An', 'Mẹ'), await home('Bình', 'Ba'), await home('Lạ', 'Ba')], feed = (w, h) => rpc(w, 'class_feed', { k: h.k });
const post = (w, h, what, d) => rpc(w, 'class_post', { k: h.k, what, d }), T = { s: 'toan', n: '', t: 'Bài 5', due: '2026-12-30', min: 15 };
let code;
test('lập nhóm, mời, chờ duyệt; máy của bé không tự làm được', async () => {
  assert.equal(await feed(A.pad, A), null); await no(rpc(A.pad, 'class_new', { k: A.k, nm: '4A' })); await no(rpc(X.ph, 'class_new', { k: A.k, nm: '4A' }));
  await rpc(A.ph, 'class_new', { k: A.k, nm: ' 4A ' }); await no(rpc(A.ph, 'class_new', { k: A.k, nm: '4B' }), /in_class/); await no(rpc(A.pad, 'class_code', { k: A.k, fresh: false }));
  code = (await rpc(A.ph, 'class_code', { k: A.k, fresh: false })).code; assert.match(code, /^[A-Z2-9]{6}$/); assert.equal((await rpc(A.ph, 'class_code', { k: A.k, fresh: false })).code, code);
  await no(rpc(B.pad, 'class_join', { k: B.k, c: code })); assert.equal((await rpc(B.ph, 'class_join', { k: B.k, c: 'SAISAI' })).error, 'bad_class_code');
  assert.equal((await rpc(B.ph, 'class_join', { k: B.k, c: code.toLowerCase() })).name, '4A'); assert.deepEqual(await feed(B.ph, B), { name: '4A', active: false });
  await no(post(B.pad, B, 'task', T), /no_class/); await no(rpc(B.ph, 'class_ok', { k: B.k, m: B.k }), /no_class/); await no(rpc(A.pad, 'class_ok', { k: A.k, m: B.k }));
  assert.equal((await feed(A.pad, A)).members.length, 1); assert.equal((await feed(A.ph, A)).members.length, 2);
  await rpc(A.ph, 'class_ok', { k: A.k, m: B.k }); assert.equal((await feed(B.pad, B)).members.length, 2);
});
test('chia sẻ bài: không trùng, đếm đã nhận và đã xong, câu soạn sẵn', async () => {
  const p = await post(A.pad, A, 'task', T); assert.equal(await post(B.pad, B, 'task', { ...T, t: 'bài 5' }), p);
  await rpc(A.pad, 'class_mark', { k: A.k, p, state: 1, say: null }); await rpc(B.pad, 'class_mark', { k: B.k, p, state: 2, say: null }); await rpc(B.pad, 'class_mark', { k: B.k, p, state: null, say: 3 });
  const f = (await feed(A.pad, A)).posts[0]; assert.deepEqual([f.by, f.st, f.taken, f.done, f.say, f.mine], ['An', 1, 2, ['Bình'], [{ n: 'Bình', c: 3, me: false }], true]);
  await no(rpc(B.pad, 'class_mark', { k: B.k, p, state: null, say: 9 }), /check constraint/); await no(rpc(B.ph, 'class_mark', { k: B.k, p, state: 2, say: null }));
  for (const d of [{ ...T, t: '' }, { ...T, due: 'mai' }, { ...T, min: 'x' }, { ...T, t: 'x'.repeat(81) }, {}]) await no(post(A.pad, A, 'task', d), /bad_data/);
  await no(rpc(B.pad, 'class_unpost', { k: B.k, p }));
});
test('bảng của ba mẹ: máy của bé không đăng, không thấy', async () => {
  await no(post(A.pad, A, 'adult', { t: 'x' })); const p = await post(B.ph, B, 'adult', { t: 'Họp phụ huynh', due: '2027-01-05' });
  assert.ok(!(await feed(A.pad, A)).posts.some(x => x.kind === 'adult')); const f = (await feed(A.ph, A)).posts.find(x => x.id === p); assert.deepEqual([f.label, f.by, f.data.t], ['Ba', 'Bình', 'Họp phụ huynh']);
});
test('nhà ngoài nhóm không thấy, không đăng, không đọc bảng', async () => {
  for (const w of [X.ph, X.pad]) { await no(feed(w, A)); await no(post(w, A, 'task', T)); await no(post(w, X, 'task', T), /no_class/); }
  for (const t of ['classes', 'members', 'class_codes', 'posts', 'marks']) for (const w of [A.ph, null]) await no(as(w, `select * from public.${t}`));
  for (const w of [A.ph]) { await no(rpc(w, 'class_of', { k: A.k, adult: true })); await no(rpc(w, 'class_led', { g: A.k })); }
  await no(rpc(null, 'class_feed', { k: A.k }));
});
test('thời khóa biểu chỉ giữ bản mới nhất; giới hạn 20 bài mỗi ngày', async () => {
  const d = { tt: { '0-0': 'toan' }, times: ['07:00'], custom: [] }; await post(A.pad, A, 'tt', d); await post(B.pad, B, 'tt', d); assert.equal((await feed(A.pad, A)).posts.filter(x => x.kind === 'tt').length, 1);
  let n = 0; await assert.rejects(async () => { for (; n < 30; n++) await post(B.pad, B, 'task', { ...T, t: 'b' + n }); }, /too_many/); assert.equal(n, 18);
});
test('mời ra, đổi mã, rời nhóm, nhóm trống thì xóa', async () => {
  await rpc(X.ph, 'class_join', { k: X.k, c: code }); await no(rpc(X.ph, 'class_out', { k: X.k, m: A.k }), /no_class/); await rpc(B.ph, 'class_ok', { k: B.k, m: X.k });
  await no(rpc(X.ph, 'class_out', { k: X.k, m: B.k })); await no(rpc(X.pad, 'class_out', { k: X.k, m: X.k })); await rpc(A.ph, 'class_out', { k: A.k, m: X.k }); assert.equal(await feed(X.ph, X), null);
  const c2 = (await rpc(A.ph, 'class_code', { k: A.k, fresh: true })).code; assert.notEqual(c2, code); assert.equal((await rpc(X.ph, 'class_join', { k: X.k, c: code })).error, 'bad_class_code');
  await rpc(A.ph, 'class_out', { k: A.k, m: A.k }); let f = await feed(B.ph, B); assert.equal(f.boss, true); assert.ok(!f.posts.some(p => p.by === 'An')); assert.deepEqual(f.posts.flatMap(p => p.done), []);
  await rpc(B.pad, 'kid_delete', { k: B.k }); await rpc(X.ph, 'class_new', { k: X.k, nm: 'Z' }); await rpc(X.ph, 'class_out', { k: X.k, m: X.k });
  assert.equal((await db.query("select count(*)::int n from public.classes where name = 'Z'")).rows[0].n, 0); assert.equal((await db.query('select count(*)::int n from public.posts')).rows[0].n, 0);
});
