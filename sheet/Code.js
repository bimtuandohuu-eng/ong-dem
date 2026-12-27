// Chép dữ liệu Ong Đêm từ Supabase sang Google Sheet này mỗi đêm. Chỉ chép một chiều: sửa trong Sheet không ảnh hưởng app.
const MAY_CHU = 'https://trhucutenrmzaziikgpp.supabase.co', KHOA_CONG_KHAI = 'sb_publishable_k0foVaq36ncG8TIpHuiDug_pSnsSjB0';
const MON = {toan:'Toán',tv:'Tiếng Việt',van:'Ngữ văn',anh:'Tiếng Anh',kh:'Khoa học',khtn:'KHTN',sd:'Sử và Địa',dd:'Đạo đức',cd:'GDCD',tin:'Tin học',cn:'Công nghệ',nhac:'Âm nhạc',mt:'Mĩ thuật',td:'Thể dục',hd:'Trải nghiệm'}; // giống SUB trong app/js/core.js
const TRANG = {
  'Bé': ['Tên', 'Lớp', 'Người theo dõi', 'Tối đa phút mỗi ngày', 'Kết nối từ', 'Máy của bé mở gần nhất'],
  'Bài tập': ['Bé', 'Môn', 'Việc', 'Hạn nộp', 'Phút', 'Xếp ngày', 'Xếp giờ', 'Xong lúc', 'Tình trạng', 'Người thêm'],
  'Kiểm tra': ['Bé', 'Môn', 'Nội dung', 'Ngày'],
  'Tập trung': ['Bé', 'Ngày', 'Phút', 'Bài'],
  'Gốc': ['Loại', 'Mã bé', 'Mã', 'Lần sửa', 'Dữ liệu'],
};

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Ong Đêm').addItem('Cài đặt lần đầu', 'caiDat').addItem('Chép ngay', 'chepNgay').addSeparator().addItem('Chép kể cả khi máy chủ trống', 'chepKhiTrong').addItem('Dừng chép hằng đêm', 'dungLai').addToUi();
}

function caiDat() {
  const ui = SpreadsheetApp.getUi(), r = ui.prompt('Cài đặt', 'Dán khóa vừa nhận trong Supabase (bắt đầu bằng ongdem_):', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const khoa = r.getResponseText().trim();
  if (!/^ongdem_[0-9a-f]{64}$/.test(khoa)) return ui.alert('Khóa chưa đúng. Khóa bắt đầu bằng ongdem_ và dài 71 ký tự.');
  taiVe(khoa); // sai khóa thì dừng ở đây, chưa lưu gì
  PropertiesService.getScriptProperties().setProperty('KHOA', khoa);
  xoaLich(); ScriptApp.newTrigger('chepHangDem').timeBased().everyDays(1).atHour(2).create();
  ui.alert(`${chep(false)}\n\nTừ nay Sheet tự chép khoảng 2 đến 3 giờ sáng mỗi ngày.`);
}
function chepHangDem() { chep(false); } // lỗi thì Google tự gửi email báo cho chủ Sheet
function chepNgay() { SpreadsheetApp.getUi().alert(chep(false)); }
function chepKhiTrong() {
  const ui = SpreadsheetApp.getUi();
  if (ui.alert('Nếu máy chủ không còn bé nào, bản chép trong Sheet cũng sẽ bị xóa trống. Tiếp tục?', ui.ButtonSet.YES_NO) === ui.Button.YES) ui.alert(chep(true));
}
function dungLai() { xoaLich(); SpreadsheetApp.getUi().alert('Đã dừng. Dữ liệu trong Sheet vẫn giữ nguyên.'); }
function xoaLich() { ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'chepHangDem').forEach(t => ScriptApp.deleteTrigger(t)); }

function taiVe(khoa) {
  const kq = { kids: [], items: [] };
  for (let sau = 0; ;) {
    const r = UrlFetchApp.fetch(`${MAY_CHU}/rest/v1/rpc/sheet_export`, { method: 'post', contentType: 'application/json', headers: { apikey: KHOA_CONG_KHAI }, payload: JSON.stringify({ key: khoa, after_ver: sau }), muteHttpExceptions: true });
    const ma = r.getResponseCode(), chu = r.getContentText();
    if (ma !== 200) throw new Error(/bad_key/.test(chu) ? 'Khóa không đúng hoặc đã được thay. Tạo khóa mới trong Supabase rồi chạy lại Cài đặt lần đầu.' : `Máy chủ Supabase báo lỗi ${ma}. Bản chép cũ vẫn giữ nguyên.`);
    const o = JSON.parse(chu); if (!sau) kq.kids = o.kids; kq.items.push(...o.items);
    if (o.items.length < 3000) return kq; sau = o.items[o.items.length - 1].ver;
  }
}

function chep(keCaTrong) {
  const khoaChay = LockService.getDocumentLock(); if (!khoaChay.tryLock(30000)) throw new Error('Đang có một lần chép khác chạy. Thử lại sau ít phút.');
  try {
    const khoa = PropertiesService.getScriptProperties().getProperty('KHOA'); if (!khoa) throw new Error('Chưa cài đặt. Bấm menu Ong Đêm > Cài đặt lần đầu.');
    const kq = taiVe(khoa), ss = SpreadsheetApp.getActive(), cu = ss.getSheetByName('Bé');
    if (ss.getSpreadsheetTimeZone() !== 'Asia/Ho_Chi_Minh') ss.setSpreadsheetTimeZone('Asia/Ho_Chi_Minh'); // sai múi giờ thì hạn nộp lệch một ngày
    // Máy chủ bỗng trống mà Sheet đang có dữ liệu: có thể là sự cố, nên giữ bản chép cũ
    if (!kq.kids.length && cu && cu.getLastRow() > 1 && !keCaTrong) { ghiNhatKy(ss, 'Máy chủ không có bé nào, giữ nguyên bản chép cũ'); return 'Máy chủ không có bé nào nên Sheet giữ nguyên bản chép cũ. Nếu đúng là đã ngừng kết nối hết, chọn Chép kể cả khi máy chủ trống.'; }
    const bang = thanhBang(kq, new Date());
    for (const ten of Object.keys(TRANG)) ghiTrang(ss, ten, bang[ten]);
    const loi = `Đã chép ${kq.kids.length} bé, ${bang['Bài tập'].length} bài tập, ${bang['Kiểm tra'].length} bài kiểm tra.`;
    ghiNhatKy(ss, loi); return loi;
  } finally { khoaChay.releaseLock(); }
}

