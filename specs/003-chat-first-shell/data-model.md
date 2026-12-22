# Data Model: Giao diện Chat-First và vỏ khung trò chuyện

**Feature**: `003-chat-first-shell`

**Date**: 2026-12-22

**Spec**: [spec.md](./spec.md)

**Plan**: [plan.md](./plan.md)

Tài liệu này mô tả các khái niệm dữ liệu phía giao diện cho tính năng chat-first.
Không có thay đổi lược đồ PostgreSQL hay mô hình dữ liệu backend. Các thực thể
tài chính (Ví, Danh mục, Giao dịch, Tổng hợp tài chính) giữ nguyên theo
[001 data-model.md](../../001-core-finance-management/data-model.md).

## 1. Thực thể UI phía Frontend

### 1.1 Tin nhắn trò chuyện (Chat Message)

| Trường | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | string | Bắt buộc, duy nhất trong phiên hiện tại | Sinh cục bộ khi tạo tin nhắn; không gửi ra backend |
| `role` | `'user' \| 'assistant'` | Bắt buộc | Phân biệt tin nhắn người dùng và phản hồi cục bộ của trợ lý/hệ thống |
| `content` | string | Bắt buộc, đã cắt khoảng trắng đầu/cuối, không rỗng | Nội dung prompt hoặc thông báo AI chưa kết nối |
| `createdAt` | string (ISO) | Bắt buộc | Thời điểm hiển thị cục bộ; không dùng cho nghiệp vụ tài chính |

**Quy tắc**:
- Tin nhắn chỉ tồn tại trong bộ nhớ trình duyệt (React state/context), không lưu
  vào localStorage/sessionStorage và không gửi lên server.
- Prompt rỗng hoặc chỉ chứa khoảng trắng bị từ chối, không tạo tin nhắn.
- Phản hồi của trợ lý phải nêu rõ AI chưa được kết nối và không thực hiện thao
  tác tài chính nào; không được mô phỏng là đã tạo/sửa giao dịch.

### 1.2 Phiên trò chuyện (Chat Session State)

| Trường | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `messages` | `ChatMessage[]` | Mặc định rỗng; sắp xếp theo thứ tự thời gian | Chỉ có một phiên đang hoạt động trong bộ nhớ |
| `isActive` | boolean (suy ra) | `true` khi `messages.length > 0` | Dùng cho trạng thái trống và hành vi "+ Phiên mới" |

**Quy tắc & chuyển trạng thái**:
- **Trạng thái trống**: lúc mở ứng dụng, sau khi tải lại trang, hoặc sau khi nhấn
  "+ Phiên mới". Hiển thị lời chào/gợi ý ngắn.
- **Đang hoạt động**: sau khi gửi prompt hợp lệ; các tin nhắn được nối tiếp và
  vùng chat tự cuộn tới cuối.
- **"+ Phiên mới"** từ trạng thái trống hoặc đang hoạt động: xóa toàn bộ tin nhắn
  ngay lập tức, không hiển thị hộp thoại xác nhận, không thay đổi dữ liệu tài
  chính; nếu đang ở `/manage/*` thì điều hướng về `/`.
- **Điều hướng trong ứng dụng**: giữ tin nhắn khi chuyển giữa `/` và `/manage/*`
  trong cùng phiên làm việc; **tải lại trang**: mất tin nhắn cục bộ và quay về
  trạng thái trống.
- **Lịch sử phiên**: không có phiên thật nào được lưu trong giai đoạn này; khu
  vực danh sách phiên chỉ hiển thị trạng thái trống hoặc placeholder được chú
  thích rõ cho đợt sau.

### 1.3 Trạng thái giao diện Sidebar

| Trường | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `collapsed` | boolean | Mặc định `false` trên màn hình rộng; có thể mặc định `true`/lớp phủ trên màn hình hẹp | Quản lý trong shell layout; giữ nguyên khi điều hướng giữa các route |
| `historyPlaceholder` | UI tĩnh | Không tạo dữ liệu phiên thật | Empty state hoặc mục mẫu được chú thích rõ |

**Quy tắc**:
- Khi `collapsed = true`, nội dung chính mở rộng; vẫn còn điều khiển rõ ràng để
  mở rộng lại. Các nút chức năng còn lại (Phiên mới, menu quản lý, Nhập thủ công)
  vẫn truy cập được qua biểu tượng có nhãn truy cập (`aria-label`/`title`).
- Không bắt buộc lưu `collapsed` qua lần tải lại trang (nhưng phải nhất quán
  trong phiên làm việc khi điều hướng).

