# Implementation Plan: Quản lý tài chính cá nhân cốt lõi

**Branch**: `001-core-finance-management` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

**Note**: Plan này được tạo bởi `/speckit.plan`; các quyết định kỹ thuật chi tiết
nằm trong [research.md](./research.md).

## Summary

Xây dựng hệ thống quản lý tài chính cá nhân cốt lõi gồm quản lý ví, danh mục thu
chi, giao dịch thu/chi và tra cứu/thống kê. Điểm nghiệp vụ quan trọng nhất là số
dư ví luôn chính xác sau mọi thao tác thêm, sửa, xóa giao dịch.

Cách tiếp cận kỹ thuật:

- Monorepo hai thư mục `frontend/` (React + TypeScript + Vite) và `backend/`
  (Node.js + Express + TypeScript + PostgreSQL).
- Backend tách đúng ba lớp `routes` → `controllers` → `services`; Service sở hữu
  nghiệp vụ và SQL, Controller chỉ xử lý HTTP, Route chỉ định tuyến và gắn validate.
- Số dư ví là dữ liệu dẫn xuất, tính bằng SQL từ số dư ban đầu và các giao dịch;
  không lưu cột số dư hiện tại để loại bỏ nguy cơ lệch dữ liệu.
- Validate đầu vào bằng Zod ở mọi endpoint; hợp đồng REST JSON mô tả trong
  [contracts/openapi.yaml](./contracts/openapi.yaml).
- Tiền lưu bằng `NUMERIC(15,2)`, trao đổi qua API dưới dạng chuỗi thập phân.
- Không có chức năng AI trong phiên bản này; nếu bổ sung sau, mọi thao tác ghi dữ
  liệu của AI phải đi qua Service nghiệp vụ hiện có.

## Technical Context

**Language/Version**: TypeScript 5.x; Node.js 20 LTS; React 19; Vite 6.x

**Primary Dependencies**:
- Backend: Express 5, `pg`, `zod`, `cors`, `helmet`, `dotenv`, `morgan`,
  `node-pg-migrate`.
- Frontend: React, React Router, `zod`, `lucide-react`.
- Dev/test: `tsx`, `vitest`, `supertest`, `@testing-library/react`,
  `@testing-library/jest-dom`, `typescript`, `@types/node`, `@types/express`,
  `@types/pg`, `@types/cors`, `@types/morgan`, `@types/supertest`.

**Storage**: PostgreSQL 16; migration có phiên bản bằng `node-pg-migrate`; truy vấn
SQL tham số hóa đặt trong Service.

**Testing**: Vitest + React Testing Library cho frontend; Vitest + Supertest cho
API integration backend; PostgreSQL test database riêng cho test tích hợp.

**Target Platform**: Ứng dụng web chạy trên trình duyệt (desktop-first, responsive
cơ bản); máy chủ Node.js chạy cục bộ hoặc môi trường triển khai đơn giản.

**Project Type**: Monorepo web application (`frontend` + `backend`).

**Performance Goals**:
- Tìm kiếm/lọc trên 10.000 giao dịch trả kết quả trong vòng 2 giây (SC-004).
- Thao tác thêm/sửa/xóa giao dịch phản ánh đúng số dư ngay khi người dùng xem lại.
- Danh sách giao dịch phân trang mặc định 20 dòng, tối đa 100 dòng/lần.

**Constraints**:
- Mọi giao tiếp dữ liệu qua REST JSON có validate đầu vào; lỗi dùng envelope thống nhất.
- Backend tách Routes/Controllers/Services; không truy vấn DB ngoài Service.
- Không có AI chạy SQL ghi/xóa trực tiếp.
- Một người dùng, không đăng nhập/phân quyền trong v1; đơn vị tiền tệ VND; số tiền
  tối đa 2 chữ số thập phân; ngày giao dịch là ngày theo lịch địa phương.
- Không hỗ trợ chuyển tiền giữa ví, ngân sách, giao dịch định kỳ, nhập/xuất, đa
  tiền tệ, soft delete hay optimistic locking trong v1.

**Scale/Scope**: 1 người dùng; khoảng 10 ví, 100 danh mục, 10.000 giao dịch; 4 màn
hình chính (Ví, Danh mục, Giao dịch, Thống kê).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Pre-Phase 0 Gate

