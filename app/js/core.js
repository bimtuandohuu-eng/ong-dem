// Dữ liệu và quy tắc của app. Không đụng tới màn hình, nên chạy kiểm tra được bằng Node.

export const SUB = {
  toan: ['Toán', '#ff7474', 'num'], tv: ['Tiếng Việt', '#f5b82e', 'book'], van: ['Ngữ văn', '#f5b82e', 'book'],
  anh: ['Tiếng Anh', '#69b7ee', 'abc'], kh: ['Khoa học', '#84d271', 'lab'], khtn: ['KHTN', '#84d271', 'lab'],
  sd: ['Sử và Địa', '#f0935a', 'map'], dd: ['Đạo đức', '#e79ab8', 'heart'], cd: ['GDCD', '#e79ab8', 'heart'],
  tin: ['Tin học', '#a994f2', 'pc'], cn: ['Công nghệ', '#a994f2', 'pc'], nhac: ['Âm nhạc', '#55d0bc', 'note'],
  mt: ['Mĩ thuật', '#55d0bc', 'art'], td: ['Thể dục', '#e4d95f', 'ball'], hd: ['Trải nghiệm', '#e79ab8', 'hand'],
};
const PRIMARY = ['toan', 'tv', 'anh', 'kh', 'sd', 'dd', 'tin', 'cn', 'nhac', 'mt', 'td', 'hd'];
const MIDDLE = ['toan', 'van', 'anh', 'khtn', 'sd', 'cd', 'tin', 'cn', 'nhac', 'mt', 'td', 'hd'];

export const DAY = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
export const FULL = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
export const JAR = 60;

/* ---------- Ngày giờ: luôn là ngày địa phương dạng YYYY-MM-DD ---------- */
const p2 = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const hm = d => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const dow = s => (parse(s).getDay() + 6) % 7;
export const monday = s => addDays(s, -dow(s));
export const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const short = s => { const d = parse(s); return `${d.getDate()}/${d.getMonth() + 1}`; };
export const longDay = s => { const d = parse(s); return `${FULL[dow(s)]}, ${d.getDate()} tháng ${d.getMonth() + 1}`; };
export const addMin = (t, n) => { const [h, m] = t.split(':').map(Number), x = Math.min(1439, h * 60 + m + n); return `${p2(x / 60 | 0)}:${p2(x % 60)}`; };
export const dayName = (d, today) => {
  const n = diff(today, d);
  if (n === 0) return 'hôm nay';
  if (n === 1) return 'ngày mai';
  if (monday(d) === monday(today)) return FULL[dow(d)];
  if (monday(d) === addDays(monday(today), 7)) return `${FULL[dow(d)]} tuần sau`;
  return `${FULL[dow(d)]} ${short(d)}`;
};
export const dueText = (d, today) => diff(today, d) < 0 ? `Quá hạn từ ${short(d)}` : `Nộp ${dayName(d, today)}`;

/* ---------- Tạo mới ---------- */
export const uid = () => globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
export const blank = () => ({ v: 1, cur: null, kids: [], tasks: [], tests: [], focus: [], run: null });
// Màu của từng bé: [tên, màu chính]. Các sắc đậm nhạt đi kèm nằm trong app.css
export const COLORS = { do: ['Đỏ lửa', '#d91e30'], xanh: ['Xanh thép', '#1f6fe0'], hong: ['Hồng tím', '#cf2a86'], la: ['Xanh rừng', '#17804a'] };
export const newKid = (name, grade, theme, color = 'do') => ({
  id: uid(), name, grade, theme, color, limit: grade < 6 ? 60 : 90,
  times: grade < 6 ? ['07:30', '08:10', '09:10', '09:50', '14:00', '14:40', '15:30'] : ['07:00', '07:50', '08:50', '09:40', '10:30'],
  slots: ['17:00', '17:30', '19:00', '19:30', '20:00', '20:30'],
  tt: {}, busy: {}, custom: [], names: {}, story: { gar: [], spa: [] }, cards: { gar: [], spa: [] }, cap: '', bag: { d: '', got: [] }, photo: '', u: Date.now(),
});
export const newTask = (kid, f, t = f.t, min = f.min) => ({
  id: uid(), kid, s: f.s, t: t.trim(), due: f.due, min, plan: null, done: null, foc: false, feel: '',
  link: f.link || '', photo: f.photo || '', note: f.note || '', made: f.made || '', by: '', post: '', u: Date.now(), x: 0,
});
// Bài dài được chia thành các phần tối đa 30 phút
export const makeTasks = (kid, f) => {
  const n = Math.ceil(f.min / 30);
  return n < 2 ? [newTask(kid, f)] : Array.from({ length: n }, (_, i) => newTask(kid, f, `${f.t.trim()}, phần ${i + 1}`, Math.round(f.min / n)));
};
export const reviewTasks = (kid, test, name, made) =>
  [1, 2, 3].map(i => newTask(kid.id, { s: test.s, t: `Ôn ${name}, buổi ${i}`, due: test.due, min: 30, made }));