### 1.4 Trạng thái Modal nhập thủ công

| Trường | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `isOpen` | boolean | Mặc định `false` | Điều khiển bởi nút "+ Nhập thủ công" trong `AppSidebar` |
| `loading` | boolean | `true` khi đang tải ví/danh mục | Hiển thị trạng thái đang tải trong modal |
| `wallets` | `Wallet[]` | Từ `GET /api/wallets` | Nạp lại mỗi lần mở modal |
| `categories` | `Category[]` | Từ `GET /api/categories` | Nạp lại mỗi lần mở modal |
| `submitting` | boolean | `true` khi đang gọi `POST /api/transactions` | Vô hiệu hóa nút lưu để tránh gửi lặp |
| `error` | string \| null | Thông báo lỗi validate/API | Giữ modal mở khi có lỗi |
| `successMessage` | string \| null | Thông báo thành công sau khi lưu (role `status`) | Có thể hiển thị trong shell/sidebar sau khi modal đóng |

**Quy tắc & chuyển trạng thái**:
- `Closed → Open/Loading`: người dùng nhấn "+ Nhập thủ công"; tải ví và danh mục.
- `Loading → Ready`: tải xong; hiển thị `TransactionForm` (`initialValue = null`).
  Nếu tải thất bại, hiển thị lỗi trong modal và vẫn cho phép đóng/hủy.
- `Ready → Submitting`: người dùng gửi form; validate Zod của form hiện có trước.
- `Submitting → Closed`: API thành công; đóng modal, phát tín hiệu làm mới dữ liệu
  tài chính, hiển thị thông báo thành công.
- `Submitting → Error (modal vẫn mở)`: API trả lỗi validate/conflict/network; giữ
  nguyên dữ liệu form nếu có thể, hiển thị lỗi rõ ràng, không thay đổi dữ liệu.
- `Ready/Error → Closed`: người dùng hủy, nhấn X, Escape hoặc click backdrop
  (trừ khi đang submitting); không gọi API ghi, không reset hội thoại.

## 2. Bảng ánh xạ điều hướng (Navigation Map)

| Nhãn / mục | Đường dẫn | Thành phần trang | Ghi chú |
|---|---|---|---|
| Trang chủ chat | `/` | `ChatWorkspacePage` | Không hiển thị link "← Quay lại Chat" |
| Quản lý (mặc định) | `/manage` | Chuyển hướng → `/manage/dashboard` | Dùng `replace` |
| Tổng quan | `/manage/dashboard` | `StatisticsPage` | Nội dung thống kê/tổng quan đợt 001 |
| Giao dịch | `/manage/transactions` | `TransactionsPage` | CRUD + tìm kiếm/lọc + phân trang |
| Ví tiền | `/manage/accounts` | `WalletsPage` | CRUD ví + số dư |
| Danh mục | `/manage/categories` | `CategoriesPage` | CRUD danh mục |
| Không khớp | `*` | Chuyển hướng → `/` | Bao gồm đường dẫn cũ `/wallets`, `/categories`, `/transactions`, `/statistics` |

## 3. Dữ liệu/API hiện có được tái sử dụng (không đổi)

| Thực thể / API | Vai trò trong tính năng này |
|---|---|
| `Wallet` / `GET /api/wallets` | Nạp danh sách ví cho lựa chọn trong modal; hiển thị và CRUD ở `/manage/accounts`; làm mới số dư sau khi tạo giao dịch |
| `Category` / `GET /api/categories` | Nạp danh sách danh mục cho modal; CRUD ở `/manage/categories` |
| `Transaction`, `TransactionInput` / `POST /api/transactions` | Tạo giao dịch mới từ modal thông qua `TransactionForm`; CRUD/tìm kiếm/lọc ở `/manage/transactions` |
| `FinancialSummary` / `GET /api/statistics` | Hiển thị Tổng quan ở `/manage/dashboard`; tự làm mới khi dữ liệu giao dịch thay đổi |
| `Wallet`, `Category`, `Transaction`, `FinancialSummary` | Giữ nguyên định nghĩa, kiểu dữ liệu và quy tắc validation như đợt 001 |

**Không có thay đổi**: bảng, cột, quan hệ, migration, service, controller, route
hay payload API phía backend. Số dư ví vẫn là dữ liệu dẫn xuất từ backend như đợt
001; frontend chỉ hiển thị lại kết quả sau khi gọi API và làm mới dữ liệu.
