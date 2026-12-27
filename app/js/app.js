import * as C from './core.js';
import * as DB from './store.js';
import { I, bee as hood, TH, scene } from './art.js';
import { GUIDE } from './guide.js';
import * as N from './cloud.js';
import * as P from './parent.js';
import * as L from './lop.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let D = C.blank();
const V = { tab: 'home', cal: 'self', week: '', pick: null, paint: null, sheet: null, setup: { name: '', grade: 4, theme: 'gar', color: 'do' }, pix: {} };

const now = () => new Date(), today = () => C.iso(now());
const K = () => D.kids.find(k => k.id === D.cur), T = () => TH[K().theme];
const sub = s => C.subject(K(), s), tasks = () => C.tasksOf(D, K()), find = id => D.tasks.find(t => t.id === id);
const touch = r => { r.u = Math.max(Date.now(), (r.u || 0) + 1); return r; };
const parent = () => N.PARENT, bee = (size, mood) => N.PARENT ? `<img src="${N.HOME}180.png" width="${size}" height="${size}" alt="">` : hood(size, mood), views = () => Object.keys(N.S.watch).map(N.view).filter(Boolean), seen = () => views().find(v => v.k.id === V.pk) ?? views()[0];
let saving = Promise.resolve();
const save = () => { if (N.PARENT) return; const copy = structuredClone(D); saving = saving.then(() => DB.write(copy)).catch(() => toast('Máy chưa lưu được. Kiểm tra dung lượng máy đi.')); later(); return saving; };

/* ---------- Mảnh giao diện dùng chung ---------- */
const B = (a, v, html, c = 'btn', at = '') => `<button type="button" class="${c}" data-a="${a}" data-v="${esc(v)}" ${at}>${html}</button>`;
const ico = (s, k = K()) => { const c = C.subject(k, s); return `<i class="ico" style="background:${c[1]}">${I(c[2], 23)}</i>`; };
const chip = (a, v, html, on, color = '') => B(a, v, html, 'chip', `aria-pressed="${!!on}" ${color ? `style="--c:${color}"` : ''}`);
const subChip = (a, s, on) => chip(a, s, I(sub(s)[2], 20) + esc(sub(s)[0]), on, sub(s)[1]);
const say = (text, sad, size = 62) => `<div class="bee">${bee(size, sad ? 'met' : '')}<p>${text}</p></div>`;
const help = p => B('help', p, '?', 'x q', `aria-label="Hướng dẫn: ${GUIDE[p][0]}"`);
const gear = (a, v) => B(a, v, `${I('gear', 24)}<span>Cài đặt</span>`, 'x set');
const dot = c => `<i class="dot" style="background:${C.COLORS[c][1]}"></i>`;
const pickColor = cur => `<p class="lb">Cậu là</p><div class="tags gap">${chip('color', 'xanh', 'Bạn trai', cur === 'xanh')}${chip('color', 'hong', 'Bạn gái', cur === 'hong')}</div><p class="lb">Màu của cậu, đổi lúc nào cũng được</p><div class="tags gap">${Object.entries(C.COLORS).map(([c, [n]]) => chip('color', c, dot(c) + n, c === cur)).join('')}</div>`;
const seg = (a, list, cur) => `<div class="seg">${list.map(([v, n]) => B(a, v, n, '', `aria-pressed="${v === cur}"`)).join('')}</div>`;
const item = t => {
  const d = today(), p = C.planOf(t, d);
  return `<li class="hw ${t.done ? 'on' : ''}">${B('done', t.id, `<i>${t.done ? I('ok', 19) : ''}</i>`, 'ck', `aria-pressed="${!!t.done}" aria-label="Đã xong ${esc(t.t)}"`)}${ico(t.s)}
  <button type="button" class="g txt" data-a="edit" data-v="${esc(t.id)}"><b>${esc(t.t)}</b><span class="sm">${t.done ? 'Đã hạ' : `<span class="${t.due <= d ? 'late' : ''}">${C.dueText(t.due, d)}</span>, ${t.min} phút`}${t.link || t.photo ? ', có tài liệu' : ''}${t.by ? `, ${esc(t.by)} thêm` : ''}</span>${t.done ? '' : `<span class="sm">${p ? `Vào trận ${C.dayName(p.d, d)} lúc ${p.s}` : t.plan ? 'Trượt giờ rồi, lên lịch lại' : 'Chưa lên lịch'}</span>`}</button>
  ${t.done ? '' : B('mode', t.id, I('play', 22), 'pl', `aria-label="Bắt đầu học ${esc(t.t)}"`)}</li>`;
};
const ring = (v, m) => { const c = 2 * Math.PI * 30; return `<svg width="76" height="76" viewBox="0 0 88 88" role="img" aria-label="${v} trên ${m} phút"><circle cx="44" cy="44" r="41" fill="#271c2c" stroke="#4b3a50" stroke-width="2.5"/><circle cx="44" cy="44" r="30" fill="none" stroke="var(--red)" stroke-width="13" stroke-dasharray="${Math.min(1, v / m) * c} ${c}" transform="rotate(-90 44 44)"/><circle cx="44" cy="44" r="24" fill="#0e0a11" stroke="#4b3a50" stroke-width="2.5"/><text x="44" y="51" text-anchor="middle" font-family="Anton,sans-serif" font-size="20" fill="#f6eee6">${v}</text></svg>`; };
const garden = () => {
  const d = today(), a = tasks().map(t => [t, C.stage(t, d)]).filter(x => x[1]).sort((x, y) => !x[0].done - !y[0].done || (x[0].done || x[0].due).localeCompare(y[0].done || y[0].due));
  return scene(a.map(([t, g]) => [sub(t.s)[1], g]), K().theme, bloom());
};
const bloom = () => tasks().filter(t => C.stage(t, today()) === 3).length;