/* ---------- Thời khóa biểu mẫu: đủ số tiết mỗi môn theo Chương trình GDPT 2018, thứ tự tiết là tự xếp ---------- */
const SAMPLE = {
  4: ['hd toan tv tv anh kh', 'toan tv anh sd td tin', 'tv toan anh nhac kh dd', 'toan tv tv mt sd hd', 'tv toan anh td cn hd'],
  6: ['hd toan van van anh', 'khtn khtn toan sd tin', 'van van anh td cd', 'toan khtn khtn sd nhac', 'anh toan sd td mt', 'cn c_gddp hd hd'],
};
export const sample = grade => ({
  tt: Object.fromEntries(SAMPLE[grade < 6 ? 4 : 6].flatMap((day, d) => day.split(' ').map((s, i) => [`${d}-${i}`, s]))),
  custom: grade < 6 ? [] : [{ id: 'c_gddp', n: 'GD địa phương' }],
});
export const useSample = kid => {
  const m = sample(kid.grade), n = Math.max(...Object.keys(m.tt).map(c => +c.split('-')[1])) + 1;
  while (kid.times.length < n) kid.times.push(addMin(kid.times.at(-1), 50));
  kid.tt = m.tt; for (const c of m.custom) if (!kid.custom.some(x => x.id === c.id)) kid.custom.push(c);
};

