# Research: Quản lý tài chính cá nhân cốt lõi

**Feature**: `001-core-finance-management`

**Date**: 2026-12-22

**Spec**: [spec.md](./spec.md)

## 1. Kiến trúc tổng thể

- **Decision**: Giữ monorepo đúng hai thư mục `frontend/` và `backend/`; không tạo
  package dùng chung thứ ba. Hợp đồng API được mô tả trong
  `specs/001-core-finance-management/contracts/openapi.yaml`.
- **Rationale**: Tuân thủ ràng buộc monorepo trong Hiến pháp, giảm cấu hình build
  và giữ cấu trúc dễ giải trình. Frontend và backend có thể được phát triển, chạy
  và kiểm thử độc lập.
- **Alternatives considered**:
  - Thêm `packages/shared` để chia sẻ type/schema: bị loại vì làm phức tạp build
    và vượt khỏi mô hình hai thư mục đã chốt.
  - Tách hai repository: bị loại vì khó đồng bộ hợp đồng API và không cần thiết
    cho phạm vi đồ án.

## 2. Cách xác định số dư ví

- **Decision**: Không lưu cột `current_balance` trong bảng `wallets`. Số dư hiện
  tại được tính khi đọc bằng công thức:
  `initial_balance + SUM(income) - SUM(expense)` của các giao dịch thuộc ví.
- **Rationale**: Đây là cách duy nhất loại bỏ hoàn toàn nguy cơ số dư bị lệch so
  với lịch sử giao dịch. Thêm, sửa, xóa giao dịch chỉ cần thay đổi bảng giao dịch;
  số dư tự đúng ở lần đọc kế tiếp. Cách này cũng khớp với spec: số dư hiện tại là
  giá trị dẫn xuất, không phải số người dùng tự nhập.
- **Alternatives considered**:
  - Lưu `current_balance` và cập nhật trong từng thao tác: cần transaction nhiều
    bảng, dễ sai khi sửa/xóa hoặc khi thao tác thất bại giữa chừng.
  - Dùng trigger PostgreSQL: đúng nhưng khó giải trình và khó kiểm thử hơn so với
    một câu SQL tổng hợp trong Service.
  - Materialized view: thêm bước refresh và độ trễ, không cần cho quy mô 10.000
    giao dịch.

## 3. Truy cập cơ sở dữ liệu

- **Decision**: Dùng driver `pg` với connection pool và SQL tham số hóa đặt trong
  các Service. Dùng `node-pg-migrate` cho migration có phiên bản.
- **Rationale**: SQL hiển thị rõ nghiệp vụ, dễ giải trình trước hội đồng, không bị
  che bởi ORM. Service là nơi duy nhất chứa truy vấn DB theo Hiến pháp. Migration
  có phiên bản giúp tái lập schema khi chấm bài.
- **Alternatives considered**:
  - Prisma/Drizzle: type-safe nhưng thêm lớp trừu tượng, codegen và khái niệm mới.
  - Knex: vẫn là query builder, không cần thiết cho phạm vi nhỏ.
  - Tự viết migration runner: lặp lại chức năng đã có, tăng code phải bảo trì.

## 4. Validate dữ liệu đầu vào

- **Decision**: Dùng Zod cho schema validate ở backend (body, query, route params)
  và cho form frontend. Backend là nơi quyết định cuối cùng; frontend validate để
  phản hồi nhanh. Hợp đồng OpenAPI là tài liệu tham chiếu chung.
- **Rationale**: Zod suy ra TypeScript type từ schema, thông báo lỗi theo trường
  rõ ràng, dễ tái sử dụng cho middleware. Phù hợp với yêu cầu validate đầu vào của
  Hiến pháp mà không cần thêm framework nặng.
- **Alternatives considered**:
  - `express-validator`: gắn chặt vào middleware, khó suy ra type.
  - Joi: mạnh nhưng kém thuận lợi hơn cho TypeScript.
  - Validate thủ công: dễ bỏ sót và lặp code.
- **Trade-off**: Schema frontend và backend được viết riêng vì không có package
  dùng chung; contract test và OpenAPI giúp phát hiện lệch.

## 5. Biểu diễn tiền tệ

- **Decision**: Lưu số tiền bằng `NUMERIC(15,2)` trong PostgreSQL. API nhận và trả
  số tiền dưới dạng chuỗi thập phân (ví dụ `"100000.00"`), validate bằng biểu thức
  chính quy và kiểm tra lớn hơn 0. Các phép cộng/trừ/tổng được thực hiện trong SQL.
- **Rationale**: `NUMERIC` là kiểu chính xác, tránh sai số dấu phẩy động. Dùng
  chuỗi trong JSON tránh mất chính xác khi client dùng số thực. SQL đảm nhận phép
  tính tổng nên không phát sinh sai số ở JavaScript.
- **Alternatives considered**:
  - Số nguyên minor units (cent): chính xác nhưng thêm bước quy đổi ở mọi tầng.
  - `number` JavaScript: có nguy cơ sai số và khó bảo đảm đúng 2 chữ số thập phân.
  - `FLOAT/DOUBLE`: không chấp nhận cho dữ liệu tài chính.

