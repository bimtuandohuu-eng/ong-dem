# Ong Đêm (tên cũ: Ong Chăm)

Web app giúp học sinh lớp 4 đến lớp 7 ghi bài và tự xếp giờ học.

- `app/`: app thật, web tĩnh, không cần cài thư viện hay build.
  - `js/core.js`: dữ liệu và quy tắc; `js/app.js`: màn hình; `js/store.js`: lưu trên máy; `js/art.js`: hình vẽ.
  - `sw.js`: chạy khi mất mạng. **Sửa tệp nào trong `app/` cũng phải tăng số `V` ở đầu tệp này**, nếu không các máy vẫn dùng bản cũ.
- `du_lieu_rieng/`: tên và lịch của các bé, chỉ nằm trên máy, **không đưa lên GitHub** (kho công khai). `mau/` cũng không đưa lên.
- `test/`: kiểm tra quy tắc, chạy `node --test test/core.test.mjs`.
- `mau/ban_ong_vang/`: bản sao app với giao diện vàng cũ (24/12/2026), để quay lại khi cần.
- `mau/`: bản mẫu giao diện, dùng để tham khảo phần bố mẹ và nhóm lớp chưa làm.

Chạy thử trên máy tính: `python -m http.server 8790 --bind 127.0.0.1 --directory app`, rồi mở http://localhost:8790.
Trên iPad cần địa chỉ https thì mới chạy được khi mất mạng.

Đợt 1 (24/12/2026): phần của bé. Dữ liệu chỉ nằm trên từng máy.
Chưa có: đồng bộ với bố mẹ, nhóm lớp, thông báo nhắc giờ, tự đọc ảnh thời khóa biểu.

Giọng điệu (25/12/2026): Ong Đêm xưng "tôi", gọi bé là "cậu"; câu ngắn, kiểu đồng đội trong game.
Bài tập = nhiệm vụ, hạn nộp = hạn chót, bài kiểm tra = boss, làm xong = hạ xong. Không dọa, không phạt, không máu me.
Phần "Dành cho bố mẹ" giữ giọng bình thường.

## Đưa bản mới lên mạng
Địa chỉ: https://bimtuandohuu-eng.github.io/ong-dem/ (nhánh `gh-pages` chỉ chứa thư mục `app/`).
Sửa xong: tăng số `V` trong `app/sw.js`, commit, rồi chạy `git push` và `git subtree push --prefix app origin gh-pages`.
