# Ong Đêm (tên cũ: Ong Chăm)

Web app giúp học sinh lớp 4 đến lớp 7 ghi bài và tự xếp giờ học.

- `app/`: app thật, web tĩnh, không cần cài thư viện hay build.
  - `js/core.js`: dữ liệu và quy tắc; `js/app.js`: màn hình; `js/store.js`: lưu trên máy; `js/art.js`: hình vẽ; `js/guide.js`: chữ của trang Hướng dẫn.
  - `sw.js`: chạy khi mất mạng. **Sửa tệp nào trong `app/` cũng phải tăng số `V` ở đầu tệp này**, nếu không các máy vẫn dùng bản cũ.
- `du_lieu_rieng/`: tên và lịch của các bé, chỉ nằm trên máy, **không đưa lên GitHub** (kho công khai). `mau/` cũng không đưa lên.
- `test/`: kiểm tra quy tắc, chạy `node --test test/core.test.mjs`.
- `mau/ban_ong_vang/`: bản sao app với giao diện vàng cũ (24/12/2026), để quay lại khi cần.
- `mau/`: bản mẫu giao diện, dùng để tham khảo phần bố mẹ và nhóm lớp chưa làm.

Chạy thử trên máy tính: `python -m http.server 8790 --bind 127.0.0.1 --directory app`, rồi mở http://localhost:8790.
Trên iPad cần địa chỉ https thì mới chạy được khi mất mạng.

Đợt 1 (24/12/2026): phần của bé. Dữ liệu chỉ nằm trên từng máy.
Chưa có: thông báo nhắc giờ, tự đọc ảnh thời khóa biểu.

Giọng điệu (25/12/2026): Ong Đêm xưng "tôi", gọi bé là "cậu"; câu ngắn, kiểu đồng đội trong game.
Bài tập = nhiệm vụ, hạn nộp = hạn chót, bài kiểm tra = boss, làm xong = hạ xong. Không dọa, không phạt, không máu me.
Phần "Dành cho bố mẹ" giữ giọng bình thường.

## Dữ liệu lưu ở đâu
Nằm trong kho IndexedDB tên `ong-cham` của trình duyệt trên từng máy: ngăn `doc` giữ một bản ghi chứa tên, lịch, nhiệm vụ, kiểm tra, phút tập trung; ngăn `pix` giữ ảnh đã thu nhỏ.
Chưa bật Kết nối ba mẹ thì không có gì rời khỏi máy. Trên iPad, Safari và biểu tượng ngoài màn hình chính là hai kho riêng.
Cách duy nhất để chuyển sang máy khác là Cài đặt > Phút học, lớp, sao lưu, xóa > Lưu bản sao, rồi Khôi phục (thay toàn bộ dữ liệu ở máy nhận).

## Hai trang riêng (26/12/2026)
- Con: `/ong-dem/` (nền tối). Ba mẹ: `/ong-dem/ba-me/` (nền sáng, biểu tượng xanh), tệp ở `app/ba-me/`. Chung mã nguồn, phân biệt bằng `data-view="parent"` trên thẻ html.
- Trang của con không có lối vào vai ba mẹ. Máy đã có bé thì trang ba mẹ chỉ hiện "Đây là máy của ..." và không cho nối.
- Đổi biểu tượng, tên hay CSP ở `app/index.html` thì xem lại cả `app/ba-me/index.html`.

## Kết nối ba mẹ (Supabase)
- `supabase/01_ba_me.sql`: bảng và phân quyền, dán vào SQL Editor rồi chạy, chạy lại được. Phải bật Anonymous sign-ins trong Authentication.
- `js/cloud.js`: đồng bộ (bản ghi có `u` lớn hơn thắng), mã nối, quét mã. `js/parent.js`: màn hình ba mẹ. Trạng thái và khóa đăng nhập nằm ở bản ghi `sync` (trang của con) và `sync-bm` (trang ba mẹ) trong ngăn `doc`, không vào bản sao lưu.
- Không ai đọc ghi thẳng vào bảng; mọi việc qua hàm có kiểm tra quyền. Ảnh, cảm nhận sau trận và hồ sơ mật không gửi lên mạng.
- Thử trên máy: `test/gia_lap.mjs` (máy chủ giả), `test/quyen.test.mjs` (phân quyền). Cả hai cần PGlite, xem đầu tệp.
- **Không đưa khóa secret, service_role hay mật khẩu cơ sở dữ liệu vào kho này.**

