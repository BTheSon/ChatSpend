# Quickstart Validation: Quản lý tài chính cá nhân cốt lõi

**Feature**: `001-core-finance-management`

**Date**: 2026-12-22

**Spec**: [spec.md](./spec.md)

**Contract**: [contracts/openapi.yaml](./contracts/openapi.yaml)

**Data model**: [data-model.md](./data-model.md)

Tài liệu này mô tả cách chạy và kiểm chứng tính năng sau khi triển khai. Không
chứa mã nguồn cài đặt; các kịch bản dưới đây dùng REST API theo hợp đồng OpenAPI.

## 1. Điều kiện tiên quyết

- Node.js 20 LTS trở lên và npm 10 trở lên.
- PostgreSQL 16 trở lên đang chạy cục bộ.
- Có hai cơ sở dữ liệu: một database phát triển và một database kiểm thử riêng.
- Cổng mặc định: backend `3000`, frontend `5173`.

Tạo database (ví dụ với người dùng `postgres`):

```bash
psql -U postgres -c "CREATE DATABASE chatspend;"
psql -U postgres -c "CREATE DATABASE chatspend_test;"
```

## 2. Cấu hình và chạy backend

Tạo `backend/.env`:

```dotenv
PORT=3000
DATABASE_URL=postgres://postgres:postgres@localhost:5432/chatspend
CORS_ORIGIN=http://localhost:5173
```

Cài đặt, chạy migration và khởi động:

```bash
cd backend
npm install
npm run db:migrate
npm run dev
```

Backend chạy tại `http://localhost:3000`. Kiểm tra:

```bash
curl -i http://localhost:3000/api/health
```

Kỳ vọng: HTTP `200` và body:

```json
{ "data": { "status": "ok" } }
```

### Biến môi trường kiểm thử

Các test integration dùng database riêng, ví dụ:

```dotenv
TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/chatspend_test
```

Chạy toàn bộ test backend:

```bash
npm test
```

Chạy riêng test integration:

```bash
npm run test:integration
```

## 3. Cấu hình và chạy frontend

Tạo `frontend/.env`:

```dotenv
VITE_API_BASE_URL=http://localhost:3000/api
```

Cài đặt và chạy:

```bash
cd frontend
npm install
npm run dev
```

Mở `http://localhost:5173`. Chạy test frontend:

```bash
npm test
```

## 4. Kịch bản kiểm chứng API end-to-end

Các lệnh dưới đây dùng `curl` và giả định backend đang chạy tại
`http://localhost:3000`. Thay các giá trị UUID bằng ID thực tế nhận được từ
response trước đó. Số tiền là chuỗi thập phân theo hợp đồng.

### 4.1 Tạo ví và kiểm tra số dư ban đầu

```bash
curl -i -X POST http://localhost:3000/api/wallets \
  -H "Content-Type: application/json" \
  -d '{"name":"Tiền mặt","type":"cash","initialBalance":"1000000.00"}'
```

Kỳ vọng: HTTP `201`, `Location` trỏ tới ví mới, response có:

```json
{
  "data": {
    "id": "<WALLET_A_ID>",
    "name": "Tiền mặt",
    "type": "cash",
    "initialBalance": "1000000.00",
    "currentBalance": "1000000.00"
  }
}
```

Thử tạo ví trùng tên khác hoa/thường:

```bash
curl -i -X POST http://localhost:3000/api/wallets \
  -H "Content-Type: application/json" \
  -d '{"name":"TIỀN MẶT","type":"cash","initialBalance":"0.00"}'
```

Kỳ vọng: HTTP `409`, mã lỗi `CONFLICT`.

### 4.2 Tạo danh mục Chi

```bash
curl -i -X POST http://localhost:3000/api/categories \
  -H "Content-Type: application/json" \
  -d '{"name":"Ăn uống","type":"expense","icon":"utensils","color":"#F97316"}'
```

