# Data Model: Quản lý tài chính cá nhân cốt lõi

**Feature**: `001-core-finance-management`

**Date**: 2026-12-22

**Spec**: [spec.md](./spec.md)

**Research**: [research.md](./research.md)

## Tổng quan

Mô hình dữ liệu gồm ba bảng nghiệp vụ: `wallets`, `categories`, `transactions`.
Không có bảng người dùng vì phạm vi v1 là một hồ sơ cá nhân duy nhất. Số dư ví và
các tổng thống kê là dữ liệu dẫn xuất, không lưu trùng để tránh sai lệch.

```mermaid
erDiagram
    WALLETS ||--o{ TRANSACTIONS : "có giao dịch"
    CATEGORIES ||--o{ TRANSACTIONS : "phân loại"

    WALLETS {
        uuid id PK
        varchar name
        varchar type
        numeric initial_balance
        timestamptz created_at
        timestamptz updated_at
    }

    CATEGORIES {
        uuid id PK
        varchar name
        varchar type
        varchar icon
        char color
        timestamptz created_at
        timestamptz updated_at
    }

    TRANSACTIONS {
        uuid id PK
        uuid wallet_id FK
        uuid category_id FK
        varchar type
        numeric amount
        date transaction_date
        varchar note
        timestamptz created_at
        timestamptz updated_at
    }
```

## Quy ước chung

- Khóa chính dùng `UUID`, sinh bằng `gen_random_uuid()`.
- Thời gian dùng `TIMESTAMPTZ`; ngày giao dịch dùng `DATE` (không có giờ/timezone).
- Tiền dùng `NUMERIC(15,2)` để tính chính xác; API trao đổi số tiền dưới dạng
  chuỗi thập phân.
- `created_at` và `updated_at` do Service đặt khi ghi dữ liệu.
- Không có `deleted_at`; giao dịch bị xóa cứng trong v1.

## Bảng `wallets`

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Định danh ví |
| `name` | `VARCHAR(100)` | NOT NULL, unique theo `lower(name)` | Tên ví, không phân biệt hoa/thường |
| `type` | `TEXT` | NOT NULL, CHECK `cash, bank, e_wallet, other` | Loại ví |
| `initial_balance` | `NUMERIC(15,2)` | NOT NULL, CHECK `>= 0` | Số dư ban đầu |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` | Thời điểm tạo |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` | Thời điểm cập nhật gần nhất |

**Quan hệ**: một ví có thể có nhiều giao dịch; giao dịch tham chiếu ví bằng
`wallet_id`.

**Số dư hiện tại (dẫn xuất, không phải cột)**:

```text
current_balance =
  initial_balance
  + COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0)
  - COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0)
```

Công thức được tính trong câu SQL đọc danh sách/chi tiết ví. Vì vậy thêm, sửa hoặc
xóa giao dịch không cần cập nhật thêm bảng `wallets`.

**Quy tắc nghiệp vụ**:

- Tên ví là duy nhất trên toàn hệ thống, so sánh không phân biệt hoa/thường.
- `initial_balance` phải lớn hơn hoặc bằng 0.
- Được sửa tên, loại ví và số dư ban đầu. Sửa số dư ban đầu làm số dư hiện tại thay
  đổi đúng phần chênh lệch vì công thức dùng giá trị mới.
- Chỉ được xóa ví khi không còn giao dịch nào. Khóa ngoại `ON DELETE RESTRICT` là
  lớp bảo vệ cuối cùng; Service kiểm tra trước và trả lỗi 409.

## Bảng `categories`

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Định danh danh mục |
| `name` | `VARCHAR(100)` | NOT NULL | Tên danh mục |
| `type` | `TEXT` | NOT NULL, CHECK `income, expense` | Loại Thu hoặc Chi |
| `icon` | `VARCHAR(50)` | NOT NULL | Tên biểu tượng (ví dụ `utensils`) |
| `color` | `CHAR(7)` | NOT NULL, CHECK `^#[0-9A-Fa-f]{6}$` | Màu HEX |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` | Thời điểm tạo |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` | Thời điểm cập nhật gần nhất |