## 6. Hợp đồng REST và lỗi

- **Decision**: API JSON dưới tiền tố `/api`. Response thành công dùng
  `{ "data": ... }` hoặc `{ "data": [...], "meta": ... }`; lỗi dùng
  `{ "error": { "code", "message", "details?" } }`. Mã trạng thái: 200, 201, 204,
  400, 404, 409, 500.
- **Rationale**: Một hình dạng response thống nhất giúp frontend xử lý lỗi và phân
  trang nhất quán; đáp ứng yêu cầu REST JSON và lỗi rõ ràng của Hiến pháp.
- **Alternatives considered**:
  - Trả dữ liệu trần không envelope: đơn giản nhưng khó phân biệt lỗi và metadata.
  - GraphQL/RPC: không cần thiết và không đúng yêu cầu REST.
  - Dùng 422 cho lỗi nghiệp vụ: có thể tốt, nhưng 400/409 đủ rõ cho phạm vi này.

## 7. Phân trang danh sách giao dịch

- **Decision**: Dùng phân trang theo offset với `page` (mặc định 1) và `pageSize`
  (mặc định 20, tối đa 100). Trả `meta.total`, `meta.page`, `meta.pageSize`.
- **Rationale**: Với 10.000 giao dịch, không nên trả toàn bộ danh sách. Offset
  pagination dễ hiểu, dễ triển khai và đủ tốt cho quy mô một người dùng.
- **Alternatives considered**:
  - Không phân trang: payload lớn, chậm và khó dùng.
  - Cursor pagination: hiệu quả hơn nhưng phức tạp hơn mức cần thiết.

## 8. Phạm vi người dùng và xác thực

- **Decision**: Phiên bản này là ứng dụng một người dùng, không có đăng nhập và
  không có `user_id` trong schema. Dữ liệu thuộc một hồ sơ cá nhân duy nhất.
- **Rationale**: Spec đã tuyên bố rõ đăng nhập/phân quyền nằm ngoài phạm vi. Giữ
  đơn giản giúp tập trung vào nghiệp vụ tài chính và giảm khối lượng giải trình.
- **Alternatives considered**:
  - Thêm đăng nhập ngay: mở rộng đáng kể scope, cần bảng user, session/token và
    phân quyền dữ liệu.
  - Passcode cục bộ: thêm UX nhưng không giải quyết đầy đủ yêu cầu bảo mật.
- **Security note**: Khi triển khai công khai phải bổ sung xác thực và phân quyền;
  trong phạm vi đồ án, chạy trên môi trường tin cậy.

## 9. Ngày giao dịch

- **Decision**: Dùng kiểu `DATE` và định dạng `YYYY-MM-DD`; ngày giao dịch là ngày
  theo lịch địa phương, không có giờ/timezone. Service từ chối ngày sau ngày hiện
  tại. Khoảng lọc `from`/`to` bao gồm cả hai đầu.
- **Rationale**: Spec yêu cầu ngày giao dịch, không yêu cầu giờ. `DATE` tránh lệch
  múi giờ và làm bộ lọc dễ hiểu.
- **Alternatives considered**:
  - `TIMESTAMPTZ`: cần xử lý timezone, không cần cho phạm vi này.
  - Lưu chuỗi ngày: mất kiểm tra kiểu và so sánh khoảng.

## 10. Tìm kiếm và lọc

- **Decision**: Tìm kiếm bằng `ILIKE '%keyword%'` trên ghi chú giao dịch, tên danh
  mục và tên ví. Các bộ lọc thời gian, danh mục, ví kết hợp bằng AND. Tạo index
  trên khóa ngoại và ngày giao dịch; chỉ cân nhắc `pg_trgm` nếu kiểm thử hiệu
  năng 10.000 giao dịch không đạt.
- **Rationale**: Quy mô dữ liệu nhỏ, `ILIKE` đơn giản và dễ giải trình. Spec chỉ
  yêu cầu không phân biệt hoa/thường, không yêu cầu không phân biệt dấu; vì vậy
  tìm kiếm có phân biệt dấu tiếng Việt (ví dụ "Lương" khớp "lương" nhưng không khớp
  "luong"). Có thể bổ sung extension `unaccent` sau nếu người dùng cần.
- **Alternatives considered**:
  - PostgreSQL full-text search: cấu hình ngôn ngữ, xếp hạng và stemming là quá
    mức cho tìm kiếm một phần đơn giản.
  - `pg_trgm` ngay từ đầu: thêm extension/index khi chưa chứng minh cần thiết.
  - `unaccent` ngay từ đầu: cải thiện tìm kiếm tiếng Việt nhưng thêm extension và
    thay đổi ngữ nghĩa so với spec hiện tại.

## 11. Toàn vẹn dữ liệu và xóa

- **Decision**: Khóa ngoại `transactions.wallet_id` và `transactions.category_id`
  dùng `ON DELETE RESTRICT`. Service kiểm tra và trả 409 khi xóa ví/danh mục đang
  được sử dụng. Giao dịch bị xóa cứng; không có soft delete trong v1. Danh mục
  đang được dùng không được đổi loại.