/* ---------- Các trang ---------- */
const cls = () => { const c = N.state(K())?.cls; return c?.active ? c : null; };
const H = { B, I, esc, say, ico };
const unread = () => { const st = N.state(K()); return st ? st.notes.filter(n => !n.seen_at && !st.seen.includes(n.id) && !(n.kind === 'nhac' && find(n.task)?.done)) : []; };
const mail = () => { const a = unread(); return a.length ? `<div class="card mail">${a.slice(-4).map(n => `<p><b>${esc(n.label)} ${{ nhac: 'nhắc', khen: 'khen', xem: 'đã xem' }[n.kind]}: ${esc(find(n.task)?.t ?? 'bài tập')}</b>${n.msg ? `<br>${esc(n.msg)}` : ''}</p>`).join('')}${B('noted', '', 'Rõ', 'btn')}</div>` : ''; };
const hero = () => {
  const a = C.nextAction(D, K(), now()), x = {
    run: () => ['Trận đang dang dở', D.run && find(D.run.task)?.t || 'Tập trung', B('sheet', 'run', 'Quay lại trận', 'btn v')],
    setup: () => ['Bước đầu tiên', 'Nạp thời khóa biểu trên lớp', B('gosetup', '', 'Nạp ngay', 'btn v')],
    capture: () => ['Về tới căn cứ', 'Hôm nay có nhiệm vụ gì?', B('sheet', 'capture', 'Nhận nhiệm vụ', 'btn v')],
    plan: () => ['Hạn chót sát nút', `${a.n} nhiệm vụ chưa lên lịch`, B('goplan', '', 'Lên lịch ngay', 'btn v')],
    do: () => [a.late ? 'Tới giờ rồi. Vào trận!' : `Lúc ${a.task.plan.s} hôm nay`, a.task.t, B('mode', a.task.id, a.late ? 'Vào trận' : 'Đánh sớm', a.late ? 'btn v' : 'btn')],
    bag: () => ['Chuẩn bị cho ngày mai', 'Kiểm tra trang bị', B('sheet', 'bag', 'Soạn cặp', 'btn v')],
    planLater: () => ['Còn thời gian', `${a.n} nhiệm vụ chưa lên lịch`, B('goplan', '', 'Lên lịch', 'btn')],
    free: () => ['Sạch nhiệm vụ', 'Cậu sống sót hôm nay. Cất máy, đi chơi!', ''],
  }[a.k]();
  return `<div class="card hero">${bee(104)}<div class="g"><p>${esc(x[0])}</p><h2>${esc(x[1])}</h2>${x[2]}</div></div>`;
};
const pages = {
  home() {
    const k = K(), d = today(), all = tasks(), m = C.minutes(D, k, d), next = C.nextSchoolDay(k, d);
    const list = C.sortTasks(all.filter(t => t.done ? C.iso(new Date(t.done)) === d : t.due <= C.addDays(d, 1) || C.planOf(t, d)?.d === d));
    const exam = C.testsOf(D, k, d)[0];
    return `<div class="row hd"><button type="button" class="av" data-a="sheet" data-v="kids" aria-label="Đổi bạn hoặc cài đặt">${bee(46)}</button><div class="g"><h1>${esc(k.name)}, sẵn sàng chưa?</h1><p class="sm">${C.longDay(d)}</p></div><span class="pill cnt">${I(T().i, 20)}${bloom()} ${T().one}</span>${gear('sheet', 'kids')}${help('home')}</div>
    ${mail()}<div class="two"><div>${hero()}${L.fresh(cls(), d).length ? B('goclass', '', `<span class="g"><b>Lớp vừa chia sẻ ${L.fresh(cls(), d).length} bài</b><span class="sm">Xem và nhận những bài cậu chưa có</span></span>`, 'card row wide') : ''}<div class="card"><h3>Nhiệm vụ hôm nay</h3>${list.length ? `<ul>${list.map(item).join('')}</ul>` : '<p class="sm">Hôm nay chưa có nhiệm vụ nào.</p>'}</div></div>
    <div>${B('tab', 'gar', garden(), 'scene', `aria-label="Mở ${T().me}"`)}
    <div class="card row">${ring(m, k.limit)}<div class="g"><b>${m} trên ${k.limit} phút</b><p class="sm">${m >= k.limit ? 'Đủ rồi. Rút lui, nghỉ ngơi!' : 'Tập trung hôm nay'}</p></div></div>
    ${next ? `<div class="card"><h3>${C.dayName(next, d).replace(/^./, c => c.toUpperCase())} ở lớp</h3><div class="tags">${C.lessons(k, next).map(s => `<span class="pill" style="background:${sub(s)[1]}">${esc(sub(s)[0])}</span>`).join('')}</div>${B('sheet', 'bag', `<span class="row">${I('bag', 24)}Soạn cặp</span>`, 'btn n')}</div>` : ''}
    ${exam ? `<button type="button" class="card row wide" data-a="gotest">${I('skull', 36)}<span class="g"><b>Boss ${esc(sub(exam.s)[0])}: bài kiểm tra</b><span class="sm">${C.dayName(exam.due, d)}</span></span></button>` : ''}</div></div>`;
  },
  cal() {
    const body = { self: calSelf, class: calClass, test: calTest }[V.cal]();
    return `<div class="row hd"><h1 class="g">Kế hoạch tác chiến</h1>${V.cal === 'self' ? B('print', '', `<span class="row">${I('print', 24)}In tuần này</span>`, 'btn n') : ''}${help('cal')}</div>${seg('cal', [['self', 'Tự học'], ['class', 'Trên lớp'], ['test', 'Kiểm tra']], V.cal)}${body}`;
  },
  hw() {
    const c = cls(), tabs = c ? seg('hwtab', [['mine', 'Của tôi'], ['cls', `Lớp ${esc(c.name)}`]], V.hw === 'cls' ? 'cls' : 'mine') : '';
    if (c && V.hw === 'cls') return `<div class="row hd"><h1 class="g">Bài của cả lớp</h1>${help('cls')}</div>${tabs}${L.kidPage(c, K(), today(), H)}`;
    const all = C.sortTasks(tasks()), open = all.filter(t => !t.done), done = all.filter(t => t.done).slice(0, 20);
    return `<div class="row hd"><h1 class="g">${open.length ? `Còn ${open.length} nhiệm vụ` : 'Sạch nhiệm vụ'}</h1>${help('hw')}</div>${tabs}${open.length ? `<div class="card"><ul>${open.map(item).join('')}</ul></div>` : say('Có nhiệm vụ mới thì bấm dấu cộng, tôi ghi lại.')}${done.length ? `<h3 class="t">Vừa hạ xong</h3><div class="card"><ul>${done.map(item).join('')}</ul></div>` : ''}`;
  },
  gar() {
    const k = K(), t = T(), got = k.cards[k.theme], j = Math.max(0, C.jar(D, k)), full = got.length === t.f.length;
    return `<div class="row hd"><h1 class="g">${t.me}</h1><div class="tags">${['gar', 'spa'].map(x => chip('theme', x, I(TH[x].i, 22) + TH[x].n, k.theme === x)).join('')}</div>${help('gar')}</div>
    <div class="two"><div><div class="scene">${garden()}</div><p class="sm gap">Lên lịch một nhiệm vụ là dựng được ${k.theme === 'spa' ? 'quỹ đạo' : 'cột đèn'}. Hạ xong thì ${k.theme === 'spa' ? 'hành tinh hiện ra' : 'đèn sáng, bóng tối lùi lại'}. Nghỉ một ngày không mất gì cả.</p></div>
    <div class="card"><h3>${t.jar}</h3><div class="jar"><i style="width:${Math.min(100, j / C.JAR * 100)}%"></i></div><p class="sm">${j} trên ${C.JAR} phút tập trung</p>${B('sheet', 'open', full ? 'Đã giải mã hết' : t.open, 'btn w v', j < C.JAR || full ? 'disabled' : '')}</div></div>
    <h3 class="t">Hồ sơ mật, ${got.length} trên ${t.f.length}</h3>${got.length ? `<div class="fact">${got.map(i => `<div class="card"><b>${t.f[i][0]}</b><p>${t.f[i][1]}</p></div>`).join('')}</div>` : '<p class="sm">Tập trung đủ 60 phút là mở được hồ sơ đầu tiên.</p>'}`;
  },
};
const weekBar = () => `<div class="row wkbar">${B('week', -7, I('left', 22), 'x', 'aria-label="Tuần trước"')}<b class="g">${C.short(V.week)} đến ${C.short(C.addDays(V.week, 6))}</b>${V.week !== C.monday(today()) ? B('week', 0, 'Tuần này', 'chip') : ''}${B('week', 7, I('right', 22), 'x', 'aria-label="Tuần sau"')}</div>`;
const head = dates => `<span></span>${C.DAY.map((n, i) => `<span class="d ${dates && C.addDays(V.week, i) === today() ? 'now' : ''}">${n}${dates ? `<small>${C.short(C.addDays(V.week, i))}</small>` : ''}</span>`).join('')}`;
const calSelf = () => {
  const k = K(), d0 = today(), all = tasks(), un = C.sortTasks(all.filter(t => !t.done && !C.planOf(t, d0))), pk = V.pick && find(V.pick), days = C.DAY.map((_, i) => C.addDays(V.week, i));
  const over = days.find(d => d >= d0 && C.load(all, d) > k.limit);
  const extra = [...new Set(all.filter(t => t.plan && days.includes(t.plan.d)).map(t => t.plan.s))].filter(s => !k.slots.includes(s));
  const slots = [...k.slots, ...extra].sort();
  const msg = pk ? `Chọn một ô đang sáng${pk.due > d0 ? `, trước ${C.dayName(pk.due, d0)}` : ''}.` : over ? `${C.FULL[C.dow(over)]} có ${C.load(all, over)} phút, quá tải rồi. Dời bớt đi.` : un.length ? 'Kéo nhiệm vụ vào lịch, hoặc chạm nhiệm vụ rồi chạm ô trống.' : 'Nhiệm vụ nào cũng có giờ. Kế hoạch chuẩn đấy!';
  return `${say(msg, !pk && over)}${un.length ? `<div class="tags gap">${un.map(t => B('pick', t.id, I(sub(t.s)[2], 20) + `<span>${esc(t.t)}<br><span class="sm">${C.dueText(t.due, d0)}, ${t.min} phút</span></span>`, 'chip', `draggable="true" aria-pressed="${V.pick === t.id}" style="--c:${sub(t.s)[1]}"`)).join('')}</div>` : ''}${weekBar()}
  <div class="scroll" data-s="self"><div class="wk">${head(true)}${slots.map(s => `<span>${s}</span>` + days.map((d, i) => {
    const here = all.filter(t => t.plan?.d === d && t.plan.s === s && (t.done || d >= d0)), busy = k.busy[`${i}-${s}`];
    if (here.length) return `<div class="stack">${here.map(t => B(t.done ? 'edit' : 'unplan', t.id, (t.done ? I('ok', 16) : '') + `<span>${esc(t.t)}</span>`, `c ${t.done ? 'done' : ''}`, `style="background:${sub(t.s)[1]}" ${t.done ? '' : 'draggable="true"'}`)).join('')}</div>`;
    if (busy) return B('busy', `${i}-${s}`, esc(busy), 'c busy');
    if (d < d0 || pk && !C.canPlan(pk, d, d0)) return '<span class="old"></span>';
    return B('place', `${d}|${s}`, pk ? 'Đặt' : '', pk ? 'go' : 'e', `aria-label="${C.FULL[i]} ${s}, trống"`);
  }).join('')).join('')}<span class="l">Phút</span>${days.map(d => { const n = C.load(all, d); return `<span class="l ${n > k.limit ? 'over' : ''}">${n || ''}</span>`; }).join('')}</div></div>
  <div class="row foot"><p class="sm g">Chạm nhiệm vụ đã xếp để lấy ra.</p>${B('sheet', 'busy', 'Thêm lịch bận', 'chip')}${B('sheet', 'slots', 'Đổi khung giờ', 'chip')}</div>`;
};
const calClass = () => {
  const k = K(), p = V.paint, photo = k.photo && V.pix[k.photo], last = Math.max(3, ...Object.keys(k.tt).map(c => +c.split('-')[1]));
  if (k.photo && !photo) loadPix(k.photo);
  return `${p ? `${say(p === 'x' ? 'Chạm vào ô muốn xóa.' : 'Chọn môn, rồi chạm các ô có môn đó.')}<div class="tags gap">${C.subjects(k).map(s => subChip('paint', s, p === s)).join('')}${chip('sheet', 'custom', I('plus2', 18) + 'Môn khác')}${chip('paint', 'x', I('trash', 20) + 'Xóa ô', p === 'x')}</div>` : ''}
  ${p && photo ? `<img class="ref" src="${esc(photo)}" alt="Ảnh thời khóa biểu của lớp">` : ''}
  <div class="scroll" data-s="class"><div class="wk">${head()}${k.times.slice(0, p ? undefined : last + 1).map((t, i) => `<span>${t}</span>` + C.DAY.map((_, d) => { const s = k.tt[`${d}-${i}`], c = s && sub(s); return p ? B('cell', `${d}-${i}`, c ? esc(c[0]) : '', c ? 'c' : 'e', `${c ? `style="background:${c[1]}"` : ''} aria-label="${C.FULL[d]} ${t}${c ? ', ' + esc(c[0]) : ', trống'}"`) : c ? `<span class="c" style="background:${c[1]}">${esc(c[0])}</span>` : '<span class="old"></span>'; }).join('')).join('')}</div></div>
  <div class="row foot">${C.hasTT(k) ? '' : B('sample', '', `Dùng lịch mẫu lớp ${k.grade}`, 'btn')}${B('paint', p ? '' : 'toan', p ? 'Xong' : 'Sửa thời khóa biểu', p ? 'btn v' : 'btn')}${p ? B('sheet', 'times', 'Giờ vào tiết', 'chip') + fileBtn('ttphoto', k.photo ? 'Đổi ảnh lịch lớp' : 'Chụp lịch lớp để nhìn theo') : ''}</div>`;
};
const calTest = () => {
  const list = C.testsOf(D, K(), today());
  return `${list.length ? `<div class="two">${list.map(e => `<div class="card"><div class="row">${ico(e.s)}<div class="g"><b>${esc(sub(e.s)[0])}${e.t ? ', ' + esc(e.t) : ''}</b><p class="sm">${C.longDay(e.due)}</p></div><span class="pill boss">${C.diff(today(), e.due) ? `Còn ${C.diff(today(), e.due)} ngày` : 'Hôm nay'}</span></div><div class="row foot">${B('split', e.id, e.split ? 'Đã chia 3 buổi ôn' : 'Chia 3 buổi ôn', 'btn g', e.split || C.diff(today(), e.due) < 1 ? 'disabled' : '')}${cls() && !e.post ? B('sharetest', e.id, 'Chia sẻ cho lớp', 'chip') : ''}${B('deltest', e.id, I('trash', 22), 'x', 'aria-label="Xóa lịch kiểm tra"')}</div></div>`).join('')}</div>` : say('Chưa có boss nào xuất hiện. Có lịch kiểm tra thì báo tôi.')}${B('sheet', 'test', 'Thêm lịch kiểm tra', 'btn')}`;
};
const fileBtn = (id, text) => `<label class="chip file" for="${id}">${I('cam', 22)}${text}</label><input class="hide" type="file" id="${id}" accept="image/*">`;
const nav = () => `<nav aria-label="Chính">${[['home', 'Hôm nay', 'home'], ['cal', 'Lịch', 'cal'], ['add'], ['hw', 'Nhiệm vụ', 'list'], ['gar', T().n, T().i]].map(([k, n, i]) => k === 'add' ? B('sheet', 'task', I('plus', 28), 'add', 'aria-label="Thêm nhiệm vụ"') : B('tab', k, I(i, 28) + n, k === 'home' && V.tab !== 'home' && unread().length ? 'new' : '', V.tab === k ? 'aria-current="page"' : '')).join('')}</nav>`;
const install = who => `<ol class="steps big2"><li>Bấm nút Chia sẻ của trình duyệt (ô vuông có mũi tên lên).</li><li>Chọn <b>Thêm vào Màn hình chính</b>, rồi bấm Thêm.</li><li>Đóng trang này, mở biểu tượng ong ${who} ngoài màn hình chính.</li></ol>`;
const welcome = () => { const s = V.setup; if (inTab && !V.tabok && !D.kids.length) return `<main class="hello">${bee(130)}<h1>Tôi là Ong Đêm</h1><p>Cài tôi ra màn hình chính trước đã.</p><form class="card">${install('đỏ')}<p class="sm foot">Trình duyệt và biểu tượng lưu dữ liệu riêng. Nhập ở đây thì mở biểu tượng sẽ không thấy.</p></form>${B('tabok', '', 'Chỉ xem thử trong trình duyệt', 'link')}</main>`; return `<main class="hello">${bee(130)}<h1>Tôi là Ong Đêm</h1><p>Cậu lo hạ nhiệm vụ. Tôi canh giờ và nhớ hạn chót.</p><form class="card" novalidate data-form="setup"><label for="nm">Tên chiến binh</label><input type="text" id="nm" data-f="name" maxlength="20" autocomplete="off" placeholder="Tên hoặc biệt danh" value="${esc(s.name)}"><p class="lb">Cậu học lớp mấy?</p><div class="tags gap">${[4, 5, 6, 7].map(g => chip('sgrade', g, `Lớp ${g}`, s.grade === g)).join('')}</div><p class="lb">Chọn vùng đất của cậu</p><div class="tags gap">${['gar', 'spa'].map(x => chip('stheme', x, I(TH[x].i, 22) + TH[x].n, s.theme === x)).join('')}</div>${pickColor(s.color)}${s.err ? '<p class="late" role="alert">Chưa có tên. Nhập tên trước đã.</p>' : ''}<button class="btn v w">Nhập cuộc</button></form>${D.kids.length ? B('cancelnew', '', 'Quay lại', 'link') : fileRestore()}</main>`; };
const fileRestore = () => '<label class="link" for="restore">Có bản sao lưu? Khôi phục ở đây</label><input class="hide" type="file" id="restore" accept="application/json,.json">';