**Ràng buộc duy nhất**: `UNIQUE (type, lower(name))` — cùng tên nhưng khác loại
Thu/Chi được phép; trùng tên trong cùng loại bị từ chối.

**Quan hệ**: một danh mục có thể được nhiều giao dịch sử dụng; giao dịch tham
chiếu danh mục bằng `category_id`.

**Quy tắc nghiệp vụ**:

- `type` chỉ nhận `income` hoặc `expense`.
- Được sửa tên, biểu tượng và màu sắc.
- Không được đổi `type` nếu danh mục đang được giao dịch sử dụng.
- Chỉ được xóa danh mục khi không còn giao dịch nào. Khóa ngoại
  `ON DELETE RESTRICT` bảo vệ dữ liệu; Service trả lỗi 409 kèm lý do.

## Bảng `transactions`

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Định danh giao dịch |
| `wallet_id` | `UUID` | NOT NULL, FK → `wallets(id)` ON DELETE RESTRICT | Ví thực hiện |
| `category_id` | `UUID` | NOT NULL, FK → `categories(id)` ON DELETE RESTRICT | Danh mục phân loại |
| `type` | `TEXT` | NOT NULL, CHECK `income, expense` | Loại giao dịch |
| `amount` | `NUMERIC(15,2)` | NOT NULL, CHECK `> 0` | Số tiền |
| `transaction_date` | `DATE` | NOT NULL | Ngày giao dịch |
| `note` | `VARCHAR(500)` | NULL | Ghi chú tùy chọn |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` | Thời điểm tạo |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` | Thời điểm cập nhật gần nhất |

**Quan hệ**: mỗi giao dịch thuộc đúng một ví và một danh mục. `type` của giao dịch
phải khớp `type` của danh mục; ràng buộc liên bảng này do Service kiểm tra trước
khi ghi (và được phủ bằng test integration).

**Quy tắc nghiệp vụ**:

- `amount` phải là số dương, tối đa 2 chữ số thập phân.
- `transaction_date` phải là ngày hợp lệ và không sau ngày hiện tại.
- `note` có thể rỗng, tối đa 500 ký tự.
- Thêm giao dịch: số dư ví thay đổi ngay qua công thức dẫn xuất.
- Sửa giao dịch: nếu đổi số tiền, loại hoặc ví, công thức tự phản ánh đúng vì chỉ
  có một bản ghi giao dịch được cập nhật; không có bản ghi số dư nào cần sửa.
- Xóa giao dịch: bản ghi bị xóa cứng; số dư ví tự giảm/tăng tương ứng ở lần đọc
  kế tiếp.
- Danh sách mặc định sắp xếp `transaction_date DESC, created_at DESC`.

## Index dự kiến

| Index | Mục đích |
|---|---|
| `wallets (lower(name))` unique | Chặn trùng tên ví |
| `categories (type, lower(name))` unique | Chặn trùng tên trong cùng loại |
| `transactions (wallet_id, transaction_date DESC)` | Lọc theo ví và sắp xếp |
| `transactions (category_id, transaction_date DESC)` | Lọc theo danh mục |
| `transactions (transaction_date DESC, created_at DESC)` | Danh sách mặc định và lọc thời gian |
| `transactions (created_at DESC)` | Hỗ trợ sắp xếp cùng ngày |

Tìm kiếm từ khóa dùng `ILIKE` trên `transactions.note`, `categories.name` và
`wallets.name` (không phân biệt hoa/thường, có phân biệt dấu tiếng Việt). Với
10.000 giao dịch, index hiện có đủ cho mục tiêu 2 giây; chỉ bổ sung `pg_trgm`
hoặc `unaccent` nếu kiểm thử hiệu năng/UX chứng minh cần thiết.

## Dữ liệu dẫn xuất và thống kê

### Số dư ví

