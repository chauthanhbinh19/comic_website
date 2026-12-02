# Frontend – Đọc Truyện (Reader + Admin)

React 19 · Vite · TypeScript · Tailwind 4 · shadcn-style UI · react-router-dom 7 · TanStack Query · axios · react-hook-form.
**Không thêm thư viện nào** vào `package.json` hiện có.

> **Trạng thái kiểm chứng:** chưa biên dịch/chạy được trong môi trường tạo code (không có `node_modules`, không có mạng).
> Đã kiểm tra tĩnh: toàn bộ import phân giải được, không import thừa/trùng, 155/157 lời gọi API khớp route Backend (2 lời gọi còn lại
> là URL động `/{publish|unpublish|schedule}` đều tồn tại). **Hãy chạy `npm run build` (có `tsc -b`) và gửi log lỗi nếu có.**

## Cài đặt
1. Chép thư mục `src/` vào `Frontend/src` (ghi đè `App.tsx`, `main.tsx`; **giữ nguyên `index.css`** của shadcn).
2. `cp .env.example .env` → `VITE_API_URL=http://localhost:3000/api/v1`.
3. Kiểm tra alias `@/*` → `./src/*` (shadcn init thường đã tạo) trong `tsconfig.json`, `tsconfig.app.json` và `vite.config.ts`:
   ```ts
   // vite.config.ts
   resolve: { alias: { '@': path.resolve(__dirname, './src') } }
   // tsconfig.app.json -> compilerOptions: { "baseUrl": ".", "paths": { "@/*": ["./src/*"] } }
   ```
4. Backend: thêm `http://localhost:5173` vào `CORS_ORIGINS`; chạy Backend bản mới (có thêm `/me/stats`, `/me/purchases`, `/me/comments`, `/me/ratings`, và `/me` trả `permissions`).
5. `npm run dev`. Đăng nhập admin bằng tài khoản `ADMIN_EMAIL` đã seed → vào `/admin`.

## Kiến trúc
```
src/
  lib/          api.ts (axios + refresh token + unwrap envelope), hooks.ts (useGet/usePaged/useAction), types, format, toast
  auth/         AuthProvider (khôi phục phiên bằng cookie refresh), guards (RequireAuth/RequireStaff/RequirePerm/Can)
  components/ui shadcn-style: button input textarea select checkbox switch card badge table tabs dialog skeleton toaster pagination…
  components/   ResourcePage (CRUD dùng chung), DataViews, charts (SVG), Comments, ReportDialog, ImageField, BookCard…
  layouts/      ReaderLayout (header, tìm kiếm gợi ý, thông báo realtime SSE, ví) · AdminLayout (sidebar theo quyền, breadcrumb)
  pages/reader  Home, Search, Book, Reader (+ reader/: TextReader, ImageReader, Settings, ChapterDrawer, useProgress), Library, Membership, Wallet…
  pages/admin   Dashboard, Reports, Books, BookForm, Chapters, ChapterEditor, Catalog, Users, UserDetail, Staff/Roles, Membership, Payments,
                Marketing/Coupons, Moderation, Notifications, CMS/Settings, System
```
- **Token**: access token chỉ giữ trong bộ nhớ; refresh token là cookie httpOnly do API đặt. Gặp 401 → tự refresh (single-flight) rồi gọi lại; refresh hỏng → đăng xuất.
- **Quyền**: menu/nút/route ẩn theo `permissions` trả về từ `/me`; **Backend vẫn kiểm tra lại mọi API** (ẩn UI không phải bảo mật).
- **Code splitting**: mỗi trang là một chunk (`React.lazy`). Ảnh chương lazy-load, preload trang kế ở chế độ lật trang.
- **XSS**: nội dung chương/CMS là HTML đã được Backend làm sạch (allow-list); văn bản thường render dạng text.
- Component `components/ui/*` viết tay theo API của shadcn (không cần Radix). Có thể thay bằng `npx shadcn add button dialog …` – tên export giống nhau.

## Màn hình ↔ API
| Khu vực | Màn hình |
|---|---|
| Độc giả | `/` Trang chủ (banner, các mục, tiếp tục đọc, gợi ý cá nhân) · `/search` bộ lọc lưu trên URL · `/books/:slug` · `/books/:slug/chapters/:n` trình đọc · `/authors/:slug` · `/library` (kệ sách, theo dõi, yêu thích, lịch sử, bookmark, chương đã mở khóa) · `/membership` · `/wallet` · `/payment/result` · `/notifications` · `/profile` (hồ sơ, hoạt động & thống kê, bảo mật & thiết bị, xuất/xóa dữ liệu) · `/pages/:slug` · đăng ký / đăng nhập / quên & đặt lại mật khẩu / xác minh email |
| Trình đọc | Văn bản: cỡ chữ, font, giãn dòng, độ rộng, lề, nền sáng/giấy/tối/tùy chọn, cuộn hoặc lật trang, khôi phục vị trí, tự lưu tiến độ. Ảnh: cuộn dọc / trang đơn / trang đôi, LTR–RTL, vừa ngang/dọc/gốc, vuốt cảm ứng, toàn màn hình, thử lại ảnh lỗi. Phím: `[` `]` đổi chương, `←→` lật trang, `f` toàn màn hình |
| Admin | Dashboard · Báo cáo (13 loại, xuất CSV) · Truyện / Chương (soạn thảo, ảnh kéo-thả, phiên bản, hẹn giờ, kiểm tra trước khi xuất bản) · Tác giả · Thể loại · Tag · Người dùng (chi tiết, ví, membership, nhật ký) · Nhân viên · Vai trò & ma trận quyền · Membership · Giao dịch (chi tiết, hoàn tiền, đối soát, CSV) · Mã giảm giá · Khuyến mãi & banner · Kiểm duyệt · Thông báo · CMS & cấu hình · Hệ thống, tác vụ nền, nhật ký |

## API Backend còn thiếu (đã ghi nhận, chưa tự tạo UI giả)
- Lọc tìm kiếm theo **khoảng thời gian cập nhật** (`updated_since`).
- **Hỗ trợ khách hàng / ticket**, khiếu nại giao dịch.
- **Gamification**: cấp độ, nhiệm vụ, huy hiệu, điểm danh, giới thiệu bạn bè, bảng xếp hạng, đổi điểm.
- **Sự kiện** riêng (hiện dùng loại “event” trong Khuyến mãi); điều khiển bật/tắt từng khu vực trang chủ (hiện điều khiển qua cờ nổi bật/đề xuất, banner, khuyến mãi).
- **Nguồn truy cập (referrer)** cho báo cáo; danh sách ví toàn hệ thống (hiện xem theo từng người dùng).
- Liên kết trực tiếp tới một bình luận (`/comments/:id`) cho thông báo phản hồi.
- Nút “Đăng nhập Google” chưa có UI (Backend đã có `/auth/google`; cần Google Client ID + script GIS).
- Cổng ZaloPay / Stripe chưa có ở Backend.