/* ---------- Bảng nổi ---------- */
const top = t => `<div class="row gap"><h2 class="g">${t}</h2>${B('close', '', I('x', 22), 'x', 'aria-label="Đóng"')}</div>`;
const err = () => V.sheet.err ? `<p class="late gap" role="alert">${V.sheet.err}</p>` : '';
const sheets = {
  task(s) {
    const f = s.f, k = K(), d = today(), n = C.nextLesson(k, f.s, d), order = [...new Set([f.s, ...C.lessons(k, d), ...C.subjects(k)])], list = s.all ? C.subjects(k) : order.slice(0, 7);
    const dates = [...new Set([n, C.addDays(d, 1), C.addDays(d, 2), C.addDays(C.monday(d), 7), f.due])].filter(x => x > d || x === f.due).sort();
    const pic = f.photo && V.pix[f.photo]; if (f.photo && !pic) loadPix(f.photo);
    return `${top(s.id ? 'Sửa nhiệm vụ' : 'Nhiệm vụ mới')}<form novalidate data-form="task"><p class="lb">Môn</p><div class="tags gap">${list.map(q => subChip('fs', q, f.s === q)).join('')}${s.all ? '' : chip('all', '', 'Môn khác…')}</div>
    <label for="ft">Việc cần làm</label>${s.id ? '' : `<div class="tags">${['Làm bài tập trang ', 'Học thuộc ', 'Chép từ mới ', 'Soạn bài '].map(q => chip('fq', q, q.trim())).join('')}</div>`}<input type="text" id="ft" data-f="t" maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="Bài 5, trang 99" value="${esc(f.t)}">
    <p class="lb">Hạn chót</p><div class="tags">${dates.map(x => chip('fd', x, C.dayName(x, d).replace(/^./, c => c.toUpperCase()) + (x === n && C.lessons(k, x).includes(f.s) ? `, tiết ${esc(sub(f.s)[0])}` : ''), f.due === x)).join('')}<input type="date" data-f="due" id="fdue" aria-label="Chọn ngày khác" min="${d}" value="${f.due}"></div>
    <p class="lb">Mất khoảng bao lâu?</p><div class="tags">${[...new Set([10, 15, 30, ...(s.id ? [] : [60]), f.min])].sort((a, b) => a - b).map(m => chip('fm', m, `${m} phút`, f.min === m)).join('')}</div>${f.min > 30 && !s.id ? '<p class="sm">Tôi chia thành 2 hiệp, mỗi hiệp 30 phút.</p>' : ''}
    <details ${f.link || f.photo || s.more ? 'open' : ''}><summary>Thêm tài liệu</summary><label for="fl">Đường dẫn tới truyện, bài đọc</label><input type="url" id="fl" data-f="link" autocomplete="off" placeholder="https://" value="${esc(f.link)}">${pic ? `<img class="ref" src="${esc(pic)}" alt="Ảnh đề bài">` : ''}<div class="row">${fileBtn('fphoto', f.photo ? 'Đổi ảnh' : 'Chụp đề bài')}${f.photo ? B('nophoto', '', 'Bỏ ảnh', 'chip') : ''}</div></details>${err()}${cls() && f.due >= d ? s.id ? find(s.id)?.post ? '<p class="sm foot">Bài này đã có trong nhóm lớp.</p>' : B('sharetask', s.id, 'Chia sẻ cho lớp', 'chip gap2') : `<div class="foot">${chip('fshare', '', 'Chia sẻ cho lớp', f.share)}</div>` : ''}
    <div class="row foot"><button class="btn v g">${s.id ? 'Lưu' : 'Nhận nhiệm vụ'}</button>${s.id ? B('del', s.id, I('trash', 22), 'x', 'aria-label="Xóa bài"') : ''}</div></form>`;
  },
  capture() {
    const d = today(), list = [...new Set(C.lessons(K(), d))];
    return `${top('Nhận nhiệm vụ')}<p class="gap">Chạm vào môn có bài về nhà.</p><div class="tags gap">${list.map(s => { const n = tasks().filter(t => t.made === d && t.s === s).length; return chip('capadd', s, I(sub(s)[2], 22) + esc(sub(s)[0]) + (n ? `, ${n} bài` : ''), n, sub(s)[1]); }).join('')}</div>${B('capdone', '', tasks().some(t => t.made === d) ? 'Đủ rồi' : 'Hôm nay không có bài', 'btn v w')}`;
  },
  mode(s) {
    const t = find(s.id), pic = t?.photo && V.pix[t.photo]; if (t?.photo && !pic) loadPix(t.photo);
    return `${top(esc(t?.t ?? 'Tập trung'))}<p class="lb">Trận này bao lâu?</p><div class="tags gap">${[...new Set([10, 15, 20, 30, t?.min ?? 15])].sort((a, b) => a - b).map(m => chip('mm', m, `${m} phút`, s.m === m)).join('')}</div>${pic ? `<img class="ref" src="${esc(pic)}" alt="Ảnh đề bài">` : ''}<p class="lb">Cậu dùng gì?</p><div class="pair">${B('start', 'vo', I('vo', 62) + '<b>Vở và sách</b><span class="sm">Úp iPad xuống bàn</span>', 'big')}${B('start', 'pad', I('pad', 62) + `<b>Đọc trên iPad</b><span class="sm">${t?.link ? 'Có sẵn tài liệu để mở' : 'Mở app đọc, đồng hồ vẫn chạy'}</span>`, 'big')}</div>`;
  },
  run() {
    const r = D.run, t = r && find(r.task); if (!r) return '';
    const left = remain(r);
    return left > 0 ? `<h2>${esc(t?.t ?? 'Tập trung')}</h2><div class="${r.end ? 'fly' : ''}">${bee(170)}</div><div class="clock" id="clock" role="timer">${mmss(left)}</div><p>${r.mode === 'pad' ? 'Cứ mở app mà đọc. Tôi canh giờ.' : 'Úp máy xuống, cầm bút lên. Tôi canh giờ.'}</p>${t?.link ? `<a class="btn n" href="${esc(t.link)}" target="_blank" rel="noopener noreferrer">Mở tài liệu</a>` : ''}<div class="row">${B('pause', '', r.end ? 'Tạm dừng' : 'Đánh tiếp')}${B('early', '', t ? 'Hạ xong rồi' : 'Dừng lại', 'btn v')}</div>${B('close', '', 'Về trang chính', 'link')}`
      : `${bee(190, 'vui')}<h2>Cậu trụ vững rồi!</h2><p>${r.min} phút tập trung, không gục ngã.</p><div class="row">${t && !t.done ? B('runend', 'done', 'Hạ xong nhiệm vụ', 'btn v') + B('runend', '', 'Chưa xong', 'btn n') : B('runend', '', 'Quá đỉnh', 'btn')}</div>`;
  },
  feel: () => `<h2 class="mid gap">Trận này thế nào?</h2><div class="feel">${[['de', 'Dễ ợt', 'vui'], ['vua', 'Cân sức'], ['kho', 'Khó nhằn', 'met']].map(([v, n, m]) => B('felt', v, bee(76, m) + n, '')).join('')}</div>`,
  bag() {
    const k = K(), next = C.nextSchoolDay(k, today()); if (!next) return `${top('Soạn cặp')}<p>Nạp thời khóa biểu trước đã.</p>`;
    const list = [...new Set(C.lessons(k, next))], got = k.bag.d === next ? k.bag.got : [];
    return `${top(`Trang bị cho ${C.dayName(next, today())}`)}<div class="card"><ul>${list.map(s => `<li class="hw ${got.includes(s) ? 'on' : ''}">${B('pack', s, `<i>${got.includes(s) ? I('ok', 19) : ''}</i>`, 'ck', `aria-pressed="${got.includes(s)}" aria-label="Đã bỏ vào cặp: ${esc(sub(s)[0])}"`)}${ico(s)}<b class="g">${s === 'td' ? 'Giày thể thao' : s === 'mt' ? 'Màu vẽ và giấy' : 'Sách vở ' + esc(sub(s)[0])}</b></li>`).join('')}</ul></div>${list.every(s => got.includes(s)) ? say('Đủ trang bị. Mai cứ thế mà lên đường.') : ''}`;
  },
  test(s) {
    const f = s.f; return `${top('Boss sắp xuất hiện')}<form novalidate data-form="test"><p class="lb">Môn</p><div class="tags gap">${C.subjects(K()).map(q => subChip('fs', q, f.s === q)).join('')}</div><label for="tt">Ghi chú</label><input type="text" id="tt" data-f="t" maxlength="40" autocomplete="off" placeholder="Cuối kì 1" value="${esc(f.t)}"><label for="td">Ngày kiểm tra</label><input type="date" id="td" data-f="due" min="${today()}" value="${f.due}">${err()}<button class="btn v w">Lưu</button></form>`;
  },
  busy(s) {
    const f = s.f, k = K(); return `${top('Lịch bận hằng tuần')}<form novalidate data-form="busy"><label for="bn">Cậu bận gì?</label><input type="text" id="bn" data-f="t" maxlength="24" autocomplete="off" placeholder="Học bơi" value="${esc(f.t)}"><p class="lb">Vào những ngày nào?</p><div class="tags gap">${C.DAY.map((n, i) => chip('bd', i, n, f.d.includes(i))).join('')}</div><p class="lb">Giờ nào?</p><div class="tags gap">${k.slots.map(x => chip('bs', x, x, f.s.includes(x))).join('')}</div>${err()}<button class="btn v w">Lưu</button></form>`;
  },
  times(s) { return `${top('Giờ vào tiết')}<form novalidate data-form="times"><div class="times">${s.f.a.map((t, i) => `<label for="tm${i}">Tiết ${i + 1}</label><input type="time" id="tm${i}" data-i="${i}" value="${t}">`).join('')}</div><div class="row gap">${B('tadd', '', 'Thêm tiết', 'chip')}${s.f.a.length > 1 ? B('tcut', '', 'Bớt tiết cuối', 'chip') : ''}</div>${err()}<button class="btn v w">Lưu</button></form>`; },
  slots(s) { return `${top('Khung giờ tự học')}<form novalidate data-form="slots"><div class="times">${s.f.a.map((t, i) => `<label for="tm${i}">Khung ${i + 1}</label><input type="time" id="tm${i}" data-i="${i}" value="${t}">`).join('')}</div><div class="row gap">${B('tadd', '', 'Thêm khung', 'chip')}${s.f.a.length > 1 ? B('tcut', '', 'Bớt khung cuối', 'chip') : ''}</div>${err()}<button class="btn v w">Lưu</button></form>`; },
  custom(s) { return `${top('Thêm môn')}<form novalidate data-form="custom"><label for="cn">Tên môn</label><input type="text" id="cn" data-f="t" maxlength="20" autocomplete="off" placeholder="STEM" value="${esc(s.f.t)}">${err()}<button class="btn v w">Thêm</button></form>`; },
  open: () => `${top('Chọn một hồ sơ')}<div class="tags">${T().f.map((q, i) => K().cards[K().theme].includes(i) ? '' : chip('card', i, q[0])).join('')}</div>`,
  guide(s) { const [, why, list] = GUIDE[s.p]; return `${top('Hướng dẫn')}<div class="tags gap">${Object.entries(GUIDE).filter(([v]) => v === 'data' || parent() === (v === 'watch')).map(([v, g]) => chip('gp', v, g[0], v === s.p)).join('')}</div>${say(why)}<ul class="gd">${list.map(([n, t]) => `<li><b>${n}</b><p>${t}</p></li>`).join('')}</ul>`; },
  kids(s) {
    const k = K(); return `${top('Cài đặt')}<p class="lb">Ai đang chơi?</p><div class="tags gap">${D.kids.map(q => chip('kid', q.id, `${dot(q.color)}${esc(q.name)}, lớp ${q.grade}`, q.id === k.id)).join('')}${chip('newkid', '', 'Thêm người chơi')}</div>
    ${B('sheet', 'me', 'Đổi tên, đổi màu', 'btn n w')}${B('help', 'start', 'Hướng dẫn sử dụng', 'btn n w gap')}
    <div class="card foot"><h3>Dành cho ba mẹ</h3><p class="sm">Theo dõi ${esc(k.name)} từ điện thoại: ${linkText(k)}</p>${B('sheet', 'link', k.cloud ? 'Xem kết nối ba mẹ' : 'Kết nối ba mẹ', `btn w ${k.cloud ? 'n' : 'v'}`)}${B('adult', '', 'Phút học, lớp, sao lưu, xóa', 'btn n w')}${N.S.pin ? '<p class="sm foot">Cần mật khẩu 4 số của ba mẹ.</p>' : ''}</div>`;
  },
  me(s) { return `${top('Tên và màu của cậu')}<form novalidate data-form="me"><label for="mn">Tên hoặc biệt danh</label><input type="text" id="mn" data-f="name" maxlength="20" autocomplete="off" value="${esc(s.f.name)}">${pickColor(s.f.color)}${err()}<button class="btn v w">Lưu</button></form>`; },
  adult(s) {
    const k = K(); return `${top('Phần của ba mẹ')}<div class="card"><h3>${esc(k.name)}</h3><label for="lim">Tự học tối đa <span id="lv">${k.limit}</span> phút mỗi ngày</label><input type="range" id="lim" min="30" max="180" step="15" value="${k.limit}"><p class="lb">Lên lớp mới</p><div class="tags">${[4, 5, 6, 7].map(g => chip('grade', g, `Lớp ${g}`, k.grade === g)).join('')}</div></div>
    <div class="card"><h3>Mật khẩu của ba mẹ</h3><p class="sm gap">${N.S.pin ? 'Đã đặt. Chỉ dùng trên máy này, để con không tự đổi các mục ở đây.' : 'Chưa đặt. Con đang mở được phần này.'}</p>${B('lkpin', '', N.S.pin ? 'Đổi mật khẩu 4 số' : 'Đặt mật khẩu 4 số', 'chip')}</div>
    <div class="card"><h3>Sao lưu</h3><p class="sm gap">${k.cloud ? 'Ảnh và hồ sơ mật chỉ nằm trên máy này.' : 'Dữ liệu chỉ nằm trên máy này.'} Mỗi tuần nên lưu một bản vào Tệp hoặc Drive.</p><div class="tags">${B('backup', '', 'Lưu bản sao', 'chip')}<label class="chip file" for="restore">Khôi phục</label><input class="hide" type="file" id="restore" accept="application/json,.json">${B('help', 'data', 'Dữ liệu lưu ở đâu?', 'chip')}</div></div>
    <div class="card"><h3>Xóa dữ liệu</h3>${B('delkid', '', s.sure ? `Chạm lần nữa để xóa hết của ${esc(k.name)}` : `Xóa ${esc(k.name)} khỏi máy`, `chip ${s.sure ? 'no' : ''}`)}</div>`;
  },
};