/* ---------- Tra cứu ---------- */
export const subjects = kid => [...(kid.grade < 6 ? PRIMARY : MIDDLE), ...kid.custom.map(c => c.id)];
// Bé đổi được tên môn có sẵn; màu và hình vẫn giữ nguyên
export const subject = (kid, id) => SUB[id] ? [kid.names?.[id] ?? SUB[id][0], SUB[id][1], SUB[id][2]] : [kid.custom.find(c => c.id === id)?.n ?? 'Môn khác', '#c4b8c6', 'star'];
export const lessons = (kid, d) => kid.times.map((_, i) => kid.tt[`${dow(d)}-${i}`]).filter(Boolean);
export const hasTT = kid => Object.keys(kid.tt).length > 0;
export const nextLesson = (kid, s, today) => {
  for (let i = 1; i <= 14; i++) { const d = addDays(today, i); if (lessons(kid, d).includes(s)) return d; }
  return addDays(today, 1);
};
export const nextSchoolDay = (kid, today) => {
  for (let i = 1; i <= 7; i++) { const d = addDays(today, i); if (lessons(kid, d).length) return d; }
  return null;
};
export const schoolEnd = (kid, d) => {
  const i = kid.times.findLastIndex((_, i) => kid.tt[`${dow(d)}-${i}`]);
  return i < 0 ? null : addMin(kid.times[i], kid.grade < 6 ? 35 : 45);
};
export const tasksOf = (D, kid) => D.tasks.filter(t => t.kid === kid.id && !t.x);
export const testsOf = (D, kid, today) => D.tests.filter(t => t.kid === kid.id && !t.x && t.due >= today && !t.lv).sort((a, b) => a.due.localeCompare(b.due));
export const TK = { p15: '15 phút', t1: '1 tiết', gk: 'Giữa kì', ck: 'Cuối kì' };
export const LV = { tot: 'Tốt', on: 'Ổn', chua: 'Chưa như ý' };
export const testName = e => [TK[e.kd], e.t].filter(Boolean).join(', ');
export const pastTests = (D, kid, today) => D.tests.filter(t => t.kid === kid.id && !t.x && (t.due < today || t.lv)).sort((a, b) => b.due.localeCompare(a.due));
export const newTest = (kid, f) => ({ id: uid(), kid, s: f.s, t: (f.t || '').trim(), kd: f.kd || '', note: f.note || '', due: f.due, split: false, lv: '', score: null, learn: '', post: f.post || '', u: Date.now(), x: 0 });
// Bài lỡ giờ (đã qua ngày xếp mà chưa xong) được coi như chưa xếp, để bé xếp lại
export const planOf = (t, today) => t.plan && (t.done || t.plan.d >= today) ? t.plan : null;
export const canPlan = (t, d, today) => d >= today && (t.due <= today || d < t.due);
export const load = (tasks, d) => tasks.filter(t => t.plan?.d === d).reduce((a, t) => a + t.min, 0);
export const minutes = (D, kid, d) => D.focus.filter(f => f.kid === kid.id && f.day === d).reduce((a, f) => a + f.min, 0);
export const jar = (D, kid) => D.focus.filter(f => f.kid === kid.id).reduce((a, f) => a + f.min, 0) - JAR * (kid.cards.gar.length + kid.cards.spa.length);
// 1 = mầm (đã xếp giờ), 2 = nụ (chỉ tích xong), 3 = nở (xong và có kế hoạch hoặc có giờ tập trung)
export const stage = (t, today) => t.done ? (t.plan || t.foc ? 3 : 2) : planOf(t, today) ? 1 : 0;
export const sortTasks = a => [...a].sort((x, y) => !!x.done - !!y.done || (x.done ? y.done.localeCompare(x.done) : x.due.localeCompare(y.due) || x.min - y.min));

/* ---------- Bây giờ làm gì? ---------- */
export const nextAction = (D, kid, now) => {
  const today = iso(now), t = hm(now), open = tasksOf(D, kid).filter(x => !x.done);
  if (D.run) return { k: 'run' };
  if (!hasTT(kid)) return { k: 'setup' };
  const mine = open.filter(x => planOf(x, today)?.d === today).sort((a, b) => a.plan.s.localeCompare(b.plan.s));
  const due = mine.find(x => x.plan.s <= t);
  if (due) return { k: 'do', task: due, late: true };
  const end = schoolEnd(kid, today);
  if (end && t >= end && kid.cap !== today) return { k: 'capture' };
  const risk = open.filter(x => !planOf(x, today) && x.due <= addDays(today, 1));
  if (risk.length) return { k: 'plan', n: risk.length };
  if (mine.length) return { k: 'do', task: mine[0], late: false };
  const next = nextSchoolDay(kid, today);
  if (t >= '17:00' && next === addDays(today, 1)) {
    const need = new Set(lessons(kid, next)), got = kid.bag.d === next ? kid.bag.got : [];
    if ([...need].some(s => !got.includes(s))) return { k: 'bag' };
  }
  const free = open.filter(x => !planOf(x, today));
  return free.length ? { k: 'planLater', n: free.length } : { k: 'free' };
};