// Chữ do người dùng gõ mà bắt đầu bằng = + - @ thì Sheet hiểu là công thức; thêm dấu nháy để giữ là chữ
const chu = v => { const s = String(v ?? ''); return /^[=+\-@'\t\r]/.test(s) ? `'${s}` : s; };
const ngay = s => /^\d{4}-\d\d-\d\d$/.test(s ?? '') ? new Date(`${s}T00:00:00+07:00`) : '';
const luc = s => { const d = new Date(s ?? NaN); return isNaN(d) ? '' : d; };

function thanhBang(kq, bayGio) {
  const be = {}, homNay = new Date(bayGio.getTime() + 7 * 36e5).toISOString().slice(0, 10), bang = {}; for (const t of Object.keys(TRANG)) bang[t] = [];
  for (const k of kq.kids) {
    const p = k.profile ?? {}; be[k.id] = { ten: p.name ?? '', mon: { ...MON, ...Object.fromEntries((p.custom ?? []).map(c => [c.id, c.n])) } };
    bang['Bé'].push([chu(p.name), p.grade ?? '', chu(k.adults), p.limit ?? '', luc(k.made), luc(k.seen)]);
    bang['Gốc'].push(['kid', k.id, k.id, 0, JSON.stringify(p)]);
  }
  const viec = {}; for (const i of kq.items) if (i.kind === 'task') viec[i.id] = i.data.t;
  for (const i of kq.items) {
    const b = be[i.kid], d = i.data; if (!b) continue;
    bang['Gốc'].push([i.kind, i.kid, i.id, i.u, JSON.stringify(d)]); if (d.x) continue;
    const mon = chu(b.mon[d.s] ?? 'Môn khác'), ten = chu(b.ten);
    if (i.kind === 'task') bang['Bài tập'].push([ten, mon, chu(d.t), ngay(d.due), d.min ?? '', ngay(d.plan?.d), d.plan?.s ?? '', luc(d.done), d.done ? 'Xong' : d.due < homNay ? 'Quá hạn' : d.plan ? 'Đã xếp giờ' : 'Chưa xếp giờ', chu(d.by || 'Con')]);
    if (i.kind === 'test') bang['Kiểm tra'].push([ten, mon, chu(d.t), ngay(d.due)]);
    if (i.kind === 'focus') bang['Tập trung'].push([ten, ngay(d.day), d.min ?? 0, chu(viec[d.task])]);
  }
  const moiTruoc = c => (a, b) => b[c] - a[c];
  bang['Bài tập'].sort(moiTruoc(3)); bang['Kiểm tra'].sort(moiTruoc(3)); bang['Tập trung'].sort(moiTruoc(1)); return bang;
}

function ghiTrang(ss, ten, dong) {
  const cot = TRANG[ten], tr = ss.getSheetByName(ten) ?? ss.insertSheet(ten), moi = tr.getLastRow() === 0, het = [cot, ...dong];
  const cu = tr.getLastRow(), thieu = het.length - tr.getMaxRows(); if (thieu > 0) tr.insertRowsAfter(tr.getMaxRows(), thieu);
  tr.getRange(1, 1, het.length, cot.length).setValues(het);
  if (cu > het.length) tr.getRange(het.length + 1, 1, cu - het.length, cot.length).clearContent();
  if (!moi) return;
  tr.setFrozenRows(1); tr.getRange(1, 1, 1, cot.length).setFontWeight('bold').setBackground('#e9eff8');
  cot.forEach((c, n) => { if (['Hạn nộp', 'Xếp ngày', 'Ngày'].includes(c)) tr.getRange(2, n + 1, tr.getMaxRows() - 1).setNumberFormat('dd/mm/yyyy'); if (['Xong lúc', 'Kết nối từ', 'Máy của bé mở gần nhất'].includes(c)) tr.getRange(2, n + 1, tr.getMaxRows() - 1).setNumberFormat('dd/mm/yyyy hh:mm'); });
  if (ten === 'Gốc') tr.hideSheet(); else { tr.setColumnWidths(1, cot.length, 130); if (ten !== 'Bé') tr.setColumnWidth(ten === 'Tập trung' ? 4 : 3, 280); }
}
function ghiNhatKy(ss, loi) {
  const tr = ss.getSheetByName('Nhật ký') ?? ss.insertSheet('Nhật ký'); if (!tr.getLastRow()) { tr.appendRow(['Lúc', 'Kết quả']); tr.setFrozenRows(1); tr.setColumnWidths(1, 1, 150); tr.setColumnWidths(2, 1, 460); tr.getRange('A2:A').setNumberFormat('dd/mm/yyyy hh:mm'); }
  tr.insertRowAfter(1); tr.getRange(2, 1, 1, 2).setValues([[new Date(), loi]]); if (tr.getLastRow() > 400) tr.deleteRows(401, tr.getLastRow() - 400);
}
