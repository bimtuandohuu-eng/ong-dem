import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../app/js/core.js';

const TODAY = '2026-12-24'; // thứ Năm
const at = t => new Date(`${TODAY}T${t}:00`);
const setup = () => {
  const D = C.blank(), k = C.newKid('Bống', 4, 'gar');
  D.kids.push(k); D.cur = k.id;
  k.tt = { '3-0': 'toan', '3-1': 'tv', '4-0': 'toan', '4-1': 'anh', '0-0': 'kh' };
  return { D, k };
};
const add = (D, k, f) => { const t = C.makeTasks(k.id, { s: 'toan', t: 'Bài 1', due: '2026-12-25', min: 30, ...f }); D.tasks.push(...t); return t[0]; };

test('ngày: thứ, đầu tuần, qua năm', () => {
  assert.equal(C.dow(TODAY), 3); assert.equal(C.monday(TODAY), '2026-12-21');
  assert.equal(C.addDays('2026-12-31', 1), '2027-01-01'); assert.equal(C.diff(TODAY, '2027-01-01'), 8);
  assert.equal(C.dow('2026-12-27'), 6); assert.equal(C.monday('2026-12-27'), '2026-12-21');
});
test('lời nói về hạn nộp', () => {
  assert.equal(C.dueText('2026-12-25', TODAY), 'Nộp ngày mai');
  assert.equal(C.dueText('2026-12-28', TODAY), 'Nộp Thứ Hai tuần sau');
  assert.equal(C.dueText('2026-12-20', TODAY), 'Quá hạn từ 20/12');
  assert.equal(C.dueText('2027-01-05', TODAY), 'Nộp Thứ Ba 5/1');
});
test('hạn nộp theo tiết kế tiếp', () => {
  const { k } = setup();
  assert.equal(C.nextLesson(k, 'toan', TODAY), '2026-12-25');
  assert.equal(C.nextLesson(k, 'tv', TODAY), '2026-12-31');
  assert.equal(C.nextLesson(k, 'nhac', TODAY), '2026-12-25');
  assert.equal(C.nextSchoolDay(k, '2026-12-25'), '2026-12-28');
});
test('không xếp giờ sau hạn nộp, trừ khi đã trễ', () => {
  const t = { due: '2026-12-25' };
  assert.ok(C.canPlan(t, TODAY, TODAY)); assert.ok(!C.canPlan(t, '2026-12-25', TODAY)); assert.ok(!C.canPlan(t, '2026-12-23', TODAY));
  assert.ok(C.canPlan({ due: '2026-12-20' }, '2026-12-26', TODAY));
});
test('bài dài được chia phần', () => {
  const p = C.makeTasks('k', { s: 'toan', t: 'Đề cương ', due: TODAY, min: 60 });
  assert.deepEqual(p.map(x => [x.t, x.min]), [['Đề cương, phần 1', 30], ['Đề cương, phần 2', 30]]);
  assert.equal(C.makeTasks('k', { s: 'toan', t: 'A', due: TODAY, min: 30 }).length, 1);
});
test('bài lỡ giờ trở về chưa xếp', () => {
  const { D, k } = setup(), t = add(D, k); t.plan = { d: '2026-12-23', s: '19:00' };
  assert.equal(C.planOf(t, TODAY), null); assert.equal(C.stage(t, TODAY), 0);
  t.done = 'x'; assert.equal(C.stage(t, TODAY), 3);
});
test('bây giờ em làm gì', () => {
  const { D, k } = setup(), a = t => C.nextAction(D, k, at(t)).k;
  assert.equal(C.nextAction(D, C.newKid('A', 7, 'spa'), at('08:00')).k, 'setup');
  assert.equal(a('07:00'), 'free');
  assert.equal(C.schoolEnd(k, TODAY), '08:45'); assert.equal(a('16:00'), 'capture');
  k.cap = TODAY; assert.equal(a('16:00'), 'free'); assert.equal(a('18:00'), 'bag');
  const t = add(D, k); assert.equal(a('16:00'), 'plan');
  t.plan = { d: TODAY, s: '19:00' }; assert.equal(a('16:00'), 'do'); assert.equal(C.nextAction(D, k, at('16:00')).late, false);
  assert.equal(C.nextAction(D, k, at('19:05')).late, true);
  t.done = 'x'; assert.equal(a('19:05'), 'bag');
  k.bag = { d: '2026-12-25', got: ['toan', 'anh'] }; assert.equal(a('19:05'), 'free');
  add(D, k, { due: '2026-12-31' }); assert.equal(a('19:05'), 'planLater');
});
test('hũ mật trừ đi khi mở thẻ', () => {
  const { D, k } = setup(); D.focus.push({ kid: k.id, day: TODAY, min: 70 });
  assert.equal(C.jar(D, k), 70); k.cards.gar.push(1); assert.equal(C.jar(D, k), 10); assert.equal(C.minutes(D, k, TODAY), 70);
});
test('sao lưu rồi khôi phục giữ nguyên dữ liệu', () => {
  const { D, k } = setup(); add(D, k, { link: 'https://example.com/a' }).plan = { d: TODAY, s: '19:00' };
  k.busy = { '3-17:00': 'Học bơi' }; k.custom = [{ id: 'c_1', n: 'STEM' }]; k.tt['1-1'] = 'c_1';
  const back = C.clean(JSON.parse(JSON.stringify(D)));
  assert.deepEqual(back, JSON.parse(JSON.stringify(D)));
});
test('bản sao lưu lạ bị từ chối hoặc lọc', () => {
  assert.throws(() => C.clean({ a: 1 })); assert.throws(() => C.clean(null));
  const { D, k } = setup(); add(D, k, { link: 'javascript:alert(1)' }); D.tasks.push({ id: 'z', kid: 'nobody', t: 'x', due: TODAY });
  k.tt['0-1'] = '"><img>'; const c = C.clean(JSON.parse(JSON.stringify(D)));
  assert.equal(c.tasks.length, 1); assert.equal(c.tasks[0].link, ''); assert.equal(c.kids[0].tt['0-1'], undefined);
});

