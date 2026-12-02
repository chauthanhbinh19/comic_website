# Reading Platform – Backend

Modular monolith: Express 5 · Sequelize 6 · **MySQL** · JWT. Không thêm thư viện bắt buộc nào so với `package.json` hiện có
(`nodemailer` là tùy chọn nếu muốn gửi email thật).

> **Trạng thái kiểm chứng**: code được viết và kiểm tra tĩnh (cú pháp, require, tên model/alias, 35 unit test logic thuần đã chạy xanh).
> **Chưa chạy với MySQL thật** – hãy chạy theo mục "Chạy lần đầu" và gửi log lỗi nếu có.

## Chạy lần đầu
```bash
# 1. gộp thư mục này vào Backend/ (src, test, .env.example). Giữ package.json của bạn, chỉ thêm:
#    "db:seed": "node src/seeders/seed.js"   và   "jest": { "testEnvironment": "node" }
# 2. .sequelizerc  -> xem .sequelizerc.suggested (trỏ config/migrations vào src/)
cp .env.example .env        # điền DB_*, JWT_ACCESS_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm run db:migrate          # 11 migration, 53 bảng, utf8mb4
npm run db:seed             # permissions + 7 role hệ thống + super admin đầu tiên
npm run dev                 # http://localhost:3000/api/v1/docs  (Swagger UI, sinh tự động từ route)
npm test                    # unit + app tests (không cần DB)
RUN_DB_TESTS=true NODE_ENV=test npx jest test/integration/finance.db.test.js   # test tiền/ví/thanh toán trên MySQL thật
```

## Cấu trúc
```
src/
  config/        env, database (dùng chung cho sequelize-cli), sequelize, cloudinary
  constants/     permissions.js  <- nguồn duy nhất cho permission + role mặc định
  models/        53 model SINH TỪ CÙNG SCHEMA với migration + associations.js
  migrations/    11 file theo thứ tự phụ thuộc
  middlewares/   auth (JWT, RBAC), rateLimit, upload (Cloudinary), errorHandler, metrics, requestContext
  utils/         ApiError, validator, crud (CRUD admin dùng chung), sanitize (HTML allow-list), pagination, cache, logger (redact)
  services/      wallet (sổ cái), coupon, notification (+SSE), audit, mail
  modules/       auth users rbac catalog books chapters reader social membership wallet payment promotion
                 notification moderation dashboard cms system   (routes -> controller -> service -> models)
  jobs/          scheduler (đăng chương hẹn giờ, hết hạn membership, hết hạn thanh toán, chiến dịch thông báo...)
  docs/          recorder: sinh OpenAPI từ chính các route đã đăng ký
test/unit        logic thuần (membership, access policy, validator, sanitize, chữ ký VNPay/MoMo, pagination)
test/integration app boot không DB + finance.db.test.js (cần MySQL)
```
Phản hồi: `{success:true,data,meta}` / `{success:false,error:{code,message,details,request_id}}`. Tiền là số nguyên VND.

## Quy tắc nghiệp vụ chính
**Quyền đọc chương** (`reader/access.policy.js`, thuần, có test): free → mở; đã mua → mở; truyện độc quyền cần gói `can_read_exclusive`
(chương free vẫn xem thử được); chương `membership` cần tier ≥ `required_tier`; chương `paid` mở bằng gói `can_read_paid`, mua bằng ví,
hoặc dùng lượt mở khóa miễn phí. Bị khóa → `403 CHAPTER_LOCKED` kèm giá, giá sau giảm của gói, còn lượt miễn phí hay không.

**Ví / sổ cái**: mọi biến động đi qua `wallet.applyEntry` trong transaction, khóa dòng ví `SELECT … FOR UPDATE`, ghi `balance_before/after`,
`idempotency_key` unique chống ghi trùng, không cho âm số dư, ví `frozen` chặn chi tiêu. Chi tiêu dùng số dư khuyến mãi trước.

