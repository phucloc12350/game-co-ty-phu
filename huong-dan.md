# Hướng dẫn sử dụng — Cờ Tỷ Phú (UI tĩnh)

Web game **Cờ Tỷ Phú** phong cách Casual Board Game (Next.js App Router + Tailwind CSS), dùng mock data 5 người chơi theo [GAME_SPEC.md](./GAME_SPEC.md).

## 1. Cài đặt & Chạy dự án

Chạy các lệnh sau trong thư mục `co-ty-phu`:

```bash
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`.

### Các lệnh kiểm tra khác

```bash
npm run build                    # Build bản production
npm run lint                     # Kiểm tra ESLint
npx tsc --noEmit                 # Kiểm tra kiểu TypeScript
node --test lib/mockGame.test.mjs # Kiểm tra mapping 40 ô bàn cờ & mock data
```

## 2. Cách sử dụng các màn hình

Thanh điều hướng trên cùng cho phép chuyển nhanh giữa **Sảnh chờ**, **Bàn cờ 11×11** và bật/tắt **Chế độ Khán giả**.

1. **Sảnh chờ (`WAITING`)**
   - Nhập tên hiển thị (tối thiểu 2 ký tự) và chọn 1 trong 5 màu quân cờ.
   - Bấm **Tạo phòng mới** hoặc nhập mã phòng (ví dụ `TYPHU-88`) rồi bấm **Vào phòng** để sang bàn chơi.
   - Bấm **Xem thử bàn đấu với tư cách Khán giả** ở cột phải để vào thẳng bàn cờ ở chế độ chỉ xem.

2. **Bàn cờ 11×11 (`PLAYING`)**
   - 40 ô bao quanh hiển thị màu khu đất, giá mua, nhà/khách sạn, chủ sở hữu và quân cờ.
   - Khu trung tâm hiển thị lượt chơi hiện tại, 2 viên xúc xắc, nút **Tung xúc xắc** (cập nhật vị trí quân cờ & nhật ký mẫu) và **Nhật ký ván đấu**.
   - Trên màn hình mobile (`< 640px`), bảng nhật ký đầy đủ hiển thị thêm ngay bên dưới bàn cờ để dễ đọc.

3. **Cột 5 người chơi & Chế độ Khán giả**
   - Theo dõi tiền mặt, tài sản sở hữu, số nhà/khách sạn và trạng thái từng người (`Lượt này`, `Trong tù`, `Phá sản`).
   - Khi bật **Khán giả: BẬT**, banner chỉ xem hiện ở đầu trang và nút **Tung xúc xắc** bị khóa.

4. **4 Modal hành động**
   - Nhấn nút mở nhanh trên thanh công cụ (**Mua đất**, **Xây nhà**, **Cơ hội**, **Khí vận**) hoặc nhấn trực tiếp vào các ô tương ứng trên bàn cờ:
     - Ô đất chưa có chủ → mở **Modal Mua đất**.
     - Ô đất đã có chủ (hoặc chip tài sản ở cột người chơi) → mở **Modal Xây nhà**.
     - Ô **Cơ Hội** / **Khí Vận** → mở **Modal Thẻ sự kiện**.
   - Bấm `Esc`, nhấn nút `X`, hoặc bấm ra ngoài nền tối để đóng modal.

## 3. Xử lý nhanh lỗi thường gặp

- **Turbopack báo lỗi `connect EPERM 127.0.0.1` dù mạng bình thường:** Xóa cache cũ rồi chạy lại:
  ```bash
  rm -rf .next && npm run dev
  ```
- **Cảnh báo Hydration trên thẻ `<html>`:** Thường do tiện ích trình duyệt (Dark Reader, Grammarly, dịch trang...) chèn thêm class vào `<html>` trước khi React hydrate; `app/layout.tsx` đã bật `suppressHydrationWarning` trên `<html>` để tránh cảnh báo giả này.