- **Rationale**: Ngăn mất dữ liệu và giữ số dư nhất quán. `RESTRICT` là lớp bảo vệ
  cuối cùng nếu Service bị bỏ qua; Service cung cấp thông báo thân thiện.
- **Alternatives considered**:
  - `ON DELETE CASCADE`: xóa dây chuyền giao dịch, không phù hợp với dữ liệu tài chính.
  - Chuyển giao dịch sang ví/danh mục khác trước khi xóa: thêm luồng UX và thao tác
    hàng loạt, ngoài phạm vi.
  - Soft delete: cần cột trạng thái và lọc ở mọi truy vấn, không cần cho đồ án.

## 12. Kiến trúc backend ba lớp

- **Decision**: Tổ chức `routes/` → `controllers/` → `services/`. Route chỉ gắn
  middleware và trỏ handler; Controller chỉ đọc request/gọi Service/trả response;
  Service chứa nghiệp vụ và SQL. Không thêm repository layer.
- **Rationale**: Tuân thủ Hiến pháp, giữ luồng xử lý ngắn và dễ giải trình. Với
  phạm vi nhỏ, repository layer là trừu tượng thừa.
- **Alternatives considered**:
  - Repository pattern: tăng số lớp, không cần khi Service đã sở hữu truy vấn.
  - Fat controller: vi phạm ranh giới lớp và khó kiểm thử.
  - ORM model: thêm lớp trừu tượng và che SQL.

## 13. Frontend

- **Decision**: React + TypeScript + Vite; React Router cho các màn hình; fetch
  wrapper và custom hooks cho dữ liệu; CSS thuần/CSS module; `lucide-react` cho
  biểu tượng danh mục. Không dùng global state library, UI kit hay chart library.
- **Rationale**: Ít phụ thuộc, dễ đọc, dễ giải trình. Các màn hình có thể tách theo
  feature folder và dùng chung một API client.
- **Alternatives considered**:
  - TanStack Query: caching/refetch tốt nhưng thêm khái niệm và dependency.
  - Redux: quá mức cho dữ liệu server-centric.
  - MUI/Tailwind: tăng cấu hình và che logic CSS cơ bản.
  - Chart library: spec chỉ yêu cầu tổng số, không yêu cầu biểu đồ.

## 14. Kiểm thử

- **Decision**: Dùng Vitest cho cả frontend và backend; React Testing Library cho
  component/form; Supertest cho API integration; chạy test backend với một
  PostgreSQL test database riêng. Không thêm E2E framework trong v1; quickstart
  đóng vai trò kiểm thử end-to-end thủ công.
- **Rationale**: Vitest tương thích Vite, cấu hình nhẹ, chạy nhanh. Supertest kiểm
  tra đúng hợp đồng REST. Test DB thật bắt được lỗi SQL/constraint mà mock bỏ qua.
- **Alternatives considered**:
  - Jest: cần cấu hình thêm cho ESM/TypeScript/Vite.
  - Playwright: hữu ích nhưng thêm trình duyệt và thời gian chạy; có thể bổ sung sau.
  - Mock toàn bộ DB: không kiểm chứng được ràng buộc và câu SQL thật.

## 15. Ranh giới AI

- **Decision**: Phiên bản này không có chức năng AI. Nếu bổ sung sau, mọi thao tác
  thêm/sửa/xóa giao dịch của AI phải gọi Service nghiệp vụ hiện có; AI không được
  cấp công cụ chạy SQL ghi/xóa trực tiếp.
- **Rationale**: Tuân thủ Nguyên tắc III của Hiến pháp và giữ một đường ghi dữ liệu
  duy nhất.
- **Alternatives considered**:
  - Cho AI chạy SQL trực tiếp: bị cấm bởi Hiến pháp.
  - Tách microservice AI riêng: ngoài phạm vi và tăng độ phức tạp vận hành.

## 16. Đồng thời và quan sát

- **Decision**: Chấp nhận last-write-wins cho chỉnh sửa đồng thời trong v1; không
  dùng optimistic locking. Ghi request log ở môi trường phát triển và có endpoint
  health check; chưa thêm metrics/tracing.
- **Rationale**: Ứng dụng một người dùng, xung đột đồng thời là ngoại lệ. Giữ đơn
  giản; có thể bổ sung version column/ETag sau nếu cần.
- **Alternatives considered**:
  - Optimistic locking bằng `version`: an toàn hơn nhưng thêm cột, kiểm tra và xử
    lý lỗi 409 ở mọi form.
  - OpenTelemetry/metrics: quá mức cho đồ án và không có yêu cầu vận hành.

## Kết luận

Tất cả điểm chưa rõ trong Technical Context đã được quyết định; không còn điểm
mở nào cần làm rõ. Các quyết định trên bám sát Hiến pháp: REST JSON có validate,
backend ba lớp, Service sở hữu truy vấn DB, không có đường ghi SQL trực tiếp cho
AI, và cấu trúc đơn giản để giải trình.