/* ---------- Bảng nổi cho phần kết nối ---------- */
const linkText = k => { const st = N.state(k), n = st?.guardians.filter(g => g.active).map(g => g.label) ?? []; return !k.cloud ? 'Chưa kết nối.' : st.lost ? 'Kết nối đã mất, cần nối lại.' : n.length ? `${n.map(esc).join(', ')} đang theo dõi.` : 'Đã bật, chưa có ai nhập mã.'; };
const pinBox = (id, name, v) => `<input type="text" class="pin" id="${id}" data-f="${name}" inputmode="numeric" maxlength="4" autocomplete="off" value="${esc(v)}">`;
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1, inTab = isIOS && !navigator.standalone;
Object.assign(sheets, {
  link(s) {
    const k = K(), st = N.state(k), on = st && !st.lost;
    return `${top('Kết nối ba mẹ')}${on ? `<p class="gap">${linkText(k)}</p>${st.guardians.length ? `<ul class="gd">${st.guardians.map(g => `<li><b>${esc(g.label)}</b><p>${g.active ? 'Đang theo dõi' : 'Đang chờ người nối trước đồng ý'}</p>${!g.active && Date.now() - new Date(g.at) > 864e5 ? B('lkok', g.id, 'Đồng ý cho người này', 'chip') : ''}</li>`).join('')}</ul>` : ''}${st.guardians.some(g => g.active) && !N.S.pin ? `<div class="card mail"><p>Chưa đặt mật khẩu của ba mẹ, nên con vẫn tự ngừng kết nối được.</p>${B('lkpin', '', 'Đặt mật khẩu 4 số', 'btn')}</div>` : ''}${B('lkcode', '', st.guardians.length ? 'Thêm người theo dõi' : 'Tạo mã nối', 'btn v w')}${B('lkoff', '', s.sure ? 'Chạm lần nữa: xóa dữ liệu trên mạng' : 'Ngừng kết nối', `chip gap2 ${s.sure ? 'no' : ''}`)}`
      : `${say(`Ba mẹ sẽ xem được bài tập của ${esc(k.name)} trên điện thoại.`)}<ul class="gd"><li><b>Ba mẹ thấy</b><p>Tên, lớp, thời khóa biểu, lịch bận, bài tập, giờ đã xếp, lịch kiểm tra và số phút tập trung.</p></li><li><b>Ba mẹ không thấy</b><p>Ảnh đã chụp, câu trả lời "Trận này thế nào?" và hồ sơ mật.</p></li><li><b>Dữ liệu được gửi đi đâu</b><p>Lên máy chủ Supabase của người quản trị app. Mỗi đêm chép thêm một bản vào Google Sheet riêng của người này. Người quản trị xem được cả hai. Ngừng kết nối thì dữ liệu trên máy chủ bị xóa ngay, bản trong Sheet do người quản trị xóa theo.</p></li></ul>${B('lkon', '', 'Ba mẹ đồng ý, tạo mã nối', 'btn v w')}`}`;
  },
  pin: s => `${top(s.make ? 'Đặt mật khẩu của ba mẹ' : 'Mật khẩu của ba mẹ')}<form novalidate data-form="pin">${s.hi ? `<p class="ok gap"><b>${esc(s.hi)}</b> Còn một bước cuối.</p>` : ''}<p class="gap">${s.make ? 'Ba mẹ tự đặt 4 số mà con không đoán được. Mật khẩu này <b>chỉ dùng trên máy của con</b>, không nhập trên điện thoại. App sẽ hỏi khi thêm người theo dõi, ngừng kết nối, đổi giới hạn hoặc xóa dữ liệu.' : 'Phần này cần ba mẹ. Nhập 4 số ba mẹ đã đặt trên máy này.'}</p><label for="pn">${s.make ? 'Mật khẩu mới, 4 số' : 'Mật khẩu, 4 số'}</label>${pinBox('pn', 'p', s.f.p)}${s.make ? `<label for="pn2">Nhập lại lần nữa</label>${pinBox('pn2', 'q', s.f.q)}` : ''}${err()}<button class="btn v w">${s.make ? 'Lưu mật khẩu' : 'Tiếp tục'}</button>${s.make ? '' : B('forgot', '', 'Quên mật khẩu', 'link')}</form>`,
  forgot: s => `${top('Quên mật khẩu')}<form novalidate data-form="forgot"><ol class="steps"><li>Trên điện thoại của ba mẹ, mở Ong Đêm Ba Mẹ và bấm Cài đặt.</li><li>Bấm Quên mật khẩu máy con.</li><li>Nhập 6 ký tự hiện ra vào ô dưới đây.</li></ol><label for="jc">Mã trên điện thoại, 6 ký tự</label><input type="text" id="jc" data-f="c" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(s.f.c)}">${err()}<button class="btn v w">Đặt mật khẩu mới</button></form>`,
  cheer: s => `${top('Nhắn cả lớp')}<div class="says">${L.cheerSheet(cls()?.posts.find(p => String(p.id) === s.id), H)}</div>`,
  // nhóm lớp, phía ba mẹ
  cls(s) { const v = seen(); return v?.w.cls?.active ? `${top(`Nhóm lớp ${esc(v.w.cls.name)}`)}${L.sheet(v, today(), s.sure, H)}` : top('Bé không còn trong nhóm này'); },
  cnew: s => `${top('Tạo nhóm lớp')}<form novalidate data-form="cnew">${L.privacy(esc(seen().k.name))}<label for="cn">Tên nhóm</label><input type="text" id="cn" data-f="t" maxlength="30" autocomplete="off" placeholder="4A" value="${esc(s.f.t)}">${err()}<button class="btn v w">Tạo nhóm và lấy mã mời</button></form>`,
  cjoin: s => `${top(`Đưa ${esc(seen().k.name)} vào nhóm lớp`)}<form novalidate data-form="cjoin">${L.privacy(esc(seen().k.name))}<label for="jc">Mã nhóm, 6 ký tự</label><input type="text" id="jc" data-f="c" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Mã người mời gửi" value="${esc(s.f.c)}">${err()}<div class="row foot">${B('scan', '', `<span class="row">${I('cam', 24)}Quét mã</span>`, 'btn n')}<button class="btn v g">Xin vào nhóm</button></div></form>`,
  cpost: s => `${top('Việc chung của ba mẹ')}<form novalidate data-form="cpost"><label for="cp">Nội dung</label><input type="text" id="cp" data-f="t" maxlength="200" autocomplete="off" placeholder="Họp phụ huynh lúc 18:00" value="${esc(s.f.t)}"><label for="cd">Ngày, nếu có</label><input type="date" id="cd" data-f="due" min="${today()}" value="${s.f.due}"><p class="sm foot">Mọi phụ huynh trong nhóm đều thấy và gỡ được. Các con không thấy.</p>${err()}<button class="btn v w">Đăng cho cả nhóm</button></form>`,
  ccode: s => `${top('Mời vào nhóm lớp')}<div class="qr">${s.svg}</div><div class="code">${s.code}</div><p class="mid">Gửi đường dẫn vào nhóm Zalo của phụ huynh, hoặc cho quét mã này. Mỗi nhà xin vào đều phải chờ bạn hoặc phụ huynh khác trong nhóm đồng ý.</p>${B('cshare', '', 'Gửi đường dẫn', 'btn v w')}<p class="sm mid foot">Hết hạn ${C.longDay(C.iso(new Date(s.exp)))}.</p>${B('cinvite', 'new', 'Bỏ mã này, tạo mã khác', 'link')}`,
  code: s => s.pw ? `${top('Mã đặt lại mật khẩu')}<div class="code">${s.code}</div><p class="mid">Nhập 6 ký tự này trên máy của con, ở trang Quên mật khẩu.</p><p class="sm mid foot">Dùng một lần, hết hạn lúc ${C.hm(new Date(s.exp))}.</p>` : `${top('Mã nối, 6 ký tự')}<div class="qr">${s.svg}</div><div class="code">${s.code}</div><ol class="steps"><li>Trên điện thoại ${N.PARENT ? 'của người được mời' : 'của ba mẹ'}, mở app <b>Ong Đêm Ba Mẹ</b>, biểu tượng ong xanh.</li><li>Bấm <b>Nhập hoặc quét mã</b>, quét hình trên hoặc gõ 6 ký tự.</li></ol><p class="sm foot">Chưa cài app thì quét hình này bằng máy ảnh của điện thoại để mở trang cài. Mã dùng một lần, hết hạn lúc ${C.hm(new Date(s.exp))}.</p>`,
  join: s => inTab && !V.tabok && !views().length ? `${top('Cài app trước đã')}${s.f.c ? `<p class="gap">Mã nối của bạn, ghi lại để nhập sau khi cài:</p><div class="code">${esc(s.f.c)}</div>` : ''}${install('xanh')}<p class="sm foot">Mở app rồi bấm Nhập hoặc quét mã. Mã chỉ dùng được 10 phút, hết hạn thì tạo mã khác trên máy của con.</p>${B('tabok', '', 'Vẫn dùng trong trình duyệt', 'link')}` : `${top('Nối với máy của con')}<form novalidate data-form="join"><p class="lb">Bạn là ai với bé?</p><div class="tags gap">${P.ROLES.map(x => chip('jw', x, x, s.f.who === x)).join('')}</div><label for="jc">Mã nối, 6 ký tự gồm chữ và số</label><input type="text" id="jc" data-f="c" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Ví dụ K7M2QX" value="${esc(s.f.c)}"><p class="sm foot">Mã nằm ngay dưới hình vuông trên máy của con. Không phải mật khẩu 4 số.</p>${err()}<div class="row foot">${B('scan', '', `<span class="row">${I('cam', 24)}Quét mã</span>`, 'btn n')}<button class="btn v g">Kết nối</button></div></form>`,
  scan: () => `${top('Quét mã')}<video id="cam" class="ref" playsinline muted></video><p class="mid">Đưa mã trên máy của bé vào khung hình.</p>`,
  psay(s) { const v = seen(), t = v?.D.tasks.find(t => t.id === s.id); return t ? `${top(s.kind === 'nhac' ? `Nhắc ${esc(v.k.name)}` : `Khen ${esc(v.k.name)}`)}<p class="gap">${esc(t.t)}</p><div class="says">${P.SAYS[s.kind].map((x, i) => B('pnote', `${s.kind}|${t.id}|${i}`, x, 'chip')).join('')}</div><p class="sm foot">${esc(v.k.name)} sẽ thấy khi mở app. App chưa gửi được thông báo ra ngoài màn hình.</p>` : top('Bài này không còn'); },
  padd(s) {
    const f = s.f, v = seen(), k = v.k, d = today(), dates = [...new Set([C.addDays(d, 1), C.nextLesson(k, f.s, d), C.addDays(C.monday(d), 7), f.due])].filter(x => x > d).sort();
    return `${top(`Thêm bài cho ${esc(k.name)}`)}<form novalidate data-form="padd"><p class="lb">Môn</p><div class="tags gap">${C.subjects(k).map(q => { const c = C.subject(k, q); return chip('ps', q, I(c[2], 20) + esc(c[0]), f.s === q, c[1]); }).join('')}</div><label for="ft">Việc cần làm</label><input type="text" id="ft" data-f="t" maxlength="50" autocomplete="off" placeholder="Bài 5, trang 99" value="${esc(f.t)}"><p class="lb">Hạn nộp</p><div class="tags">${dates.map(x => chip('fd', x, C.dayName(x, d).replace(/^./, c => c.toUpperCase()), f.due === x)).join('')}<input type="date" data-f="due" id="fdue" aria-label="Chọn ngày khác" min="${d}" value="${f.due}"></div><p class="lb">Mất khoảng bao lâu?</p><div class="tags">${[10, 15, 30, 60].map(m => chip('fm', m, `${m} phút`, f.min === m)).join('')}</div>${err()}${v.w.cls?.active ? `<div class="foot">${chip('fshare', '', 'Chia sẻ cho cả lớp', f.share)}</div>` : ''}<p class="sm foot">Con sẽ tự xếp giờ làm.</p><button class="btn v w">Gửi cho ${esc(k.name)}</button></form>`;
  },
  pset(s) {
    return `${top('Cài đặt của ba mẹ')}${views().map(v => `<div class="card"><h3>${esc(v.k.name)}, lớp ${v.k.grade}</h3><p class="sm gap">Đang theo dõi: ${v.w.guardians.filter(g => g.active).map(g => esc(g.label) + (g.me ? ' (bạn)' : '')).join(', ')}</p><div class="tags">${B('pinv', v.k.id, 'Mời người lớn khác', 'chip')}${B('pforgot', v.k.id, 'Quên mật khẩu máy con', 'chip')}${B('pout', v.k.id, s.sure === v.k.id ? 'Chạm lần nữa để ngừng' : 'Ngừng theo dõi', `chip ${s.sure === v.k.id ? 'no' : ''}`)}</div></div>`).join('')}${B('psheet', 'join', 'Thêm bé', 'btn w gap')}${B('help', 'watch', 'Hướng dẫn sử dụng', 'btn n w gap')}`;
  },
});

