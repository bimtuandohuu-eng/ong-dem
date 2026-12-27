// Đọc chữ từ ảnh hoặc PDF ngay trong máy, rồi tách thành từng bài. Ảnh không rời khỏi máy.
import * as C from './core.js';
const V = new URL('../vendor/ocr/', import.meta.url).href;
export const MAXNOTE = 700; // máy chủ chỉ nhận mỗi mục dưới 4000 byte

/* ---------- Tách chữ thành bài ---------- */
// Không dùng (?<=...) vì iPadOS 15 chưa hiểu
const word = s => new RegExp(`(^|[^\\p{L}\\p{N}])(?:${s})(?![\\p{L}\\p{N}])`, 'iu');
const KEY = { toan: 'toán|đại số|hình học', tv: 'tiếng việt|chính tả|tập làm văn|luyện từ và câu', van: 'ngữ văn|văn', anh: 'tiếng anh|anh văn|anh|english', kh: 'khoa học', khtn: 'khtn|khoa học tự nhiên|vật lí|vật lý|hóa học|hoá học|sinh học', sd: 'lịch sử|địa lí|địa lý|sử|địa|ls&đl|ls và đl', dd: 'đạo đức', cd: 'gdcd|giáo dục công dân', tin: 'tin học|tin', cn: 'công nghệ', nhac: 'âm nhạc|nhạc', mt: 'mĩ thuật|mỹ thuật', td: 'thể dục|gdtc|giáo dục thể chất', hd: 'trải nghiệm|hđtn' };
const EXAM = word('kiểm tra|kt|thi|khảo sát|giữa k[iìyỳ]|cuối k[iìyỳ]|15 phút|1 tiết|một tiết'), WORK = word('bài|trang|tr|câu|học|làm|chép|viết|đọc|soạn|ôn|vẽ|giải|chuẩn bị|hoàn thành|workbook|unit');
const quote = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const kindOf = t => word('cuối k[iìyỳ]').test(t) ? 'ck' : word('giữa k[iìyỳ]').test(t) ? 'gk' : word('1 tiết|một tiết').test(t) ? 't1' : word('15 phút').test(t) ? 'p15' : '';
const HOME = /^(?:bài tập(?: về nhà)?|btvn|dặn dò|nhiệm vụ về nhà)(?:\s+(?:ngày|thứ).*)?\s*:?$/iu, WEEK = /(^|[^\p{L}])(?:thứ\s*(?:hai|ba|tư|năm|sáu|bảy|bẩy|[2-7])|chủ nhật)(?![\p{L}])/iu;
const DAYS = ['hai|2', 'ba|3', 'tư|4', 'năm|5', 'sáu|6', 'bảy|bẩy|7'];
export const findDate = (t, today) => {
  let m = /(^|[^\p{L}\p{N}])(?:(bài|bài tập|câu|trang|tr|số|unit)\.?\s*)?(\d{1,2})\s*[/.-]\s*(\d{1,2})(?:\s*[/.-]\s*(\d{4}|\d{2}))?(?![\d/])/iu.exec(t);
  if (m?.[2]) m = null; // "bài 3/4" là số bài, không phải ngày
  const w = /(^|[^\p{L}])ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})(?:\s+năm\s+(\d{4}))?/iu.exec(t);
  const [d, mo, y] = w ? [w[2], w[3], w[4]] : m ? [m[3], m[4], m[5]] : [];
  if (d) {
    let Y = y ? +y + (+y < 100 ? 2000 : 0) : +today.slice(0, 4); const at = Y => { const x = new Date(Y, mo - 1, d, 12); return x.getMonth() === mo - 1 && x.getDate() === +d ? C.iso(x) : ''; };
    let x = at(Y); if (x && !y && C.diff(x, today) > 60) x = at(Y + 1); // tháng 12 ghi "5/1" là năm sau
    if (x) return { d: x, raw: (w ?? m)[0] };
  }
  if ((m = word('ngày mai|mai').exec(t))) return { d: C.addDays(today, 1), raw: m[0] };
  if ((m = word('chủ nhật|cn').exec(t))) return { d: C.addDays(today, (6 - C.dow(today) + 7) % 7 || 7), raw: m[0] };
  for (let i = 0; i < 6; i++) if ((m = word(`(?:thứ|t)\\s*(?:${DAYS[i]})`).exec(t))) return { d: C.addDays(today, (i - C.dow(today) + 7) % 7 || 7), raw: m[0] };
  return null;
};
const names = kid => C.subjects(kid).map(id => [id, [quote(C.subject(kid, id)[0]), KEY[id]].filter(Boolean).join('|')]).map(([id, s]) => [id, word(s), new RegExp(`^(?:môn\\s+)?(?:${s})\\s*(?:[:.–—-]+\\s*|$)`, 'iu')]);
export const tidy = s => String(s).normalize('NFC').replace(/[^\S\n]+/g, ' ').split('\n').map(l => l.trim()).filter(l => /[\p{L}\p{N}]{2}/u.test(l)).join('\n');
export const readItems = (text, kid, today) => {
  const subs = names(kid), out = []; let cur = '', exam = false, kd = '', day = '';
  for (const raw of tidy(text).split('\n')) {
    const line = raw.replace(/^(?:[-–—•*+·>]+|\(?\d{1,2}[.)]|[a-hA-H][.)])\s+/, ''), lead = subs.find(s => s[2].test(line)), any = lead ?? subs.find(s => s[1].test(line)), when = findDate(line, today), test = EXAM.test(line);
    let rest = lead ? line.replace(lead[2], '').trim() : line; if (when) rest = rest.replace(when.raw.trim(), ' ').replace(WEEK, ' ');
    rest = rest.replace(/[\s,;:(]*(?:hạn nộp|hạn|nộp|ngày|thứ|vào|lúc)?[\s,;:().–—-]*$/iu, '').replace(/^[\s,;:().–—-]+/, '').replace(/\s+/g, ' ').trim();
    if (HOME.test(line)) { exam = false; kd = ''; day = when?.d ?? ''; continue; }
    if (lead) { cur = lead[0]; if (when) day = ''; }
    if (!any && !WORK.test(line)) { if (test) { exam = true; kd = kindOf(line); } if (when) day = when.d; continue; } // dòng tiêu đề, chữ kí, lời chào
    if (lead && !rest && !(when && exam) && !test) continue; // dòng chỉ có tên môn: các dòng dưới thuộc môn đó
    const s = any?.[0] ?? cur, isTest = test || exam && !!any; if (!rest) rest = isTest ? '' : line;
    out.push({ on: !!s, kind: isTest ? 'test' : 'task', s: s || 'toan', t: rest.slice(0, 60), long: rest.length > 60 ? rest.slice(0, MAXNOTE) : '', kd: isTest ? kindOf(line) || kd : '', due: [when?.d, day].find(x => x && x >= today) || (isTest ? C.addDays(today, 7) : C.nextLesson(kid, s || 'toan', today)), sure: !!(when?.d ?? day) });
    if (out.length === 20) break;
  }
  return out;
};