**Mở khóa chương**: khóa ví → kiểm tra đã sở hữu → trừ tiền → tạo `chapter_purchases` (unique `user_id+chapter_id`). Gọi song song vẫn chỉ trừ một lần.

**Thanh toán**: tạo giao dịch `pending` → cổng trả URL. Webhook: (1) xác minh chữ ký HMAC (VNPay SHA512, MoMo SHA256) (2) tìm đơn
(3) khớp số tiền (4) `payment_events` unique `(provider,event_id)` → callback lặp không xử lý lại (5) cộng ví / kích hoạt gói dưới khóa dòng.
Không bao giờ ghi nhận thành công nếu chưa có callback hợp lệ. Giao dịch hết hạn do job. Đối soát: `GET /admin/payments/reconcile`.

**Membership**: mua mới / gia hạn (cộng dồn từ ngày hết hạn) / nâng cấp (quy đổi phần còn lại của gói cũ theo tỷ lệ ngày) /
hạ gói bị chặn đến khi gói hiện tại hết hạn / tạm dừng & tiếp tục (lùi ngày hết hạn) / dùng thử một lần / tặng / hoàn tiền (hủy gói khi hoàn đủ).
Nếu thanh toán cổng thành công nhưng không kích hoạt được gói (trạng thái đổi), tiền được hoàn vào ví thay vì mất.

**Hoàn tiền**: nạp tiền → thu hồi từ ví (không đủ số dư thì từ chối) và hoàn qua cổng (đánh dấu hoàn tất thủ công); gói → hoàn về ví tức thì hoặc chờ hoàn qua cổng.

**RBAC**: permission dạng `module.action`, role có `level`. Nhân viên chỉ tạo/sửa role & tài khoản **thấp cấp hơn**, chỉ cấp quyền mình đang có,
không tự đổi role/khóa chính mình; đổi role/khóa tài khoản làm mất hiệu lực token ngay (`token_version`).

**Bảo mật**: bcrypt, access JWT 15' + refresh xoay vòng (phát hiện dùng lại → thu hồi cả họ phiên), giới hạn thiết bị theo gói, chống brute-force
(theo identifier và IP), rate limit, allow-list HTML, kiểm tra MIME/dung lượng upload, log tự che trường nhạy cảm, audit log mọi thao tác admin.

**Đếm lượt đọc**: bỏ bot, mỗi người một lượt/chương/30 phút (`chapter_views.counted`), tăng bộ đếm bằng `increment` nguyên tử.

## Chưa làm / hạn chế (nói rõ để không hiểu nhầm)
- **Chưa có Frontend** (Admin UI, Reader UI). Backend + OpenAPI đã sẵn để tích hợp.
- Cổng **ZaloPay, Stripe** mới khai báo trong enum, chưa có adapter (trả `501 PROVIDER_NOT_IMPLEMENTED`). VNPay, MoMo đã làm theo tài liệu công khai, **cần test sandbox thật**.
- Email thật cần `npm i nodemailer` + SMTP; push notification (FCM/APNs) chưa có; thông báo realtime dùng SSE trên một instance.
- Cache, rate limit, scheduler chạy **trong tiến trình**; nhiều instance cần Redis / queue (BullMQ) và chỉ bật `JOBS_ENABLED` ở một instance.
- Chưa có: ticket hỗ trợ khách hàng, gamification (cấp độ, nhiệm vụ, huy hiệu, bảng xếp hạng – Phase 8), xác minh số điện thoại, OAuth ngoài Google,
  tỷ giá đa tiền tệ, import/export truyện hàng loạt, đa ngôn ngữ nội dung, backup tự động (dùng `mysqldump` + cron), CI/CD.
- Tìm kiếm dùng `LIKE`; khi dữ liệu lớn nên thêm FULLTEXT hoặc Meilisearch/Elasticsearch.
- Tổng hợp thống kê truy vấn trực tiếp (có cache 60s); khi lớn nên tạo bảng tổng hợp theo ngày.
- Nhật ký API/lỗi hiện là bộ đệm trong RAM (`/admin/system/metrics`), chưa lưu bền.
