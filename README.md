# Xưởng thiết kế hệ thống

App luyện system design: kéo thả thành phần, nối dây, tăng tải để xem chỗ nào gãy trước, thử sự cố và chấm điểm tự động.

- 24 loại thành phần: API gateway, load balancer, service, worker, Redis, SQL, NoSQL, Kafka, distributed lock…
- 13 bài toán kinh điển: Bitly, Ticketmaster, thanh toán, flash sale, WhatsApp, News Feed, YouTube…
- 20 chủ đề trong 3 nhóm: đồng thời và nhất quán, mở rộng và hiệu năng, tin cậy và chịu lỗi.
- 8 thí nghiệm sự cố: tăng tải, rút từng máy, tranh chấp ghi, gửi trùng, message hỏng, mất region…

## Chạy

Mở `index.html` bằng trình duyệt. Không cần cài đặt hay build. Chạy được cả khi không có mạng, lúc đó app dùng font của hệ thống.

## Cấu trúc

| File | Nội dung |
|---|---|
| `index.html` | Khung trang và CSS |
| `app.js` | Giao diện, viết bằng Preact + htm |
| `engine.js` | Khai báo thành phần, mô phỏng, đánh giá chủ đề, chấm điểm. Không phụ thuộc giao diện |
| `problems.js` | Nội dung 13 bài toán và 20 chủ đề |
| `knowledge.js` | Giải thích khái niệm, kiến thức cho từng bài, kịch bản "Xem từng bước" |
| `vendor/htm-preact.js` | Bản gốc `htm@3.1.1/preact/standalone.umd.js` (htm: Apache-2.0, Preact: MIT) |
| `test/check.js` | Kiểm tra lời giải mẫu đạt đủ tiêu chí, và thiết kế hỏng phải mất điểm |

## Kiểm tra

```sh
node test/check.js
```

## Tạo bài riêng trong app

Mở danh sách bài toán, chọn "Tạo bài mới". Bài lưu trong trình duyệt, gửi cho người khác bằng "Xuất / nhập JSON".

## Thêm bài toán có sẵn vào code

Thêm một mục vào mảng `PROBLEMS` trong `problems.js`:

- `ctx`: lưu lượng (`rps`, tỉ lệ đọc `read`, file tĩnh `stat`, mức cao điểm `spike`) và ràng buộc của đề
- `sla`: ngưỡng độ trễ đọc `r`, ghi `w` (ms) và độ khả dụng `a`
- `need`: các chủ đề bắt buộc phải đạt
- `start`: thiết kế ban đầu có lỗi
- `sol`: lời giải mẫu

Thêm kịch bản từng bước vào `FLOWS` và kiến thức nền vào `KNOW` trong `knowledge.js`, dùng cùng `id`.

Thiết kế khai báo bằng `n` (`id: [loại, cột, hàng, cấu hình, tên]`) và `e` (`'a>b b>c:read'`). Sau đó chạy lại `node test/check.js`.

## Lưu ý

Công suất, độ trễ và chi phí là số ước lượng của mô hình, dùng để so sánh các phương án thiết kế.

Bài toán lấy cảm hứng từ [Hello Interview](https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction). Đề bài và lời giải được viết riêng cho app này.
