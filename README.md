# Chấm · Kẹo Chấm

Viết chữ tiếng Việt theo nét logo Ngọt, chọn đúng chữ muốn biến thành kẹo đỏ rồi tải về dưới dạng **SVG** hoặc **PNG** với nền trong suốt, trắng hoặc kem.

**[Tải index.html](https://github.com/homeassistantnerd/reddot-keocon/raw/refs/heads/main/index.html)** · [Chỉnh từng chữ](docs/character.png) · [Xuất ảnh](docs/export.png) · [Lưu trên điện thoại](docs/mobile-export.png)

<p><img src="docs/desktop.png" width="76%" alt="Chấm trên máy tính, với chữ ọ hình kẹo mút đỏ"><img src="docs/mobile.png" width="22%" alt="Chấm trên điện thoại, chỉ chữ o trong con màu đỏ"></p>

## Thử với “kẹo con nhỏ bé”

1. Lưu `index.html` và mở bằng trình duyệt. Không cần cài font, chạy máy chủ hay kết nối mạng.
2. Nhập `kẹo con nhỏ bé`. Trong **Kẹo đỏ → Tự chọn từng chữ**, bấm ô **o** ở từ **con**. Chữ o trong *kẹo* và chữ ỏ trong *nhỏ* vẫn là nét đen. Bấm lại để bỏ kẹo, hoặc chọn câu mẫu để xem ngay kết quả.
3. Bấm vào một chữ trên hình hoặc mở **Từng ký tự** để đổi màu, xoay, phóng to hay dịch chuyển riêng chữ đó. Dùng **Toàn bộ** để căn dòng và chỉnh khoảng cách.
4. Chọn **Xuất ảnh**. Bật **Cắt sát nét chữ** để bỏ khoảng trống thừa; tắt để giữ khung 4:3. Chọn **Nền ảnh → Trong suốt / Trắng / Kem** cho cả PNG và SVG. Nền này độc lập với nền khung làm việc; khung chọn không xuất hiện trong tệp tải về. Sau khi xuất, hộp thoại vẫn mở: nếu trình duyệt điện thoại không tự tải, hãy dùng liên kết tải hoặc mở ảnh rồi lưu ảnh từ trình duyệt.

## Bộ chữ và định dạng

- Các nét tròn `a ă â b c d đ e ê g o ô ơ p q 0 6 9` có biến thể kẹo, kể cả khi có dấu thanh. Có thể chọn theo nhóm hoặc theo từng vị trí.
- Chữ hoa dùng chung nét chữ thường. Ô nhập giới hạn 64 ký tự theo bộ đếm của trình duyệt. Ký tự chưa có nét sẽ được báo và hiển thị bằng `?`.
- **SVG** gồm các đường vector, không cần cài font khi mở bằng phần mềm thiết kế. **PNG** có các mức chiều rộng 1.200, 2.048, 4.096 và 8.192 px. Nếu máy thiếu bộ nhớ, hãy chọn mức nhỏ hơn.
- Mọi thao tác diễn ra trong trình duyệt. Hãy xuất ảnh trước khi đóng hoặc tải lại trang vì bản chỉnh sửa không được lưu tự động.

## Phát triển

`index.html` chứa cả giao diện, dữ liệu đường nét `glyphs` và JavaScript. Có thể chỉnh trực tiếp rồi tải lại trang, không có bước build. Nếu triển khai lên máy chủ tĩnh, chỉ cần phục vụ tệp này.

Kiểm thử tùy chọn với Node.js 22 và Chromium, từ thư mục gốc:

```sh
npm install --no-save --package-lock=false playwright-core@1.66.1
npx playwright-core install chromium --only-shell
node tests/editor.cjs
node tests/background.cjs
node tests/mobile-export.cjs
```

Thêm `--screenshots` vào các lệnh kiểm thử để cập nhật ảnh trong `docs/`. Bài kiểm thử chạy ngoại tuyến sau khi cài công cụ, kiểm tra chọn kẹo theo vị trí, hoàn tác, giao diện di động và hai định dạng xuất.

## Ghi nhận

Kẹo Chấm là dự án của người hâm mộ, không phải font chính thức của ban nhạc Ngọt. Các nét `n`, `g`, `ọ`, `t` được vector hóa từ logo tham chiếu; phần còn lại được vẽ bổ sung. Tên và logo thuộc chủ sở hữu tương ứng.

Giao diện sử dụng Manrope và biểu tượng Lucide (thông tin giấy phép ở cuối `index.html`), cùng [CSS từ Tailwind](docs/Tailwind-LICENSE.txt).
