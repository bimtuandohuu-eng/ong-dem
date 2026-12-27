// Màn hình của ba mẹ. Chỉ tạo HTML; hành động nằm trong app.js.
import * as C from './core.js';
import * as L from './lop.js';
import * as X from './story.js';
export const ROLES = ['Ba', 'Mẹ', 'Ông', 'Bà', 'Cô chú'];
export const SAYS = {
  nhac: ['Con xếp giờ làm bài này nhé.', 'Con làm xong thì nhớ đánh dấu nhé.', 'Có chỗ nào khó, con gọi ba mẹ giúp nhé.'],
  khen: ['Giỏi lắm!', 'Hôm nay con đã rất cố gắng.', 'Con tự sắp xếp tốt lắm.'],
};
// Phân loại một bài: thứ tự này cũng là thứ tự cần chú ý
export const status = (t, d) => t.done ? 'done' : t.due < d ? 'late' : !C.planOf(t, d) && t.due <= C.addDays(d, 1) ? 'risk' : C.planOf(t, d) ? 'plan' : t.plan ? 'miss' : 'free';
const NAME = { late: 'Chưa xếp giờ', risk: 'Gấp, chưa xếp giờ', miss: 'Trượt giờ, chưa xếp lại', free: 'Chưa xếp giờ' };
const clock = s => { const d = new Date(s), t = C.iso(new Date()), i = C.iso(d); return `${C.hm(d)}${i === t ? '' : ' ' + (i === C.addDays(t, -1) ? 'hôm qua' : C.short(i))}`; };
export const summary = (v, d) => {
  const all = C.tasksOf(v.D, v.k), of = s => all.filter(t => s.includes(status(t, d))), mon = C.monday(d);
  return { hot: C.sortTasks(of(['late', 'risk'])), open: C.sortTasks(of(['miss', 'free', 'plan'])), done: C.sortTasks(all.filter(t => t.done && C.iso(new Date(t.done)) >= C.addDays(d, -6))),
    week: C.DAY.map((_, i) => C.minutes(v.D, v.k, C.addDays(mon, i))), doneWeek: all.filter(t => t.done && C.iso(new Date(t.done)) >= mon).length };
};
export const page = ({ views, waits, cur, kids, home, invite, d, at, h }) => {
  const { B, I, esc, bee, help, ico, gear, dot, install } = h, v = views.find(x => x.k.id === cur) ?? views[0];
  const top = `<div class="row hd"><button type="button" class="av" data-a="psheet" data-v="pset" aria-label="Cài đặt của ba mẹ">${bee(46)}</button><div class="g"><h1>Bài của con</h1><p class="sm">${at ? `Cập nhật lúc ${clock(at)}` : C.longDay(d)}</p></div>${gear('psheet', 'pset')}${help('watch')}</div>`;
  const wait = waits ? `<div class="card"><b>Đang chờ duyệt</b><p class="sm">Người đã nối trước với bé cần mở app và bấm Đồng ý. Nếu người đó mất máy, sau 24 giờ có thể duyệt trên máy của bé.</p></div>` : '';
  if (!v && kids.length) return `${top}<div class="card"><h3>Đây là máy của ${kids.map(esc).join(', ')}</h3><p>Trang này dành cho điện thoại của ba mẹ, không dùng trên máy của con.</p><p class="sm foot">Nếu đây đúng là máy của ba mẹ và bé chỉ được tạo để dùng thử, hãy mở trang của con, vào Cài đặt, bấm Phút học, lớp, sao lưu, xóa, xóa bé rồi quay lại.</p><a class="btn w" href="${home}">Về trang của con</a></div>`;
  if (!v) return `${top}${wait}${invite ? `<div class="card"><h3>Lời mời vào nhóm lớp</h3><p>Mã nhóm: <b>${esc(invite)}</b></p><p class="sm">Đã cài app thì mở từ biểu tượng ong xanh, vào mục Nhóm lớp và nhập mã này. Chưa cài thì nối với máy của con trước.</p></div>` : ''}<div class="card"><h3>${waits ? 'Nối thêm bé khác' : 'Nối với máy của con'}</h3>${install ? `<p><b>Trên điện thoại này: cài app trước</b></p>${install}<p class="foot"><b>Sau đó, trên máy của con</b></p>` : ""}<ol class="steps"><li>Mở Ong Đêm trên máy của con, bấm <b>Cài đặt</b> ở góc trên bên phải.</li><li>Bấm <b>Kết nối ba mẹ</b>, rồi <b>Ba mẹ đồng ý, tạo mã nối</b>.</li><li>Trên điện thoại này, bấm nút dưới đây để quét hình hoặc gõ mã 6 ký tự.</li><li>Nối xong, máy của con sẽ mời ba mẹ đặt mật khẩu 4 số. Mật khẩu đó chỉ dùng trên máy của con.</li></ol>${B('psheet', 'join', 'Nhập hoặc quét mã', 'btn v w')}</div><p class="sm">Trang này chỉ dành cho người lớn. <a href="${home}">Con dùng trang riêng ở đây.</a></p>`;
  const s = summary(v, d), k = v.k, asks = v.w.guardians.filter(g => !g.active), exams = C.testsOf(v.D, k, d).slice(0, 4), past = C.pastTests(v.D, k, d).filter(e => e.lv).slice(0, 5), pts = X.points(v.D, k, d), road = X.road(k, pts.total), max = Math.max(k.limit, ...s.week);
  const note = (t, kind) => v.w.notes.findLast(n => n.task === t.id && n.kind === kind);
  const row = t => {
    const st = status(t, d), p = C.planOf(t, d), n = note(t, 'nhac'), fresh = n && Date.now() - new Date(n.at) < 108e5, praise = note(t, 'khen'), seen = note(t, 'xem');
    const log = t.done ? [seen && `${esc(seen.label)} đã xem`, praise && `${esc(praise.label)} đã khen`] : [n && `${esc(n.label)} đã nhắc lúc ${clock(n.at)}${n.seen_at ? ', con đã đọc' : ''}`];
    return `<li class="hw">${ico(t.s, k)}<div class="g txt"><b>${esc(t.t)}</b><span class="sm">${t.done ? `Xong lúc ${clock(t.done)}` : `<span class="${st === 'late' || st === 'risk' ? 'late' : ''}">${C.dueText(t.due, d)}</span>, ${t.min} phút`}${t.by ? `, ${esc(t.by)} thêm` : ''}</span><span class="sm">${t.done ? '' : p ? `Sẽ làm ${C.dayName(p.d, d)} lúc ${p.s}` : NAME[st]}</span>${log.filter(Boolean).map(x => `<span class="sm ok">${x}</span>`).join('')}</div>
    <div class="acts">${t.done ? (seen ? '' : B('pnote', `xem|${t.id}`, 'Đã xem', 'chip')) + (praise ? '' : B('psay', `khen|${t.id}`, 'Khen', 'chip')) : fresh ? '' : B('psay', `nhac|${t.id}`, 'Nhắc', 'chip')}</div></li>`;
  };
  const box = (t, list, none) => list.length || none ? `<div class="card"><h3>${t}${list.length ? `, ${list.length}` : ''}</h3>${list.length ? `<ul>${list.map(row).join('')}</ul>` : `<p class="sm">${none}</p>`}</div>` : '';
  return `${top}${views.length > 1 ? `<div class="tags gap">${views.map(x => { const n = summary(x, d).hot.length; return B('pkid', x.k.id, `${dot(x.k.color)}${esc(x.k.name)}${n ? `, ${n} việc gấp` : ''}`, 'chip', `aria-pressed="${x === v}"`); }).join('')}</div>` : `<h2 class="gap">${dot(k.color)}${esc(k.name)}, lớp ${k.grade}</h2>`}${wait}
  ${asks.map(g => `<div class="card"><b>${esc(g.label)} muốn theo dõi ${esc(k.name)}</b><p class="sm">Chỉ đồng ý khi bạn biết chắc người này là ai.</p><div class="row foot">${B('pok', `${k.id}|${g.id}`, 'Đồng ý', 'btn v')}${B('pno', `${k.id}|${g.id}`, 'Từ chối', 'btn n')}</div></div>`).join('')}
  <div class="two"><div>${box('Cần chú ý', s.hot, 'Không có bài nào quá hạn hay sát hạn mà chưa xếp giờ.')}${box('Chưa xong', s.open)}${box('Xong trong 7 ngày qua', s.done)}</div>
  <div>${B('psheet', 'padd', 'Thêm bài cô giao', 'btn w gap')}
  <div class="card"><h3>Tuần này</h3><p>Xong ${s.doneWeek} bài, tập trung ${s.week.reduce((a, b) => a + b, 0)} phút.</p><div class="bars">${s.week.map((m, i) => `<div><small>${m || ''}</small><i style="height:${Math.round(m / max * 70)}px"></i><span class="${C.addDays(C.monday(d), i) === d ? 'now' : ''}">${C.DAY[i]}</span></div>`).join('')}</div><p class="sm">Mức tối đa đã đặt: ${k.limit} phút mỗi ngày.</p></div>
  ${exams.length ? `<div class="card"><h3>Sắp kiểm tra</h3><ul>${exams.map(e => `<li class="hw">${ico(e.s, k)}<div class="g txt"><b>${esc(C.subject(k, e.s)[0])}${C.testName(e) ? ', ' + esc(C.testName(e)) : ''}</b><span class="sm">${C.longDay(e.due)}${e.split ? ', đã chia buổi ôn' : ''}</span></div></li>`).join('')}</ul></div>` : ''}
  ${past.length ? `<div class="card"><h3>Kết quả con ghi</h3><ul>${past.map(e => `<li class="hw">${ico(e.s, k)}<div class="g txt"><b>${esc(C.subject(k, e.s)[0])}${C.testName(e) ? ', ' + esc(C.testName(e)) : ''}</b><span class="sm">${C.short(e.due)}${e.learn ? `. Con tự rút ra: ${esc(e.learn)}` : ''}</span></div><span class="pill">${e.score !== null ? String(e.score).replace('.', ',') : C.LV[e.lv]}</span></li>`).join('')}</ul></div>` : ''}
  <div class="card"><h3>Hành trình của con</h3><p>${pts.total} điểm, ${road.read ? `đã đọc ${road.read} trên 10 chương truyện ${X.STORY[k.theme].name}` : `chưa đọc chương nào của truyện ${X.STORY[k.theme].name}`}.</p><p class="sm foot">Điểm chỉ để mở truyện, tính từ những gì con tự đánh dấu. Hỏi con chuyện tới đâu rồi là một cách khen hay.</p></div>
  ${L.card(v, d, invite, h)}
  <p class="sm">Máy của ${esc(k.name)} gửi dữ liệu lần cuối lúc ${clock(v.w.seen)}. App chỉ biết những gì con tự đánh dấu.</p></div></div>`;
};