| Nguyên tắc / ràng buộc | Đánh giá | Cách đáp ứng trong plan |
|---|---|---|
| I. RESTful API & validate đầu vào | PASS | Toàn bộ endpoint REST JSON dưới `/api`; Zod validate body/query/params; lỗi 4xx có cấu trúc nhất quán; hợp đồng OpenAPI. |
| II. Backend ba lớp rõ ràng | PASS | Cấu trúc `routes/`, `controllers/`, `services/`; Controller không truy vấn DB; Service chứa nghiệp vụ và SQL. |
| III. Thao tác dữ liệu của AI qua Service | PASS | Phiên bản này không có AI; ghi rõ mọi tích hợp AI tương lai phải gọi Service, không cấp kênh SQL ghi/xóa trực tiếp. |
| IV. Code rõ ràng, dễ giải trình | PASS | Không ORM/repository layer; SQL rõ ràng trong Service; cấu trúc feature đơn giản; comment ở hàm quan trọng. |
| Ràng buộc công nghệ | PASS | Monorepo đúng `frontend/` + `backend/`; React/TypeScript/Vite; Node/Express/TypeScript/PostgreSQL. |

**Gate result**: PASS. Không có vi phạm cần biện luận; Complexity Tracking không cần
điền.

### Post-Phase 1 Design Re-check

- **Data model**: số dư ví là dữ liệu dẫn xuất; khóa ngoại `ON DELETE RESTRICT`
  bảo vệ dữ liệu; không có bảng AI riêng hay đường ghi SQL trực tiếp cho AI. **PASS**
- **Contracts**: mọi endpoint có JSON schema, validate đầu vào, mã lỗi thống nhất.
  **PASS**
- **Layering**: contract không làm lộ chi tiết DB; mọi truy vấn sẽ nằm trong
  Service. **PASS**
- **Kết luận**: Thiết kế sau Phase 1 tiếp tục tuân thủ Hiến pháp. **PASS**

## Project Structure

### Documentation (this feature)

```text
specs/001-core-finance-management/
├── plan.md              # File này
├── research.md          # Phase 0: quyết định kỹ thuật
├── data-model.md        # Phase 1: mô hình dữ liệu
├── quickstart.md        # Phase 1: hướng dẫn kiểm chứng
├── contracts/
│   └── openapi.yaml     # Phase 1: hợp đồng REST JSON
├── checklists/
│   └── requirements.md  # Checklist chất lượng spec
└── tasks.md             # Phase 2 (/speckit.tasks - chưa tạo)
```

### Source Code (repository root)

```text
backend/
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── .env.example
├── migrations/
│   └── 001_create_core_tables.js
├── src/
│   ├── server.ts
│   ├── app.ts
│   ├── config/
│   │   └── env.ts
│   ├── db/
│   │   └── pool.ts
│   ├── routes/
│   │   ├── index.ts
│   │   ├── health.routes.ts
│   │   ├── wallet.routes.ts
│   │   ├── category.routes.ts
│   │   ├── transaction.routes.ts
│   │   └── statistics.routes.ts
│   ├── controllers/
│   │   ├── health.controller.ts
│   │   ├── wallet.controller.ts
│   │   ├── category.controller.ts
│   │   ├── transaction.controller.ts
│   │   └── statistics.controller.ts
│   ├── services/
│   │   ├── wallet.service.ts
│   │   ├── category.service.ts
│   │   ├── transaction.service.ts
│   │   └── statistics.service.ts
│   ├── middleware/
│   │   ├── validate.ts
│   │   ├── error-handler.ts
│   │   └── not-found.ts
│   ├── validation/
│   │   ├── common.ts
│   │   ├── wallet.schema.ts
│   │   ├── category.schema.ts
│   │   ├── transaction.schema.ts
│   │   └── statistics.schema.ts
│   ├── types/
│   │   └── domain.ts
│   └── utils/
│       ├── app-error.ts
│       ├── async-handler.ts
│       └── money.ts
└── tests/
    ├── helpers/
    ├── unit/
    └── integration/

frontend/
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── .env.example
├── index.html
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── api/
│   │   ├── client.ts
│   │   ├── wallets.ts
│   │   ├── categories.ts
│   │   ├── transactions.ts
│   │   └── statistics.ts
│   ├── components/
│   │   ├── layout/
│   │   ├── forms/
│   │   └── ui/
│   ├── features/
│   │   ├── wallets/
│   │   ├── categories/
│   │   ├── transactions/
│   │   └── statistics/
│   ├── hooks/
│   ├── pages/
│   │   ├── WalletsPage.tsx
│   │   ├── CategoriesPage.tsx
│   │   ├── TransactionsPage.tsx
│   │   └── StatisticsPage.tsx
│   ├── styles/
│   ├── types/
│   └── utils/
└── tests/
```

