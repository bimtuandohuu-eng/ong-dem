// Nhóm lớp. Chỉ tạo HTML và tra cứu; hành động nằm trong app.js, quyền nằm ở supabase/03_nhom_lop.sql.
import * as C from './core.js';
// Trẻ chỉ gửi được các câu này (gửi số thứ tự), không gõ tin nhắn tự do. Thêm câu mới thì sửa cả giới hạn cheer trong SQL.
export const CHEER = ['Tôi hạ xong rồi, tới lượt các cậu!', 'Bài này nhanh lắm.', 'Bài này khó, nên làm sớm.', 'Ai chưa làm thì làm cùng tôi nhé.'];
const names = a => a.length > 4 ? `${a.slice(0, 4).join(', ')} và ${a.length - 4} bạn nữa` : a.join(', ');
export const open = (cls, d) => cls?.active ? cls.posts.filter(p => (p.kind === 'task' || p.kind === 'test') && p.data.due >= d).sort((a, b) => a.data.due.localeCompare(b.data.due)) : [];
export const fresh = (cls, d) => open(cls, d).filter(p => !p.st && !p.mine);
// Tên và màu của môn trong bài chia sẻ: môn riêng thì lấy tên người đăng gửi kèm
export const sub = p => C.SUB[p.data.s] ?? [p.data.n || 'Môn khác', '#c4b8c6', 'star'];
const icon = (p, I) => `<i class="ico" style="background:${sub(p)[1]}">${I(sub(p)[2], 23)}</i>`;
const title = (p, esc) => p.kind === 'test' ? `Kiểm tra ${esc(sub(p)[0])}${p.data.t ? ', ' + esc(p.data.t) : ''}` : esc(p.data.t);
const by = (p, esc) => esc(p.label ? `${p.label} của ${p.by}` : p.by);

export const kidPage = (cls, k, d, { B, I, esc, say }) => {
  const list = open(cls, d), tt = cls.posts.find(p => p.kind === 'tt');
  return `<p class="sm gap">${cls.members.length} bạn: ${esc(names(cls.members.map(m => m.me ? 'cậu' : m.name)))}</p>
  ${list.length ? `<div class="card"><ul>${list.map(p => `<li class="hw">${icon(p, I)}<div class="g txt"><b>${title(p, esc)}</b><span class="sm">${p.kind === 'test' ? C.longDay(p.data.due) : `${C.dueText(p.data.due, d)}, ${p.data.min} phút`}, ${p.mine ? 'cậu' : by(p, esc)} chia sẻ</span>${p.kind === 'task' && p.taken ? `<span class="sm ok">${p.taken} bạn đã nhận${p.done.length ? `. Đã hạ: ${esc(names(p.done))}` : ''}</span>` : ''}${p.say.map(x => `<span class="sm">${x.me ? 'Cậu' : esc(x.n)}: ${CHEER[x.c] ?? ''}</span>`).join('')}</div>
    <div class="acts">${p.st ? `<span class="pill">${p.st === 2 ? 'Đã hạ' : 'Đã nhận'}</span>` : B('take', p.id, 'Nhận', 'chip')}${p.say.some(x => x.me) ? '' : B('cheer', p.id, 'Nhắn lớp', 'chip')}${p.mine ? B('unpost', p.id, I('trash', 20), 'x', 'aria-label="Gỡ bài chia sẻ"') : ''}</div></li>`).join('')}</ul></div>` : say('Lớp chưa chia sẻ bài nào. Ghi nhiệm vụ mới rồi bật Chia sẻ cho lớp.')}
  <div class="card"><h3>Thời khóa biểu của lớp</h3>${tt ? `<p class="sm gap">${tt.mine ? 'Cậu' : by(tt, esc)} chia sẻ</p><div class="tags">${tt.mine ? '' : B('usett', tt.id, 'Dùng lịch này', 'btn')}${C.hasTT(k) ? B('sharett', '', 'Thay bằng lịch của tôi', 'chip') : ''}</div>` : `<p class="sm gap">Chưa có ai chia sẻ.</p>${C.hasTT(k) ? B('sharett', '', 'Chia sẻ lịch của tôi', 'btn') : ''}`}</div>`;
};
export const cheerSheet = (p, { B }) => CHEER.map((x, i) => i || p?.st === 2 ? B('say', `${p?.id}|${i}`, x, 'chip') : '').join('');