- `current_balance` được tính từ `initial_balance` và toàn bộ giao dịch của ví.
- Không lưu cột này trong bảng `wallets`.
- Khi trả danh sách ví, Service dùng `LEFT JOIN` + `SUM` để trả số dư cho từng ví.

### Tổng hợp tài chính

Với tập giao dịch sau khi áp dụng từ khóa và bộ lọc:

```text
total_income  = SUM(amount) WHERE type = 'income'
total_expense = SUM(amount) WHERE type = 'expense'
net           = total_income - total_expense
```

`total_wallet_balance` là tổng `current_balance` của **tất cả ví**, không phụ
thuộc bộ lọc giao dịch. Đây là quy tắc đã chốt trong spec (FR-023 và Assumptions).

## Quy tắc validate

| Trường | Quy tắc | Nguồn |
|---|---|---|
| `wallet.name` | Bắt buộc, 1–100 ký tự, duy nhất không phân biệt hoa/thường | FR-001, FR-003 |
| `wallet.type` | Một trong `cash`, `bank`, `e_wallet`, `other` | FR-006 |
| `wallet.initial_balance` | Chuỗi thập phân, `>= 0`, tối đa 2 chữ số thập phân | FR-001, FR-004 |
| `category.name` | Bắt buộc, 1–100 ký tự, duy nhất trong cùng `type` | FR-007, FR-008 |
| `category.type` | `income` hoặc `expense` | FR-007 |
| `category.icon` | Bắt buộc, 1–50 ký tự | FR-007 |
| `category.color` | Mã HEX 7 ký tự, dạng `#RRGGBB` | FR-007 |
| `transaction.amount` | Chuỗi thập phân, `> 0`, tối đa 2 chữ số thập phân | FR-011, FR-012 |
| `transaction.type` | `income` hoặc `expense`, khớp `category.type` | FR-011, FR-013 |
| `transaction.wallet_id` | UUID của ví tồn tại | FR-014 |
| `transaction.category_id` | UUID của danh mục tồn tại | FR-014 |
| `transaction.transaction_date` | `YYYY-MM-DD`, không sau ngày hiện tại | FR-011, Edge Cases |
| `transaction.note` | Tùy chọn, tối đa 500 ký tự | FR-011 |
| Bộ lọc ngày | `from <= to`; cả hai đầu được tính | FR-021 |
| Phân trang | `page >= 1`, `pageSize` 1–100, mặc định 20 | Research |

## Vòng đời dữ liệu

### Ví

```text
Tạo (active) → Sửa thông tin → Xóa (chỉ khi không có giao dịch)
```

Không có trạng thái lưu trữ/archived trong v1.

### Danh mục

```text
Tạo (active) → Sửa tên/icon/màu → [Đổi loại nếu chưa dùng] → Xóa (chỉ khi chưa dùng)
```

Nếu danh mục đã được giao dịch sử dụng, `type` bị khóa và thao tác xóa bị chặn.

### Giao dịch

```text
Tạo → Sửa → Xóa cứng
```

Không có trạng thái nháp, duyệt hay khôi phục trong v1.

## Quy mô và đồng thời

- Một người dùng; khoảng 10 ví, 100 danh mục và 10.000 giao dịch.
- Danh sách giao dịch phân trang 20 dòng/lần, tối đa 100.
- Chỉnh sửa đồng thời theo last-write-wins; không dùng cột `version` trong v1.
- Không có nhu cầu lưu trữ lịch sử thay đổi (audit trail) trong phạm vi này.

## Bất biến dữ liệu

1. Mỗi giao dịch phải tham chiếu một ví và một danh mục đang tồn tại.
2. `transactions.type` phải bằng `categories.type` của danh mục được chọn.
3. Số dư hiện tại của ví luôn bằng `initial_balance` cộng tổng thu trừ tổng chi.
4. Không thể xóa ví/danh mục đang được giao dịch sử dụng.
5. Không thể đổi loại danh mục đang được giao dịch sử dụng.
6. Không có giao dịch mồ côi sau bất kỳ thao tác nào.