**Structure Decision**: Chọn monorepo web application đúng hai thư mục
`frontend/` và `backend/` theo Hiến pháp, không thêm package dùng chung. Backend
giữ đúng mô hình ba lớp Routes → Controllers → Services; SQL và nghiệp vụ chỉ nằm
trong `services/`. Frontend tổ chức theo feature folder, dùng một API client chung
và các trang độc lập cho Ví, Danh mục, Giao dịch, Thống kê.

## API Surface Summary

Hợp đồng chi tiết: [contracts/openapi.yaml](./contracts/openapi.yaml).

| Nhóm | Endpoint chính |
|---|---|
| Health | `GET /api/health` |
| Wallets | `GET/POST /api/wallets`, `GET/PATCH/DELETE /api/wallets/{walletId}` |
| Categories | `GET/POST /api/categories`, `GET/PATCH/DELETE /api/categories/{categoryId}` |
| Transactions | `GET/POST /api/transactions`, `GET/PATCH/DELETE /api/transactions/{transactionId}` |
| Statistics | `GET /api/statistics` |

Quy ước response:

- Thành công: `{ "data": ... }`; danh sách giao dịch thêm `"meta"` phân trang.
- Lỗi: `{ "error": { "code", "message", "details?" } }`.
- Mã lỗi: `VALIDATION_ERROR` (400), `NOT_FOUND` (404), `CONFLICT` (409),
  `INTERNAL_ERROR` (500).
- `DELETE` thành công trả `204`.

## Implementation Phases (Định hướng cho `/speckit.tasks`)

1. **Nền tảng backend**: cấu hình env, connection pool, Express app, middleware lỗi,
   health check, migration tạo ba bảng và index.
2. **Ví và danh mục**: Zod schemas, services, controllers, routes; xử lý trùng tên,
   chặn xóa khi đang dùng, chặn đổi loại danh mục đang dùng.
3. **Giao dịch và số dư**: CRUD giao dịch, validate loại danh mục khớp loại giao
   dịch, ngày không tương lai, tìm kiếm/lọc/phân trang; số dư ví tính dẫn xuất.
4. **Thống kê**: tổng thu, tổng chi, chênh lệch theo bộ lọc và tổng số dư tất cả ví.
5. **Frontend**: API client, trang Ví, Danh mục, Giao dịch, Thống kê; form validate,
   trạng thái loading/error/empty, cập nhật lại số dư sau mỗi thao tác.
6. **Kiểm thử và kiểm chứng**: unit/integration tests, chạy quickstart end-to-end.

## Testing Strategy

- **Backend unit**: validation schema, định dạng tiền, quy tắc nghiệp vụ thuần.
- **Backend integration** (Supertest + PostgreSQL test DB): CRUD ví/danh mục/giao dịch,
  số dư sau thêm/sửa/xóa/đổi ví, chặn xóa ví/danh mục đang dùng, trùng tên, lọc kết
  hợp, phân trang, thống kê, lỗi validate và các mã trạng thái.
- **Frontend**: form validation, hiển thị số dư, danh sách giao dịch, trạng thái
  rỗng/lỗi, luồng thêm/sửa/xóa với API được mock.
- **End-to-end thủ công**: các kịch bản trong [quickstart.md](./quickstart.md).
- **Nguyên tắc**: mỗi FR trong spec có ít nhất một kiểm chứng tự động hoặc một
  bước kiểm chứng rõ ràng trong quickstart.

## Risks & Mitigations

| Rủi ro | Giảm thiểu |
|---|---|
| Số dư ví lệch sau sửa/xóa giao dịch | Không lưu số dư hiện tại; tính dẫn xuất bằng SQL từ giao dịch. |
| Xóa ví/danh mục làm mồ côi giao dịch | Service kiểm tra và trả 409; khóa ngoại `ON DELETE RESTRICT`. |
| Validation frontend/backend lệch nhau | Backend là nguồn quyết định cuối cùng; OpenAPI + integration test; frontend validate cùng quy tắc. |
| Tìm kiếm chậm khi dữ liệu tăng | Index theo ví/danh mục/ngày; phân trang; cân nhắc `pg_trgm` nếu cần. |
| Sai số tiền tệ | `NUMERIC(15,2)`; API dùng chuỗi thập phân; phép tính trong SQL. |
| Mở rộng scope ngoài đồ án | Danh sách out-of-scope trong spec và Assumptions được giữ nguyên. |

## Complexity Tracking

Không có vi phạm Hiến pháp; không cần biện luận độ phức tạp bổ sung.