const line = (p, h, d) => { const { B, I, esc } = h; return `<li class="hw"><div class="g txt"><b>${esc(p.data.t)}</b><span class="sm">${p.data.due ? `<span class="${p.data.due >= d && p.data.due <= C.addDays(d, 1) ? 'late' : ''}">${C.longDay(p.data.due)}</span>, ` : ''}${by(p, esc)}</span></div>${B('punpost', p.id, I('trash', 20), 'x', `aria-label="Gỡ ${esc(p.data.t)}"`)}</li>`; };
const board = (cls, d) => cls.posts.filter(p => p.kind === 'adult' && !(p.data.due && p.data.due < d));
// Thẻ trên trang theo dõi của ba mẹ
export const card = (v, d, invite, h) => {
  const { B, esc } = h, cls = v.w.cls, wait = cls?.active ? cls.members.filter(m => !m.active).length : 0;
  if (!cls) return `<div class="card"><h3>Nhóm lớp</h3><p class="sm gap">${invite ? `Có lời mời, mã ${esc(invite)}.` : 'Các nhà cùng lớp chia sẻ bài tập, lịch kiểm tra, thời khóa biểu và nhắc nhau việc chung.'}</p><div class="tags">${B('psheet', 'cjoin', invite ? 'Vào nhóm' : 'Vào nhóm bằng mã', invite ? 'btn v' : 'chip')}${B('psheet', 'cnew', 'Tạo nhóm mới', 'chip')}</div></div>`;
  if (!cls.active) return `<div class="card"><h3>Nhóm lớp ${esc(cls.name)}</h3><p class="sm gap">Đang chờ một phụ huynh trong nhóm đồng ý.</p>${B('cout', v.k.id, 'Rút yêu cầu', 'chip')}</div>`;
  const b = board(cls, d).slice(0, 3); return `<div class="card"><h3>Nhóm lớp ${esc(cls.name)}</h3>${b.length ? `<ul>${b.map(p => line(p, h, d)).join('')}</ul>` : '<p class="sm">Chưa có việc chung nào.</p>'}${B('psheet', 'cls', wait ? `Mở nhóm, ${wait} nhà chờ duyệt` : 'Mở nhóm', `btn w gap2 ${wait ? 'v' : ''}`)}</div>`;
};
export const sheet = (v, d, sure, h) => {
  const { B, I, esc } = h, cls = v.w.cls, wait = cls.members.filter(m => !m.active), b = board(cls, d), list = open(cls, d);
  return `${wait.map(m => `<div class="card"><b>${esc(m.who)} của ${esc(m.name)} muốn vào nhóm</b><p class="sm">Chỉ đồng ý khi bạn biết nhà này.</p><div class="row foot">${B('cok', m.id, 'Đồng ý', 'btn v')}${B('cout', m.id, 'Từ chối', 'btn n')}</div></div>`).join('')}
  <div class="card"><h3>Việc chung của ba mẹ</h3>${b.length ? `<ul>${b.map(p => line(p, h, d)).join('')}</ul>` : '<p class="sm">Họp phụ huynh, đóng góp, đồ cần mang... Các con không thấy phần này.</p>'}${B('psheet', 'cpost', 'Thêm việc chung', 'btn w gap2')}</div>
  <div class="card"><h3>Bài các con chia sẻ</h3>${list.length ? `<ul>${list.map(p => `<li class="hw">${icon(p, I)}<div class="g txt"><b>${title(p, esc)}</b><span class="sm">${C.dueText(p.data.due, d)}, ${by(p, esc)} chia sẻ</span><span class="sm ${p.st ? 'ok' : ''}">${esc(v.k.name)} ${['chưa nhận', p.kind === 'test' ? 'đã ghi lịch' : 'đã nhận, chưa xong', 'đã xong'][p.st]}${p.done.length ? `. Đã xong: ${esc(names(p.done))}` : ''}</span></div>${B('punpost', p.id, I('trash', 20), 'x', 'aria-label="Gỡ bài này"')}</li>`).join('')}</ul>` : '<p class="sm">Chưa có bài nào còn hạn.</p>'}</div>
  <div class="card"><h3>${cls.members.filter(m => m.active).length} bé trong nhóm</h3><ul class="gd">${cls.members.filter(m => m.active).map(m => `<li class="row"><span class="g">${esc(m.name)}${m.me ? ' (con bạn)' : ''}</span>${cls.boss && !m.me ? B('cout', m.id, sure === m.id ? 'Chạm lần nữa' : 'Đưa ra', `chip ${sure === m.id ? 'no' : ''}`) : ''}</li>`).join('')}</ul>${B('cinvite', '', 'Mời nhà khác', 'btn v w gap2')}</div>
  ${B('cout', v.k.id, sure === v.k.id ? 'Chạm lần nữa: rời nhóm và gỡ bài đã đăng' : `Đưa ${esc(v.k.name)} ra khỏi nhóm`, `chip ${sure === v.k.id ? 'no' : ''}`)}`;
};
export const privacy = name => `<p class="sm gap">Các nhà trong nhóm thấy tên ${name}, bài ${name} chia sẻ và bài chung nào ${name} đã nhận hoặc làm xong. Bài tự ghi mà không chia sẻ, lịch riêng và số phút học thì không ai trong nhóm thấy. Mỗi bé vào một nhóm lớp.</p>`;