test('lịch mẫu đủ số tiết theo chương trình', () => {
  const count = g => Object.values(C.sample(g).tt).reduce((a, s) => ({ ...a, [s]: (a[s] || 0) + 1 }), {});
  assert.deepEqual(count(4), { hd: 3, toan: 5, tv: 7, anh: 4, kh: 2, sd: 2, td: 2, tin: 1, nhac: 1, dd: 1, mt: 1, cn: 1 });
  assert.deepEqual(count(6), { hd: 3, toan: 4, van: 4, anh: 3, khtn: 4, sd: 3, tin: 1, td: 2, cd: 1, nhac: 1, mt: 1, cn: 1, c_gddp: 1 });
});

/* ---------- Môn, kiểm tra, quét, hành trình ---------- */
const R = await import('../app/js/scan.js'), X = await import('../app/js/story.js');
test('đổi tên môn áp dụng mọi nơi và giữ được qua sao lưu', () => {
  const k = C.newKid('A', 4, 'gar'); k.names.tv = 'Văn cô Lan'; k.names.xx = 'rác'; k.story.gar = [1, 0, 7];
  const D = C.blank(); D.kids = [k]; D.cur = k.id; D.tests = [{ ...C.newTest(k.id, { s: 'tv', t: 'Bài 1', kd: 'gk', due: '2026-12-01', note: 'x'.repeat(900) }), lv: 'tot', score: 8.5, learn: 'Đọc kĩ' }, { ...C.newTest(k.id, { s: 'toan', due: '2026-12-02' }), lv: 'zz', score: 99 }];
  const o = C.clean(JSON.parse(JSON.stringify(D))), q = o.kids[0];
  assert.equal(C.subject(q, 'tv')[0], 'Văn cô Lan'); assert.equal(q.names.xx, undefined); assert.deepEqual(q.story, { gar: [1, 0, 0], spa: [] });
  assert.equal(C.testName(o.tests[0]), 'Giữa kì, Bài 1'); assert.equal(o.tests[0].note.length, 700); assert.equal(o.tests[0].score, 8.5); assert.equal(o.tests[1].lv, ''); assert.equal(o.tests[1].score, null);
  const old = C.clean({ v: 1, kids: [{ id: 'a', name: 'Cũ', grade: 6 }], tests: [{ id: 't', kid: 'a', s: 'toan', due: '2026-12-02' }] }); assert.deepEqual(old.kids[0].story, { gar: [], spa: [] }); assert.equal(old.tests[0].lv, '');
});
test('tách chữ quét thành bài và lịch kiểm tra', () => {
  const k = C.newKid('A', 6, 'gar'), d = '2026-12-28'; // thứ Hai
  const a = R.readItems('TRƯỜNG THCS ABC\nLịch kiểm tra cuối kì 1\nToán: thứ Tư 6/1/2027\nNgữ văn - ngày 7 tháng 1\nTiếng Anh: 8/1\nPhụ huynh kí tên', k, d);
  assert.deepEqual(a.map(x => [x.kind, x.s, x.due]), [['test', 'toan', '2027-01-06'], ['test', 'van', '2027-01-07'], ['test', 'anh', '2027-01-08']]);
  const b = R.readItems('Bài tập về nhà\n1. Toán: Làm bài 3/4 trang 52, nộp thứ Năm\nNgữ văn:\n- Soạn bài Thạch Sanh\n- Học thuộc ghi nhớ trang 20\nKiểm tra 15 phút Tiếng Anh ngày mai', k, d);
  assert.deepEqual(b.map(x => [x.kind, x.s, x.t]), [['task', 'toan', 'Làm bài 3/4 trang 52'], ['task', 'van', 'Soạn bài Thạch Sanh'], ['task', 'van', 'Học thuộc ghi nhớ trang 20'], ['test', 'anh', b[3].t]]);
  assert.equal(b[0].due, '2026-12-31'); assert.equal(b[3].due, '2026-12-29'); assert.equal(b[3].kd, 'p15');
  assert.equal(R.findDate('32/13', d), null); assert.equal(R.findDate('bài 5/6', d), null); assert.equal(R.findDate('nộp 30/12', d).d, '2026-12-30');
  assert.equal(R.readItems('', k, d).length, 0);
});
test('điểm hành trình: thưởng việc học, có giới hạn, kết quả kém không bị trừ', () => {
  const k = C.newKid('A', 4, 'gar'), D = C.blank(), d = '2026-12-28', at = d + 'T12:00:00'; D.kids = [k];
  const mk = (due, plan) => ({ ...C.newTask(k.id, { s: 'toan', t: 'x', due, min: 15 }), done: new Date(at).toISOString(), plan });
  assert.equal(X.taskGain(mk(d, { d, s: '19:00' })), 20); assert.equal(X.taskGain(mk('2026-12-20', null)), 10);
  D.tasks = Array.from({ length: 9 }, () => mk(d, null)); assert.equal(X.points(D, k, d).task, 60);
  D.focus = [{ id: 'f', kid: k.id, day: d, min: 500, u: 1 }]; assert.equal(X.points(D, k, d).foc, 12);
  const t1 = { ...C.newTest(k.id, { s: 'toan', due: '2026-12-01' }), lv: 'chua', score: 4 }, t2 = { ...C.newTest(k.id, { s: 'toan', due: '2026-12-20' }), lv: 'chua', score: 6, learn: 'a' };
  const sum = a => a.reduce((n, x) => n + x[1], 0); assert.equal(sum(X.testGain(t1, [t1, t2])), 15); assert.equal(sum(X.testGain(t2, [t1, t2])), 40);
  D.tests = [t1, t2]; assert.equal(X.points(D, k, d).total, 60 + 12 + 55);
});
test('chương mở theo thứ tự, lựa chọn hiện ở chương sau', () => {
  const k = C.newKid('Bin', 4, 'spa'); let r = X.road(k, 0); assert.equal(r.ready, true); k.story.spa.push(1); r = X.road(k, 59); assert.equal(r.ready, false); assert.equal(r.need, 1); assert.equal(X.road(k, 60).ready, true);
  assert.equal(X.chapter(k, 1).text[0], X.STORY.spa.list[0].pick[1][1]); assert.ok(X.chapter(k, 0).text.join(' ').includes('Bin'));
  k.story.spa = Array(10).fill(0); assert.equal(X.road(k, 0).end, true);
  for (const s of Object.values(X.STORY)) { assert.equal(s.list.length, 10); s.list.forEach((c, i) => { for (const p of c.pick ?? []) assert.equal(p.length, 2); assert.equal(!!c.pick, i < 9); }); }
});
