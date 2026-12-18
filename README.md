# Cờ Tỷ Phú (Casual Board Game)

Web game **Cờ Tỷ Phú** xây dựng bằng **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS 4** và **TypeScript**, bám theo cấu trúc state trong [GAME_SPEC.md](./GAME_SPEC.md).

> **Trạng thái hiện tại:** Bản demo chạy hoàn toàn phía client với mock data 5 người chơi (chưa tích hợp Supabase Postgres + Realtime để chơi đồng bộ giữa nhiều thiết bị).

## Yêu cầu & Chạy dự án

- **Node.js `>= 20.9.0`** và **npm** (dự án dùng `package-lock.json`).

```bash
npm install
npm run dev
```

Mở `http://localhost:3000` trên trình duyệt.

### Các lệnh kiểm tra

```bash
npm run build                     # Build bản production
npm run lint                      # Kiểm tra ESLint
npx tsc --noEmit                  # Kiểm tra kiểu TypeScript
node --test lib/mockGame.test.mjs # Chạy 11 unit test logic bàn cờ & luật chơi
```

## Tính năng hiện có

- **Sảnh chờ (`WAITING`):** Nhập tên hiển thị, chọn 1 trong 5 linh vật/màu cờ, tạo/vào phòng theo mã hoặc vào xem với tư cách Khán giả.
- **Bàn cờ 11×11 vừa trọn màn hình (`100dvh`):** 40 ô địa danh Việt Nam dạng hình chữ nhật trên PC & điện thoại xoay ngang, dạng vuông trên điện thoại dọc; thanh điều hướng đặt gọn trong **Menu trượt bên trái** (chuyển màn hình, bật/tắt Khán giả, Reset ván cho Chủ phòng).
- **5 người chơi quanh bàn cờ:** Chỉ hiển thị linh vật, tên, tiền mặt, vòng đếm ngược **20s/lượt** và hiệu ứng tiền nhảy `+$`/`-$`; nhấn vào từng người chơi để mở popup thẻ tài sản chi tiết.
- **Luật chơi & hiệu ứng 3D:**
  - Xúc xắc ngẫu nhiên; ra **cặp giống nhau** hoặc **cặp 1–6** được thêm 1 lượt (đếm lại 20s). Hết 20s tự tung và bỏ qua mua/mở thẻ.
  - Qua ô Khởi Hành `+$200`; nộp thuế tự động ở ô Thuế; Vào Tù cần cặp giống nhau để ra sớm hoặc tự được thả sau lượt thứ 3.
  - Nhà & Khách sạn 3D tự đổi màu mái/tháp theo chủ hiện tại; đủ bộ 2–3 căn cùng màu phát sáng và nhân **`×1.5`** tiền thuê.
  - Miễn tiền thuê nếu chủ nhà đứng cùng ô; mua lại đất chưa lên Khách sạn (`×1.5` giá trị), khóa mua lại Khách sạn và Trạm ga/Tiện ích; thiếu tiền thuê/thuế/thẻ được chọn bán tài sản (hệ thống hoặc người chơi khác) hoặc phá sản.
  - 2 bộ bài **Cơ Hội** & **Khí Vận** tự xào khi vào trận/reset và tự lật 3D (kèm cộng/trừ tiền) khi quân cờ dừng đúng ô; nút **Nhật ký** mở popup lịch sử ván đấu.

## Cấu trúc mã nguồn chính

- `app/layout.tsx`, `app/globals.css`, `app/page.tsx`: Font `Baloo 2` + `Nunito` (hỗ trợ tiếng Việt qua `next/font/google`), theme Claymorphism, responsive CSS Grid và điểm vào `<MonopolyApp />`.
- `components/`:
  - `MonopolyApp.tsx`: Điều phối state ván đấu, timer 20s, luật chơi và menu trượt trái.
  - `GameBoard.tsx` & `BoardArtwork.tsx`: Bàn cờ 11×11, xúc xắc, 2 bộ bài 3D, nhà/khách sạn 3D, icon địa danh và 5 linh vật.
  - `PlayerSidebar.tsx`: Thẻ chỗ ngồi 5 người chơi (vòng đếm ngược, nhảy tiền) và banner Khán giả.
  - `GameModals.tsx`: Modal Mua đất, Xây nhà, Mua lại, Bán tài sản/Phá sản, Thẻ Cơ Hội/Khí Vận, Nhật ký và Chi tiết người chơi.
  - `LobbyView.tsx` & `Icons.tsx`: Màn hình sảnh chờ và bộ SVG icon.
- `lib/mockGame.ts` & `lib/mockGame.test.mjs`: Mock data 40 ô / 5 người chơi, toàn bộ hàm tính luật chơi thuần và unit test.

## Deploy lên Vercel

1. Push thư mục dự án lên GitHub/GitLab/Bitbucket (hoặc chạy `npx vercel` trực tiếp trong `co-ty-phu/`).
2. Nếu import repo cha, đặt **Root Directory** là `co-ty-phu`.
3. Không cần cấu hình biến môi trường cho bản demo hiện tại. Nếu chạy cục bộ gặp lỗi cache Turbopack (`connect EPERM 127.0.0.1`), xóa cache rồi chạy lại: `rm -rf .next && npm run dev`.