/* ---------- Đọc ảnh và PDF ---------- */
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('load')); }; document.head.append(s); });
let boss, tell = () => {};
const worker = () => boss ??= (async () => {
  if (!window.Tesseract) await script(V + 'tesseract.min.js');
  const w = await window.Tesseract.createWorker('vie', 1, { workerPath: V + 'worker.min.js', corePath: V, langPath: V, workerBlobURL: false, cacheMethod: 'none', gzip: true, logger: m => tell(m.status === 'recognizing text' ? m.progress : 0) });
  await w.setParameters({ preserve_interword_spaces: '1' }); return w;
})().catch(e => { boss = null; throw new Error('load', { cause: e }); });
// Đổi sang đen trắng và kéo giãn độ sáng để chữ mờ dễ đọc hơn
const paint = (src, w, h) => {
  const k = Math.min(3, 2200 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height);
  const im = x.getImageData(0, 0, c.width, c.height), p = im.data, hist = new Uint32Array(256);
  for (let i = 0; i < p.length; i += 4) { const g = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11 | 0; p[i] = g; hist[g]++; }
  const cut = f => { let n = c.width * c.height * f, i = 0; while (i < 255 && (n -= hist[i]) > 0) i++; return i; }, lo = cut(.02), hi = Math.max(lo + 20, cut(.6)), dark = cut(.5) < 90; // bảng đen, chữ trắng thì đảo màu
  const a = dark ? cut(.4) : lo, b = dark ? Math.max(cut(.4) + 20, cut(.98)) : hi;
  for (let i = 0; i < p.length; i += 4) { let g = Math.max(0, Math.min(255, (p[i] - a) * 255 / (b - a))); if (dark) g = 255 - g; p[i] = p[i + 1] = p[i + 2] = g; p[i + 3] = 255; }
  x.putImageData(im, 0, 0); return c;
};
const ocr = async canvas => (await (await worker()).recognize(canvas)).data.text;
const image = async file => { const url = URL.createObjectURL(file); try { const i = new Image(); i.src = url; await i.decode(); return await ocr(paint(i, i.naturalWidth, i.naturalHeight)); } finally { URL.revokeObjectURL(url); } };
const pdf = async (file, step) => {
  if (!window.pdfjsLib) await script(V + 'pdf.min.js'); const L = window.pdfjsLib; L.GlobalWorkerOptions.workerSrc = V + 'pdf.worker.min.js';
  const doc = await L.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise, n = Math.min(5, doc.numPages), out = [];
  for (let i = 1; i <= n; i++) {
    step(i, n); const page = await doc.getPage(i), items = (await page.getTextContent()).items; let s = '', y = null;
    for (const it of items) { const ny = it.transform[5]; if (y !== null && Math.abs(ny - y) > 3 && !s.endsWith('\n')) s += '\n'; s += it.str + (it.hasEOL ? '\n' : ''); y = ny; }
    if (tidy(s).length < 20) { const v = page.getViewport({ scale: 2 }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; await page.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; s = await ocr(paint(c, c.width, c.height)); } // PDF chỉ có ảnh chụp
    out.push(s);
  }
  const more = doc.numPages > n; doc.destroy(); return { text: out.join('\n'), more };
};
export const readFile = async (file, on) => {
  tell = p => on(p); let r;
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) r = await pdf(file, (i, n) => on((i - 1) / n));
  else if (file.type.startsWith('text/') || /\.txt$/i.test(file.name)) r = { text: await file.text() };
  else if (file.type.startsWith('image/') || /\.(jpe?g|png|heic|webp)$/i.test(file.name)) r = { text: await image(file) };
  else throw new Error('kind');
  return { text: tidy(r.text).slice(0, 6000), more: !!r.more };
};
export const rest = () => { const b = boss; boss = null; b?.then(w => w.terminate()).catch(() => {}); }; // trả bộ nhớ khi quét xong