/* ---------- Vẽ màn hình ---------- */
const draw = () => {
  const a = document.activeElement, key = a?.dataset?.a ? [a.dataset.a, a.dataset.v] : a?.id, app = $('app'), sh = $('sheet');
  const y = app.querySelector('.sc')?.scrollTop ?? 0, sx = app.querySelector('.scroll')?.scrollLeft ?? 0, sy = sh.firstElementChild?.scrollTop ?? 0, page = parent() ? `ba-me${V.pk}` : `${V.tab}${V.cal}${V.hw}${D.cur}`, had = !!sh.firstElementChild;
  V.week ||= C.monday(today());
  const ready = parent() || K() && !V.adding; if (!parent()) document.body.dataset.c = ready ? V.sheet?.t === 'me' ? V.sheet.f.color : K().color : V.setup.color;
  app.innerHTML = parent() ? `<div class="in"><main class="sc par" id="main">${P.page({ views: views(), waits: Object.values(N.S.watch).filter(w => w.pending).length, cur: V.pk, kids: V.kidHere, home: N.ROOT, invite: N.S.lop, d: today(), at: N.S.at, h: { B, I, esc, bee, help, ico, gear, dot, install: inTab ? install('xanh') : '' } })}</main></div>` : ready ? `<div class="in">${nav()}<main class="sc" id="main">${pages[V.tab]()}</main></div>` : welcome();
  if (!V.sheet) V.open = false;
  const s = ready && V.sheet; sh.className = s ? `sheet ${s.t === 'run' ? 'fu' : ''}` : '';
  sh.innerHTML = s ? `<div role="dialog" aria-modal="true" tabindex="-1">${sheets[s.t](s)}</div>` : ''; app.inert = !!s;
  const sc = app.querySelector('.sc'), grid = app.querySelector('.scroll');
  if (sc && draw.page === page) { sc.scrollTop = y; if (grid) grid.scrollLeft = sx; } else if (grid && V.cal === 'self') grid.scrollLeft = C.dow(today()) * 70 - 90;
  draw.page = page; if (s && had) sh.firstElementChild.scrollTop = sy;
  const back = Array.isArray(key) ? [...document.querySelectorAll(`[data-a="${key[0]}"]`)].find(e => e.dataset.v === key[1]) : key && $(key);
  if (back) back.focus({ preventScroll: true }); else if (s && !had) sh.firstElementChild.focus({ preventScroll: true });
};
const go = () => { save(); draw(); };
let tt; const toast = (msg, undo, label = 'Hoàn tác') => { const e = $('toast'); clearTimeout(tt); e.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button type="button" class="chip">${label}</button>` : ''}`; e.className = 'show'; if (undo) e.querySelector('button').onclick = () => { e.className = ''; undo(); }; tt = setTimeout(() => e.className = '', undo ? 7000 : 3500); };
const loadPix = async id => { if (V.pix[id] !== undefined) return; V.pix[id] = null; const u = await DB.getPix(id).catch(() => null); if (u) { V.pix[id] = u; draw(); } };

/* ---------- Đồng bộ: sau mỗi thay đổi, khi mở app, và mỗi 20 giây khi app đang mở ---------- */
let st; const later = () => { clearTimeout(st); st = setTimeout(sync, 1500); };
const LIVE = new Set(['link', 'pset', 'cls']);
let syncing; const sync = () => syncing ??= (async () => {
  let changed = false; const err = () => {};
  if (N.S.drop.length) await N.flushDrop().catch(err);
  if (parent()) { await N.pull().catch(err); changed = true; }
  for (const k of D.kids) if (k.cloud && !N.state(k).lost) changed = await N.syncKid(() => D, k).catch(() => N.state(k).lost) || changed;
  if (!changed) return; if (!parent()) DB.write(structuredClone(D)).catch(err); if ((!V.sheet || LIVE.has(V.sheet.t)) && !drag && !V.adding) draw();
})().finally(() => syncing = null);
const fresh = async () => { await syncing; await sync(); };
const busy = async fn => { if (V.busy) return; V.busy = true; document.body.classList.add('wait'); try { await fn(); } catch (e) { toast(N.explain(e)); } finally { V.busy = false; document.body.classList.remove('wait'); } };
const people = id => (N.S.watch[id] ?? N.S.kids[id])?.guardians ?? [];
const newCode = async (id, back) => { const code = await N.rpc('code_new', { k: id }); V.sheet = { t: 'code', code, svg: await N.qr(N.link(code)), exp: Date.now() + 6e5, id, had: people(id).map(g => g.id), back }; draw(); };
const watchCode = async () => { const s = V.sheet; if (s?.t !== 'code' || document.hidden) return; await fresh(); const g = people(s.id).find(g => !s.had.includes(g.id)); if (g && V.sheet === s) { V.sheet = { t: s.back }; if (g.active && !parent() && !N.S.pin) { askPin(true, () => toast('Xong. Ba mẹ đã theo dõi được.')); V.sheet.hi = `Đã nối với ${g.label}.`; draw(); $('pn').focus(); return; } draw(); toast(g.active ? `Đã nối với ${g.label}.` : `${g.label} đang chờ người nối trước đồng ý.`); } };