- **Mật khẩu 4 số** của ba mẹ: chỉ lưu trên máy của bé (`sync.pin`, đã băm). Đặt ngay sau khi ba mẹ đầu tiên nối xong (`watchCode`), các việc cần nó đi qua `guard()` trong `js/app.js`. Quên thì nhập mã "Quên mật khẩu máy con" từ điện thoại đã nối.
- Đừng gọi lẫn: **mã nối** (6 ký tự, dùng một lần), **mật khẩu** (4 số, chỉ trên máy con), **mã nhóm** (6 ký tự, vào nhóm lớp).
- Màu của bé: `COLORS` trong `core.js`, các sắc đi kèm ở `[data-c=...]` trong `app.css`. App không lưu giới tính, chỉ lưu màu.

## Bản chép Google Sheet
- `supabase/02_sheet.sql`: tạo khóa chỉ đọc cho Sheet. Mỗi lần chạy là đổi khóa. `sheet/`: mã Apps Script gắn trong Sheet, đẩy bằng `clasp push` (`.clasp.json` không đưa lên GitHub).
- Chép một chiều khoảng 2 đến 3 giờ sáng, ghi lại toàn bộ. Máy chủ lỗi hoặc bỗng trống thì giữ bản cũ. Trang ẩn `Gốc` giữ dữ liệu nguyên dạng để khôi phục; chưa có công cụ khôi phục tự động.
- Khóa nằm trong Script Properties của Sheet, không ghi vào kho này. Thử: `test/sheet.test.mjs`.

## Nhóm lớp
- `supabase/03_nhom_lop.sql`, `js/lop.js`. Chỉ ba mẹ lập nhóm, vào nhóm, duyệt, mời. Mỗi bé một nhóm. Bé chia sẻ bài, lịch kiểm tra, thời khóa biểu và gửi câu soạn sẵn (`CHEER`), không có chỗ nhắn tự do.
- Nhiệm vụ gắn với bài chung qua trường `post`; `syncClass` trong `cloud.js` báo đã nhận hay đã xong và tự gắn bài trùng.
- **Chạy lại 01 thì phải chạy lại 03, và cấp lại quyền cho `sheet_export`** (01 thu quyền gọi của mọi hàm; chạy lại 02 cũng được nhưng sẽ đổi khóa Sheet).
- Bản chép Google Sheet chưa gồm nhóm lớp. Thử quyền: `test/lop.test.mjs`.

## Hướng dẫn sử dụng
Nằm ngay trong app: nút dấu hỏi ở mỗi trang, hoặc Cài đặt > Hướng dẫn sử dụng. **Đổi chức năng nào thì sửa luôn mục đó trong `js/guide.js`.**

## Đưa bản mới lên mạng
Địa chỉ mới: https://nha-app.github.io/ong-dem/ (kho `nha-app/ong-dem`, chỉ chứa nội dung thư mục `app/`). Địa chỉ cũ hiện trang `chuyen_dia_chi/` (nhánh `gh-pages` của kho này).
Sửa xong: tăng số `V` trong `app/sw.js`, commit, rồi chạy `git push` và `git subtree push --prefix app origin gh-pages`.

## Bản 15: môn học, quét, hành trình
- Tên môn: `kid.names` đè lên tên trong `SUB`, môn tự thêm ở `kid.custom`. Luôn lấy tên qua `C.subject`.
- Quét: `js/scan.js`, chạy trong máy bằng Tesseract (tiếng Việt) và pdf.js, thư viện ở `app/vendor/ocr/`. Service worker chỉ tải khi quét lần đầu, giữ ở kho `ong-cham-ocr-1`; đổi thư viện thì đổi số này. pdf.js phải giữ `isEvalSupported: false`. Chữ viết tay đọc kém. Không dùng `(?<=)` vì iPadOS 15 không hiểu.
- Nội dung bài (`note`) tối đa 700 ký tự vì máy chủ nhận mỗi mục dưới 4000 byte.
- Hành trình: `js/story.js`. Điểm tính lại từ dữ liệu, không lưu riêng. `kid.story[vùng]` là dãy lựa chọn 0 hoặc 1, độ dài là số chương đã đọc. Đổi thứ tự chương thì hỏng truyện đang đọc.
- Kết quả kiểm tra: `lv`, `score`, `learn` trong bản ghi `tests`; ba mẹ xem được, nhóm lớp thì không.