Kỳ vọng: HTTP `201`, response chứa `<CATEGORY_FOOD_ID>`.

### 4.3 Thêm giao dịch và kiểm tra số dư tự động

```bash
curl -i -X POST http://localhost:3000/api/transactions \
  -H "Content-Type: application/json" \
  -d '{
    "walletId":"<WALLET_A_ID>",
    "categoryId":"<CATEGORY_FOOD_ID>",
    "type":"expense",
    "amount":"100000.00",
    "transactionDate":"2026-12-22",
    "note":"Ăn trưa"
  }'
```

Kỳ vọng: HTTP `201`, response chứa `<TRANSACTION_ID>`. Kiểm tra ví:

```bash
curl -s http://localhost:3000/api/wallets/<WALLET_A_ID>
```

Kỳ vọng: `currentBalance` là `"900000.00"`.

### 4.4 Sửa giao dịch sang ví khác

Tạo thêm ví thứ hai:

```bash
curl -i -X POST http://localhost:3000/api/wallets \
  -H "Content-Type: application/json" \
  -d '{"name":"Ngân hàng","type":"bank","initialBalance":"500000.00"}'
```

Giả sử nhận được `<WALLET_B_ID>`. Sửa giao dịch vừa tạo sang ví B:

```bash
curl -i -X PATCH http://localhost:3000/api/transactions/<TRANSACTION_ID> \
  -H "Content-Type: application/json" \
  -d '{"walletId":"<WALLET_B_ID>"}'
```

Kỳ vọng:

- Ví A trở lại `"1000000.00"`.
- Ví B còn `"400000.00"`.

### 4.5 Xóa giao dịch

```bash
curl -i -X DELETE http://localhost:3000/api/transactions/<TRANSACTION_ID>
```

Kỳ vọng: HTTP `204`, không có body. Sau đó:

- Ví A vẫn `"1000000.00"`.
- Ví B trở lại `"500000.00"`.

### 4.6 Chặn xóa ví đang có giao dịch

Tạo lại một giao dịch Chi thuộc ví A, sau đó thử xóa ví A:

```bash
curl -i -X DELETE http://localhost:3000/api/wallets/<WALLET_A_ID>
```

Kỳ vọng: HTTP `409`, mã lỗi `CONFLICT`, thông báo ví đang có giao dịch. Dữ liệu
ví và giao dịch không đổi.

### 4.7 Tạo dữ liệu mẫu để kiểm tra tìm kiếm và thống kê

Tạo thêm vài giao dịch Thu/Chi với danh mục và ngày khác nhau. Ví dụ:

```bash
curl -i -X POST http://localhost:3000/api/categories \
  -H "Content-Type: application/json" \
  -d '{"name":"Lương","type":"income","icon":"wallet","color":"#22C55E"}'
```

Dùng `<CATEGORY_SALARY_ID>` để thêm giao dịch Thu `2000000.00` vào ví B ngày
`2026-12-20`:

```bash
curl -i -X POST http://localhost:3000/api/transactions \
  -H "Content-Type: application/json" \
  -d '{
    "walletId":"<WALLET_B_ID>",
    "categoryId":"<CATEGORY_SALARY_ID>",
    "type":"income",
    "amount":"2000000.00",
    "transactionDate":"2026-12-20",
    "note":"Lương tháng 12"
  }'
```

Sau đó tìm theo từ khóa (không phân biệt hoa/thường):

```bash
curl -s "http://localhost:3000/api/transactions?keyword=l%C6%B0%C6%A1ng&from=2026-12-01&to=2026-12-31&page=1&pageSize=20"
```

Kỳ vọng:

- `data` chỉ chứa giao dịch khớp từ khóa (không phân biệt hoa/thường) trên ghi
  chú, tên danh mục hoặc tên ví. Tìm kiếm có phân biệt dấu tiếng Việt theo spec
  hiện tại; vì vậy dùng từ khóa `lương` (URL-encode thành `l%C6%B0%C6%A1ng`)
  để khớp "Lương", còn `luong` không dấu sẽ không khớp.