/* ---------- Đọc bản sao lưu: chỉ nhận đúng kiểu dữ liệu mong đợi ---------- */
const S = (v, n = 200) => typeof v === 'string' ? v.slice(0, n) : '';
const DATE = v => /^\d{4}-\d\d-\d\d$/.test(v) ? v : '', TIME = v => /^\d\d:\d\d$/.test(v) ? v : '';
const N = (v, a, b, d) => Number.isFinite(v) ? Math.min(b, Math.max(a, Math.round(v))) : d;
const POST = v => /^\d{1,15}$/.test(v) ? String(v) : ''; // mã bài trong nhóm lớp
const A = v => Array.isArray(v) ? v : [];
export const safeLink = v => { try { const u = new URL(v); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; } };
const pick = v => A(v).slice(0, 10).map(x => x === 1 ? 1 : 0);
const map = (o, key, val) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k]) => key.test(k)).map(([k, v]) => [k, S(v, 60)]).filter(([, v]) => val(v)));
export const clean = o => {
  if (!o || o.v !== 1 || !Array.isArray(o.kids)) throw new Error('Tệp này không phải bản sao lưu của Ong Đêm.');
  const D = blank();
  D.kids = o.kids.filter(k => S(k?.id) && S(k?.name)).map(k => {
    const b = newKid(S(k.name, 20), N(k.grade, 1, 9, 4), k.theme === 'spa' ? 'spa' : 'gar', Object.hasOwn(COLORS, k.color) ? k.color : 'do'), times = A(k.times).filter(TIME), slots = A(k.slots).filter(TIME);
    const custom = A(k.custom).filter(c => /^c_[\w-]+$/.test(c?.id) && S(c.n)).map(c => ({ id: c.id, n: S(c.n, 20) }));
    const known = s => s in SUB || custom.some(c => c.id === s), card = v => A(v).filter(i => Number.isInteger(i) && i >= 0 && i < 6);
    return { ...b, id: S(k.id, 60), limit: N(k.limit, 30, 180, b.limit), times: times.length ? times : b.times, slots: slots.length ? slots : b.slots, custom,
      tt: map(k.tt, /^[0-6]-\d{1,2}$/, known), busy: map(k.busy, /^[0-6]-\d\d:\d\d$/, Boolean), names: Object.fromEntries(Object.entries(map(k.names, /^[a-z]+$/, Boolean)).filter(([s]) => Object.hasOwn(SUB, s)).map(([s, v]) => [s, v.slice(0, 20)])), story: { gar: pick(k.story?.gar), spa: pick(k.story?.spa) }, cards: { gar: card(k.cards?.gar), spa: card(k.cards?.spa) },
      cap: DATE(k.cap), bag: { d: DATE(k.bag?.d), got: A(k.bag?.got).map(x => S(x, 60)) }, photo: S(k.photo, 60), u: N(k.u, 0, 9e15, 0), ...(/^[0-9a-f-]{36}$/.test(k.cloud) && { cloud: k.cloud }) };
  });
  const own = r => D.kids.some(k => k.id === r?.kid) && S(r.id);
  D.tasks = A(o.tasks).filter(t => own(t) && S(t.t) && DATE(t.due)).map(t => ({ id: S(t.id, 60), kid: t.kid, s: S(t.s, 60), t: S(t.t, 80), due: t.due, min: N(t.min, 5, 60, 15),
    plan: DATE(t.plan?.d) && TIME(t.plan?.s) ? { d: t.plan.d, s: t.plan.s } : null, done: S(t.done, 30) || null, foc: !!t.foc, feel: ['de', 'vua', 'kho'].includes(t.feel) ? t.feel : '',
    link: safeLink(t.link), photo: S(t.photo, 60), note: S(t.note, 700), made: DATE(t.made), by: S(t.by, 20), post: POST(t.post), u: N(t.u, 0, 9e15, 0), x: t.x ? 1 : 0 }));
  D.tests = A(o.tests).filter(t => own(t) && DATE(t.due)).map(t => ({ id: S(t.id, 60), kid: t.kid, s: S(t.s, 60), t: S(t.t, 60), kd: Object.hasOwn(TK, t.kd) ? t.kd : '', note: S(t.note, 700), due: t.due, split: !!t.split, lv: Object.hasOwn(LV, t.lv) ? t.lv : '', score: Number.isFinite(t.score) && t.score >= 0 && t.score <= 10 ? Math.round(t.score * 100) / 100 : null, learn: S(t.learn, 120), post: POST(t.post), u: N(t.u, 0, 9e15, 0), x: t.x ? 1 : 0 }));
  D.focus = A(o.focus).filter(f => own(f) && DATE(f.day)).map(f => ({ id: S(f.id, 60), kid: f.kid, task: S(f.task, 60), day: f.day, min: N(f.min, 0, 180, 0), u: N(f.u, 0, 9e15, 0) }));
  D.cur = D.kids.some(k => k.id === o.cur) ? o.cur : D.kids[0]?.id ?? null;
  return D;
};