/* ---------- Đồng hồ tập trung: tính theo giờ thật nên chuyển app hay tắt màn hình vẫn đúng ---------- */
const mmss = s => `${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const remain = r => r.end ? Math.max(0, Math.ceil((r.end - Date.now()) / 1000)) : r.left;
let sound;
const chime = () => { try { [660, 880, 1100].forEach((f, i) => { const o = sound.createOscillator(), g = sound.createGain(), t = sound.currentTime + i * .22; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(g).connect(sound.destination); o.start(t); o.stop(t + .5); }); } catch { /* máy không cho phát tiếng thì thôi */ } };
const credit = min => { const r = D.run; if (r.saved) return; r.saved = true; if (min > 0) { D.focus.push({ id: C.uid(), kid: r.kid, task: r.task, day: C.iso(new Date(r.at)), min, u: Date.now() }); const t = find(r.task); if (t) { t.foc = true; touch(t); } } };
const tick = () => { const r = D.run; if (!r) return; const left = remain(r); if (left <= 0 && !r.saved) { D.cur = r.kid; r.left = 0; r.end = 0; credit(r.min); V.adding = false; V.sheet = { t: 'run' }; chime(); go(); } else if (V.sheet?.t === 'run' && $('clock')) $('clock').textContent = mmss(left); };
const finish = t => { t.done = new Date().toISOString(); touch(t); V.sheet = { t: 'feel', id: t.id }; };

/* ---------- Mật khẩu 4 số: việc của ba mẹ trên máy của bé. Nhập đúng thì mở tới khi đóng bảng hoặc rời app ---------- */
const askPin = (make, then) => { const prev = V.sheet; V.sheet = { t: 'pin', make, f: { p: '', q: '' }, prev, back: prev?.t, then }; draw(); $('pn').focus(); };
// Chưa có ba mẹ nào nối thì chưa cần mật khẩu; nối rồi mà chưa đặt thì phải đặt trước
const watched = () => Object.values(N.S.kids).some(k => k.guardians.some(g => g.active));
const guard = then => { if (V.open || !N.S.pin && !watched()) then(); else askPin(!N.S.pin, then); return false; };
const linked = () => D.kids.some(k => k.cloud);

// Đăng bài lên nhóm lớp rồi gắn mã bài vào các nhiệm vụ của mình
const share = async (what, x, own) => { const k = K(), id = await N.rpc('class_post', { k: k.cloud, what, d: { s: x.s, n: x.s in C.SUB ? '' : sub(x.s)[0], t: x.t, due: x.due, min: x.min } }); for (const t of own) { t.post = String(id); touch(t); } save(); await fresh(); };

/* ---------- Hành động ---------- */
const openSheet = v => {
  const k = K(), d = today(), first = C.lessons(k, d)[0] ?? 'toan', f = {
    task: () => ({ s: first, t: '', due: C.nextLesson(k, first, d), min: 15, link: '', photo: '', made: d }), test: () => ({ s: 'toan', t: '', due: C.addDays(d, 7) }),
    busy: () => ({ t: '', d: [], s: [] }), times: () => ({ a: [...k.times] }), slots: () => ({ a: [...k.slots] }), custom: () => ({ t: '' }), me: () => ({ name: k.name, color: k.color }) }[v]?.();
  V.sheet = { t: v, f };
};
const flip = (a, v) => { const i = a.indexOf(v); i < 0 ? a.push(v) : a.splice(i, 1); };
const A = {
  tab(v) { V.tab = v; V.pick = V.paint = null; }, cal(v) { V.cal = v; V.pick = V.paint = null; }, week(v) { V.week = +v ? C.addDays(V.week, +v) : C.monday(today()); },
  goplan() { V.tab = 'cal'; V.cal = 'self'; V.week = C.monday(today()); }, gosetup() { V.tab = 'cal'; V.cal = 'class'; V.paint = 'toan'; }, gotest() { V.tab = 'cal'; V.cal = 'test'; },
  help(v) { V.sheet = { t: 'guide', p: v, back: V.sheet?.t }; }, gp(v) { V.sheet.p = v; $('sheet').firstElementChild.scrollTop = 0; },
  sheet: openSheet, adult() { return guard(() => { V.sheet = { t: 'adult' }; draw(); }); }, tabok() { V.tabok = 1; }, color(v) { (V.sheet?.t === 'me' ? V.sheet.f : V.setup).color = v; },
  close() { const back = V.sheet?.back ?? (['link', 'me', 'adult'].includes(V.sheet?.t) ? 'kids' : null); V.sheet = back ? { t: back } : null; },
  sgrade(v) { V.setup.grade = +v; }, stheme(v) { V.setup.theme = v; }, cancelnew() { V.adding = false; },
  // bài tập
  all() { V.sheet.all = 1; }, fs(v) { const f = V.sheet.f, d = today(); if (V.sheet.t === 'task' && !V.sheet.id && f.due === C.nextLesson(K(), f.s, d)) f.due = C.nextLesson(K(), v, d); f.s = v; },
  fq(v) { V.sheet.f.t = v; draw(); const e = $('ft'); e.focus(); e.setSelectionRange(v.length, v.length); return false; }, fd(v) { V.sheet.f.due = v; }, fm(v) { V.sheet.f.min = +v; }, nophoto() { V.sheet.f.photo = ''; V.sheet.more = 1; },
  edit(v) { const t = find(v); V.sheet = { t: 'task', id: v, f: { s: t.s, t: t.t, due: t.due, min: t.min, link: t.link, photo: t.photo } }; },
  del(v) { const t = find(v); t.x = 1; touch(t); V.sheet = null; V.pick = null; toast('Đã xóa nhiệm vụ.', () => { t.x = 0; touch(t); go(); }); },
  done(v) { const t = find(v); if (t.done) { t.done = null; t.feel = ''; touch(t); } else { if (D.run?.task === v) return void openSheet('run'); finish(t); } },
  felt(v) { const t = find(V.sheet.id); t.feel = v; touch(t); V.sheet = null; },
  capadd(v) { openSheet('task'); Object.assign(V.sheet, { back: 'capture' }); Object.assign(V.sheet.f, { s: v, due: C.nextLesson(K(), v, today()) }); }, capdone() { K().cap = today(); touch(K()); V.sheet = null; },
  // xếp giờ
  pick(v) { V.pick = V.pick === v ? null : v; }, place(v) { const t = find(V.pick), [d, s] = v.split('|'); if (!t) return void toast('Chạm một nhiệm vụ ở trên trước đã.'); if (!C.canPlan(t, d, today())) return; t.plan = { d, s }; touch(t); V.pick = null; },
  unplan(v) { const t = find(v); t.plan = null; touch(t); V.pick = v; },
  busy(v) { const k = K(), old = k.busy[v]; delete k.busy[v]; touch(k); toast(`Đã bỏ ${old} khỏi khung này.`, () => { k.busy[v] = old; touch(k); go(); }); },
  bd(v) { flip(V.sheet.f.d, +v); }, bs(v) { flip(V.sheet.f.s, v); },
  // thời khóa biểu
  sample() { const k = K(), old = structuredClone(k); C.useSample(k); touch(k); V.paint = null; toast('Đã nạp lịch mẫu. Sửa lại cho đúng lịch lớp cậu.', () => { Object.assign(k, { tt: old.tt, times: old.times, custom: old.custom }); touch(k); go(); }); },
  paint(v) { V.paint = v || null; }, cell(v) { const k = K(); if (V.paint === 'x' || k.tt[v] === V.paint) delete k.tt[v]; else k.tt[v] = V.paint; touch(k); },
  tadd() { const a = V.sheet.f.a; if (a.length < 12) a.push(C.addMin(a.at(-1) || '17:00', V.sheet.t === 'times' ? 50 : 30)); }, tcut() { V.sheet.f.a.pop(); },
  // kiểm tra
  split(v) { const e = D.tests.find(t => t.id === v); e.split = true; touch(e); D.tasks.push(...C.reviewTasks(K(), e, sub(e.s)[0], today())); A.goplan(); },
  deltest(v) { const e = D.tests.find(t => t.id === v); e.x = 1; touch(e); toast('Đã xóa lịch kiểm tra.', () => { e.x = 0; touch(e); go(); }); },
  // tập trung
  mode(v) { if (D.run) return void openSheet('run'); V.sheet = { t: 'mode', id: v, m: find(v)?.min ?? 15 }; }, mm(v) { V.sheet.m = +v; },
  start(v) { const { id, m } = V.sheet, n = Date.now(); try { sound ??= new AudioContext(); sound.resume(); } catch { /* không có tiếng */ } D.run = { kid: D.cur, task: id, min: m, mode: v, at: n, end: n + m * 6e4, left: m * 60, saved: false }; V.sheet = { t: 'run' }; },
  pause() { const r = D.run; if (r.end) { r.left = remain(r); r.end = 0; } else r.end = Date.now() + r.left * 1000; },
  early() { const r = D.run, t = find(r.task); credit(Math.floor((r.min * 60 - remain(r)) / 60)); D.run = null; V.sheet = null; if (t && !t.done) finish(t); },
  runend(v) { const t = find(D.run.task); D.run = null; V.sheet = null; if (v && t) finish(t); },
  // căn cứ, soạn cặp
  theme(v) { K().theme = v; touch(K()); }, card(v) { const k = K(); if (C.jar(D, k) >= C.JAR) k.cards[k.theme].unshift(+v); touch(k); V.sheet = null; },
  pack(v) { const k = K(), n = C.nextSchoolDay(k, today()); if (k.bag.d !== n) k.bag = { d: n, got: [] }; flip(k.bag.got, v); touch(k); },
  // nhóm lớp, phía máy của bé
  hwtab(v) { V.hw = v; }, goclass() { V.tab = 'hw'; V.hw = 'cls'; }, fshare() { V.sheet.f.share = !V.sheet.f.share; }, cheer(v) { V.sheet = { t: 'cheer', id: v }; },
  take(v) {
    const p = cls().posts.find(p => String(p.id) === v), k = K(), x = p.data; let s = x.s;
    if (!(s in C.SUB)) { const c = k.custom.find(c => c.n === x.n); if (c) s = c.id; else { s = 'c_' + C.uid(); k.custom.push({ id: s, n: x.n || 'Môn khác' }); touch(k); } }
    if (p.kind === 'task') D.tasks.push(...C.makeTasks(k.id, { s, t: x.t, due: x.due, min: x.min }).map(t => ({ ...t, post: v }))); else D.tests.push({ id: C.uid(), kid: k.id, s, t: x.t, due: x.due, split: false, post: v, u: Date.now(), x: 0 });
    p.st = 1; p.taken++; toast(p.kind === 'task' ? 'Đã nhận. Nhớ lên lịch.' : 'Đã ghi vào lịch kiểm tra.');
  },
  sharetask(v) { const t = find(v); busy(async () => { await share('task', t, [t]); V.sheet = null; draw(); toast('Đã chia sẻ cho lớp.'); }); return false; },
  sharetest(v) { const e = D.tests.find(t => t.id === v); busy(async () => { await share('test', { ...e, min: 30 }, [e]); draw(); toast('Đã chia sẻ cho lớp.'); }); return false; },
  sharett() { const k = K(); busy(async () => { await N.rpc('class_post', { k: k.cloud, what: 'tt', d: { tt: k.tt, times: k.times, custom: k.custom } }); await fresh(); draw(); toast('Đã chia sẻ thời khóa biểu.'); }); return false; },
  usett(v) {
    const k = K(), old = structuredClone(k), x = cls().posts.find(p => String(p.id) === v).data, c = C.clean({ v: 1, kids: [{ ...k, tt: x.tt, times: x.times, custom: [...k.custom, ...x.custom.filter(a => !k.custom.some(b => b.id === a.id))] }] }).kids[0];
    Object.assign(k, { tt: c.tt, times: c.times, custom: c.custom }); touch(k); toast('Đã dùng lịch của lớp.', () => { Object.assign(k, { tt: old.tt, times: old.times, custom: old.custom }); touch(k); go(); });
  },
  say(v) { const [p, i] = v.split('|'); busy(async () => { await N.rpc('class_mark', { k: K().cloud, p: +p, state: null, say: +i }); await fresh(); V.sheet = null; draw(); toast('Đã nhắn cả lớp.'); }); return false; },
  unpost(v) { busy(async () => { await N.rpc('class_unpost', { k: K().cloud, p: +v }); await fresh(); draw(); toast('Đã gỡ khỏi nhóm lớp.'); }); return false; },
  // nhóm lớp, phía ba mẹ
  cinvite(v) { const back = 'cls', k = seen().k.id; busy(async () => { const x = await N.rpc('class_code', { k, fresh: v === 'new' }); V.sheet = { t: 'ccode', code: x.code, exp: x.exp, svg: await N.qr(N.classLink(x.code)), back }; draw(); }); return false; },
  cshare() { const url = N.classLink(V.sheet.code), text = `Mời vào nhóm lớp trên Ong Đêm Ba Mẹ. Mã nhóm: ${V.sheet.code}`; if (navigator.share) navigator.share({ text, url }).catch(() => {}); else navigator.clipboard.writeText(`${text}\n${url}`).then(() => toast('Đã chép đường dẫn.'), () => toast('Không chép được. Đọc mã cho người nhận.')); return false; },
  cok(v) { const k = seen().k.id; busy(async () => { await N.rpc('class_ok', { k, m: v }); await fresh(); draw(); }); return false; },
  cout(v) { const w = seen(), m = w.w.cls.members?.find(m => m.id === v); if (m?.active && V.sheet.sure !== v) { V.sheet.sure = v; return; } busy(async () => { await N.rpc('class_out', { k: w.k.id, m: v }); await fresh(); if (v === w.k.id) V.sheet = null; draw(); }); return false; },
  punpost(v) { const k = seen().k.id; busy(async () => { await N.rpc('class_unpost', { k, p: +v }); await fresh(); draw(); toast('Đã gỡ.'); }); return false; },
  // kết nối, phía máy của bé. Các hàm chờ mạng trả về false và tự vẽ lại.
  noted() { N.state(K()).seen.push(...N.state(K()).notes.filter(n => !n.seen_at).map(n => n.id)); N.save(); },
  lkon() { return guard(() => busy(async () => { const k = K(); await N.connect(k); save(); await fresh(); await newCode(k.cloud, 'link'); })); },
  lkcode() { return guard(() => busy(() => newCode(K().cloud, 'link'))); }, lkok(v) { return guard(() => busy(async () => { await N.rpc('guardian_ok', { k: K().cloud, p: v }); await fresh(); draw(); })); },
  lkpin() { const done = () => toast('Đã lưu mật khẩu.'); if (N.S.pin) return guard(() => askPin(true, done)); askPin(true, done); return false; },
  forgot() { const s = V.sheet; if (watched()) V.sheet = { ...s, t: 'forgot', f: { c: '' }, err: '' }; else Object.assign(s, { make: true, err: '', f: { p: '', q: '' } }); },
  lkoff() { return guard(() => { if (!V.sheet.sure) V.sheet.sure = 1; else { const k = K(); N.S.drop.push(k.cloud); delete k.cloud; N.save(); V.sheet = null; toast('Đã ngừng kết nối.'); } go(); }); },
  // kết nối, phía ba mẹ
  pkid(v) { V.pk = v; },
  psheet(v) { if (v === 'join' && V.kidHere.length) return; const k = seen()?.k, d = today(); V.sheet = { t: v, f: { cnew: () => ({ t: '' }), cjoin: () => ({ c: N.S.lop ?? '' }), cpost: () => ({ t: '', due: '' }), join: () => ({ who: N.S.label, c: '' }), padd: () => ({ s: 'toan', t: '', due: C.nextLesson(k, 'toan', d), min: 15 }) }[v]?.(), back: V.sheet?.t }; },
  jw(v) { V.sheet.f.who = v; }, ps(v) { const f = V.sheet.f, k = seen().k, d = today(); if (f.due === C.nextLesson(k, f.s, d)) f.due = C.nextLesson(k, v, d); f.s = v; },
  scan() { const { f, back, t } = V.sheet; V.sheet = { t: 'scan', back }; draw(); N.scanner($('cam'), c => { V.sheet = { t, f: { ...f, c }, back }; draw(); }).catch(() => { V.sheet = { t, f, back, err: 'Không mở được máy ảnh. Nhập mã bằng tay cũng được.' }; draw(); }); return false; },
  psay(v) { const [kind, id] = v.split('|'); V.sheet = { t: 'psay', kind, id }; },
  pnote(v) { const [what, tk, i] = v.split('|'); busy(async () => { const x = await N.rpc('note_add', { k: seen().k.id, what, tk, m: P.SAYS[what]?.[i] ?? '' }); await fresh(); V.sheet = null; draw(); toast(x === 'already' ? 'Người khác vừa làm việc này rồi.' : 'Đã gửi.'); }); return false; },
  pok(v) { const [k, p] = v.split('|'); busy(async () => { await N.rpc('guardian_ok', { k, p }); await fresh(); draw(); }); return false; }, pno(v) { const [k, p] = v.split('|'); busy(async () => { await N.rpc('guardian_out', { k, p }); await fresh(); draw(); }); return false; },
  pforgot(v) { busy(async () => { await newCode(v, 'pset'); V.sheet.pw = 1; draw(); }); return false; },
  pinv(v) { busy(() => newCode(v, 'pset')); return false; },
  pout(v) { if (V.sheet.sure !== v) { V.sheet.sure = v; return; } busy(async () => { const me = N.S.watch[v].guardians.find(g => g.me); await N.rpc('guardian_out', { k: v, p: me.id }); await fresh(); V.sheet = null; draw(); }); return false; },
  // cài đặt
  kid(v) { D.cur = v; V.pick = V.paint = null; }, newkid() { V.sheet = null; V.setup = { name: '', grade: 4, theme: 'gar', color: 'do' }; V.adding = true; }, grade(v) { K().grade = +v; touch(K()); },
  delkid() { return K().cloud ? guard(() => { A.wipe(); go(); }) : A.wipe(); },
  wipe() { if (!V.sheet.sure) { V.sheet.sure = 1; return; } const id = D.cur; if (K().cloud) { N.S.drop.push(K().cloud); N.save(); } for (const p of [K().photo, ...D.tasks.filter(t => t.kid === id).map(t => t.photo)]) if (p) DB.delPix(p).catch(() => {}); D.kids = D.kids.filter(k => k.id !== id); for (const n of ['tasks', 'tests', 'focus']) D[n] = D[n].filter(r => r.kid !== id); if (D.run?.kid === id) D.run = null; D.cur = D.kids[0]?.id ?? null; V.sheet = null; V.tab = 'home'; },
  backup() { backup(); return false; }, print() { printWeek(); return false; },
};
const forms = {
  setup() { const s = V.setup, n = s.name.trim(); if (!n) { s.err = 1; return; } const k = C.newKid(n, s.grade, s.theme, s.color); D.kids.push(k); D.cur = k.id; V.adding = false; V.tab = 'home'; V.setup = { name: '', grade: 4, theme: 'gar', color: 'do' }; navigator.storage?.persist?.().catch(() => {}); },
  me() { const s = V.sheet, n = s.f.name.trim(), k = K(); if (!n) return s.err = 'Chưa có tên.'; k.name = n; k.color = s.f.color; touch(k); V.sheet = { t: 'kids' }; },
  task() {
    const s = V.sheet, f = s.f; if (!f.t.trim()) return s.err = 'Ghi việc cần làm trước đã.'; if (!f.due) return s.err = 'Chọn hạn chót đã.';
    if (f.link.trim()) { const l = C.safeLink(/^https?:\/\//i.test(f.link.trim()) ? f.link.trim() : 'https://' + f.link.trim()); if (!l) return s.err = 'Đường dẫn chưa đúng.'; f.link = l; } else f.link = '';
    if (s.id) { const t = find(s.id); Object.assign(t, { ...f, t: f.t.trim() }); if (t.plan && !t.done && !C.canPlan(t, t.plan.d, today())) t.plan = null; touch(t); } else { const own = C.makeTasks(D.cur, f); D.tasks.push(...own); toast('Đã nhận nhiệm vụ.'); if (f.share && cls()) busy(async () => { await share('task', { ...f, t: f.t.trim() }, own); draw(); toast('Đã nhận và chia sẻ cho lớp.'); }); }
    V.sheet = s.back ? { t: s.back } : null;
  },
  test() { const s = V.sheet, f = s.f; if (!f.due || f.due < today()) return s.err = 'Chọn ngày kiểm tra đã.'; D.tests.push({ id: C.uid(), kid: D.cur, s: f.s, t: f.t.trim(), due: f.due, split: false, u: Date.now(), x: 0 }); V.sheet = null; },
  busy() { const s = V.sheet, f = s.f, k = K(); if (!f.t.trim() || !f.d.length || !f.s.length) return s.err = 'Cần đủ tên, ngày và giờ.'; for (const d of f.d) for (const x of f.s) k.busy[`${d}-${x}`] = f.t.trim(); touch(k); V.sheet = null; },
  times() { const s = V.sheet, a = s.f.a; if (a.some((t, i) => !t || i && t <= a[i - 1])) return s.err = 'Giờ tiết sau phải muộn hơn tiết trước.'; const k = K(); k.times = a; for (const c of Object.keys(k.tt)) if (+c.split('-')[1] >= a.length) delete k.tt[c]; touch(k); V.sheet = null; },
  slots() { const s = V.sheet, a = [...new Set(s.f.a)].filter(Boolean).sort(); if (!a.length) return s.err = 'Cần ít nhất một khung giờ.'; const k = K(); k.slots = a; touch(k); V.sheet = null; },
  pin() {
    const s = V.sheet, { p, q } = s.f; if (!/^\d{4}$/.test(p)) return s.err = 'Mật khẩu gồm đúng 4 số.';
    if (s.make && p !== q) return s.err = 'Hai lần nhập chưa giống nhau.';
    busy(async () => {
      if (s.make) await N.setPin(p); else if (!await N.checkPin(p)) { const m = N.pinWait(); s.err = m ? `Nhập sai nhiều lần. Thử lại sau ${m} phút.` : 'Mật khẩu chưa đúng.'; s.f.p = ''; draw(); $('pn')?.focus(); return; }
      if (V.sheet !== s) return; V.open = true; V.sheet = s.prev; draw(); V.busy = false; await s.then();
    });
  },
  forgot() {
    const s = V.sheet, c = N.readCode(s.f.c); if (!c) return s.err = 'Mã gồm 6 chữ và số.';
    busy(async () => { try { await N.proveParent(c); } catch (e) { s.err = e.message === 'bad_code' ? 'Mã không đúng hoặc đã hết hạn. Tạo mã mới trên điện thoại của ba mẹ.' : N.explain(e); draw(); return; } V.sheet = { ...s, t: 'pin', make: true, f: { p: '', q: '' }, err: '' }; draw(); $('pn').focus(); });
  },
  join() {
    const s = V.sheet, f = s.f, c = N.readCode(f.c); if (!f.who) return s.err = 'Chọn bạn là ai với bé đã.'; if (!c) return s.err = /^\d{4}$/.test(f.c.trim()) ? 'Đây có vẻ là mật khẩu 4 số, chỉ dùng trên máy của con. Ở đây cần mã nối 6 ký tự: trên máy của con vào Cài đặt, Kết nối ba mẹ, tạo mã.' : 'Mã nối có 6 ký tự, xem dưới hình vuông trên máy của con.';
    busy(async () => { let x; try { x = await N.rpc('code_use', { c, who: f.who }, true); } catch (e) { s.err = N.explain(e); draw(); return; } N.S.label = f.who; N.save(); navigator.storage?.persist?.().catch(() => {}); await fresh(); V.pk = x.kid; V.sheet = null; draw(); toast(x.active ? 'Đã kết nối.' : 'Đã gửi yêu cầu, chờ người nối trước đồng ý.'); });
  },
  padd() {
    const s = V.sheet, f = s.f; if (!f.t.trim()) return s.err = 'Ghi việc cần làm trước đã.'; if (!f.due || f.due < today()) return s.err = 'Chọn hạn nộp đã.';
    busy(async () => { const k = seen().k; for (const t of C.makeTasks(k.id, f)) await N.rpc('task_add', { k: k.id, s: t.s, t: t.t, due: t.due, min: t.min }); if (f.share) await N.rpc('class_post', { k: k.id, what: 'task', d: { s: f.s, n: f.s in C.SUB ? '' : C.subject(k, f.s)[0], t: f.t.trim(), due: f.due, min: f.min } }); await fresh(); V.sheet = null; draw(); toast(`Đã gửi cho ${k.name}${f.share ? ' và cả lớp' : ''}.`); });
  },
  cnew() { const s = V.sheet, k = seen().k.id, nm = s.f.t.trim(); if (!nm) return s.err = 'Đặt tên nhóm trước đã.'; busy(async () => { await N.rpc('class_new', { k, nm }); await fresh(); }).then(() => { if (seen().w.cls?.active) A.cinvite(''); }); },
  cjoin() { const s = V.sheet, k = seen().k.id, c = N.readCode(s.f.c); if (!c) return s.err = 'Mã gồm 6 chữ và số.'; busy(async () => { try { await N.rpc('class_join', { k, c }); } catch (e) { s.err = N.explain(e); draw(); return; } N.S.lop = ''; await fresh(); V.sheet = null; draw(); toast(seen().w.cls?.active ? 'Đã vào nhóm.' : 'Đã gửi yêu cầu, chờ một phụ huynh trong nhóm đồng ý.'); }); },
  cpost() { const s = V.sheet, k = seen().k.id; if (!s.f.t.trim()) return s.err = 'Ghi nội dung trước đã.'; busy(async () => { await N.rpc('class_post', { k, what: 'adult', d: { t: s.f.t, due: s.f.due } }); await fresh(); V.sheet = { t: 'cls' }; draw(); toast('Đã đăng cho cả nhóm.'); }); },
  custom() { const s = V.sheet, n = s.f.t.trim(); if (!n) return s.err = 'Nhập tên môn đã.'; const id = 'c_' + C.uid(); K().custom.push({ id, n }); touch(K()); V.paint = id; V.sheet = null; },
};

/* ---------- In, sao lưu, ảnh ---------- */
const printWeek = () => {
  const k = K(), all = tasks(), days = C.DAY.map((_, i) => C.addDays(V.week, i)), cell = (d, i, s) => [k.busy[`${i}-${s}`], ...all.filter(t => t.plan?.d === d && t.plan.s === s).map(t => (t.done ? '☑ ' : '☐ ') + t.t)].filter(Boolean).map(esc).join('<br>');
  const row = (h, f) => `<tr><th>${h}</th>${days.map(f).join('')}</tr>`, open = C.sortTasks(all.filter(t => !t.done && !C.planOf(t, today())));
  $('print').innerHTML = `<h1>Tuần của ${esc(k.name)}, ${C.short(days[0])} đến ${C.short(days[6])}</h1><table><thead>${row('', (d, i) => `<th>${C.DAY[i]} ${C.short(d)}</th>`)}</thead><tbody>${k.times.map((t, n) => row(t, (_, i) => { const s = k.tt[`${i}-${n}`]; return `<td ${s ? `style="background:${sub(s)[1]}"` : ''}>${s ? esc(sub(s)[0]) : ''}</td>`; })).join('')}<tr><th colspan="8">Tự học</th></tr>${k.slots.map(s => row(s, (d, i) => `<td class="tall">${cell(d, i, s)}</td>`)).join('')}</tbody></table>${open.length ? `<p><b>Chưa lên lịch:</b> ${open.map(t => `${esc(t.t)} (${C.dueText(t.due, today()).toLowerCase()})`).join('; ')}</p>` : ''}`;
  window.print();
};
const backup = async () => {
  try {
    const pix = {}; for (const id of new Set([...D.kids, ...D.tasks].map(r => r.photo).filter(Boolean))) { const u = await DB.getPix(id); if (u) pix[id] = u; }
    const file = new File([JSON.stringify({ ...D, run: null, pix })], `ong-cham-${today()}.json`, { type: 'application/json' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) return void await navigator.share({ files: [file] });
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); toast('Đã lưu bản sao.');
  } catch (e) { if (e.name !== 'AbortError') toast('Chưa lưu được bản sao.'); }
};
const restore = async file => {
  try {
    const o = JSON.parse(await file.text()), next = C.clean(o); if (!next.kids.length) throw new Error('Bản sao lưu này trống.');
    for (const [id, u] of Object.entries(o.pix ?? {})) if (/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(u)) await DB.putPix(id, u);
    const old = D; D = next; for (const x of Object.values(N.S.kids)) x.ver = 0; N.save(); V.sheet = null; V.adding = false; V.tab = 'home'; V.pix = {}; go(); toast(`Đã khôi phục ${next.kids.length} bạn.`, () => { D = old; go(); });
  } catch (e) { toast(e instanceof SyntaxError ? 'Tệp này không phải bản sao lưu của Ong Đêm.' : e.message); }
};
const photo = async (file, set) => { try { const url = await DB.shrink(file), id = C.uid(); await DB.putPix(id, url); V.pix[id] = url; set(id); draw(); } catch { toast('Không đọc được ảnh này.'); } };

/* ---------- Sự kiện ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (b) { if (A[b.dataset.a](b.dataset.v) !== false) go(); } else if (e.target.id === 'sheet' && V.sheet?.t !== 'run' && V.sheet?.t !== 'feel') { A.close(); draw(); }
});
document.addEventListener('submit', e => { e.preventDefault(); if (V.sheet) V.sheet.err = ''; forms[e.target.dataset.form](); go(); });
document.addEventListener('input', e => {
  const t = e.target, f = V.sheet ? V.sheet.f : V.setup;
  if (t.dataset.f) f[t.dataset.f] = t.value; if (t.dataset.i) f.a[+t.dataset.i] = t.value;
  if (t.id === 'lim') { K().limit = +t.value; $('lv').textContent = t.value; }
});
document.addEventListener('change', e => {
  const t = e.target, file = t.files?.[0];
  if (t.id === 'lim') { touch(K()); go(); } if (t.id === 'fdue') draw(); if (!file) return;
  if (t.id === 'restore') linked() ? guard(() => restore(file)) : restore(file);
  if (t.id === 'ttphoto') photo(file, id => { const k = K(); if (k.photo) DB.delPix(k.photo).catch(() => {}); k.photo = id; touch(k); save(); });
  if (t.id === 'fphoto') { const s = V.sheet; photo(file, id => { s.f.photo = id; }); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && V.sheet) { A.close(); draw(); } });
let drag = null;
document.addEventListener('dragstart', e => { const b = e.target.closest?.('[draggable]'); if (!b) return; drag = b.dataset.v; e.dataTransfer.setData('text/plain', drag); });
document.addEventListener('dragover', e => { if (drag && e.target.closest('[data-a=place]')) e.preventDefault(); });
document.addEventListener('drop', e => { const b = drag && e.target.closest('[data-a=place]'); if (!b) return; e.preventDefault(); const [d] = b.dataset.v.split('|'), t = find(drag); if (C.canPlan(t, d, today())) { V.pick = drag; A.place(b.dataset.v); } else toast(`Hạn chót là ${C.dayName(t.due, today())}. Chọn ngày sớm hơn.`); });
document.addEventListener('dragend', () => { if (drag) { drag = null; V.pick = null; go(); } });
const wake = () => { if (document.hidden) { V.open = false; return; } tick(); if (!V.sheet && !V.adding && !drag && (K() || parent())) draw(); };
document.addEventListener('visibilitychange', wake); setInterval(wake, 30000); setInterval(tick, 500);
setInterval(() => document.hidden || sync(), 20000); setInterval(watchCode, 4000); document.addEventListener('visibilitychange', () => document.hidden || sync()); addEventListener('online', () => sync());

/* ---------- Khởi động ---------- */
try { const saved = await DB.read(); if (saved) { D = C.clean(saved); if (saved.run && D.kids.some(k => k.id === saved.run.kid)) D.run = saved.run; } } catch { toast('Không đọc được dữ liệu đã lưu trên máy.'); }
await N.load().catch(() => {});
if (parent()) { V.kidHere = D.kids.map(k => k.name); D = C.blank(); } // chỉ để biết đây có phải máy của bé không
if (location.hash.startsWith('#noi=')) { const c = N.readCode(location.hash); if (!parent()) location.replace(N.link(c)); else { history.replaceState(null, '', location.pathname); if (c && !V.kidHere.length) V.sheet = { t: 'join', f: { who: N.S.label, c } }; } }
if (location.hash.startsWith('#lop=')) { const c = N.readCode(location.hash); if (!parent()) location.replace(N.classLink(c)); else { history.replaceState(null, '', location.pathname); if (c) { N.S.lop = c; N.save(); if (seen() && !seen().w.cls) V.sheet = { t: 'cjoin', f: { c } }; } } }
addEventListener('hashchange', () => /^#(noi|lop)=/.test(location.hash) && location.reload());
draw(); tick(); sync();
if ('serviceWorker' in navigator) navigator.serviceWorker.register(N.ROOT + 'sw.js').then(r => {
  const ask = w => w && toast('Ong Đêm có bản mới.', () => { w.postMessage('go'); }, 'Cập nhật');
  if (r.waiting && navigator.serviceWorker.controller) ask(r.waiting);
  r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w); }); });
  let had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) location.reload(); had = true; });
}).catch(() => {});