- `meta` có `page`, `pageSize`, `total`.
- Giao dịch được sắp xếp theo `transactionDate` mới nhất trước, cùng ngày theo
  thứ tự ghi nhận gần nhất.

Lọc kết hợp:

```bash
curl -s "http://localhost:3000/api/transactions?from=2026-12-01&to=2026-12-31&categoryId=<CATEGORY_FOOD_ID>&walletId=<WALLET_A_ID>"
```

Kỳ vọng: chỉ gồm giao dịch thỏa **tất cả** điều kiện.

### 4.8 Kiểm tra thống kê

```bash
curl -s "http://localhost:3000/api/statistics?from=2026-12-01&to=2026-12-31"
```

Kỳ vọng:

- `totalIncome` bằng tổng các khoản Thu trong khoảng ngày.
- `totalExpense` bằng tổng các khoản Chi trong khoảng ngày.
- `net` bằng `totalIncome - totalExpense`.
- `totalWalletBalance` bằng tổng số dư hiện tại của **tất cả** ví, không phụ
  thuộc bộ lọc.
- `transactionCount` bằng số giao dịch khớp bộ lọc.

### 4.9 Kiểm tra các trường hợp lỗi

| Kịch bản | Yêu cầu | Kỳ vọng |
|---|---|---|
| Thêm giao dịch số tiền `0` hoặc `-1000` | POST `/api/transactions` | HTTP `400`, `VALIDATION_ERROR`, số dư không đổi |
| Danh mục Thu nhưng giao dịch loại Chi | POST `/api/transactions` | HTTP `400`, thông báo loại danh mục không khớp |
| Ngày giao dịch sau ngày hiện tại | POST `/api/transactions` | HTTP `400` |
| Lọc với `from` sau `to` | GET `/api/transactions` | HTTP `400` |
| Đổi loại danh mục đang được dùng | PATCH `/api/categories/{id}` | HTTP `409` |
| Xóa danh mục đang được dùng | DELETE `/api/categories/{id}` | HTTP `409` |
| Xóa ví/danh mục không tồn tại | DELETE | HTTP `404` |
| Tạo danh mục trùng tên cùng loại | POST `/api/categories` | HTTP `409` |

## 5. Kiểm chứng giao diện người dùng

Sau khi cả backend và frontend chạy:

1. Mở `http://localhost:5173`.
2. Tạo ví "Tiền mặt" với số dư ban đầu `1.000.000`; xác nhận danh sách hiển thị
   số dư hiện tại `1.000.000`.
3. Tạo danh mục Chi "Ăn uống" với biểu tượng và màu sắc; xác nhận danh mục xuất
   hiện trong danh sách danh mục Chi.
4. Thêm giao dịch Chi `100.000` từ ví "Tiền mặt"; xác nhận số dư ví còn
   `900.000` ngay khi lưu.
5. Sửa giao dịch sang ví khác; xác nhận cả hai ví cập nhật đúng.
6. Xóa giao dịch; xác nhận số dư được hoàn tác.
7. Tìm theo từ khóa, lọc theo khoảng ngày, danh mục và ví; xác nhận kết quả và
   các tổng thu/chi cập nhật đúng.
8. Thử xóa ví đang có giao dịch; xác nhận hệ thống chặn và hiển thị lý do.
9. Đóng và mở lại trình duyệt/backend; xác nhận dữ liệu vẫn còn nguyên.

## 6. Tiêu chí hoàn tất kiểm chứng

- Tất cả kịch bản từ 4.1 đến 4.9 trả đúng mã trạng thái và dữ liệu kỳ vọng.
- `npm test` ở backend và frontend đều pass.
- Không có giao dịch mồ côi, không có số dư lệch sau chuỗi thêm/sửa/xóa.
- Không có lỗi console nghiêm trọng ở frontend khi thực hiện luồng chính.
