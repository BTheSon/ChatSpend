# UI Contract: Chat-First Shell và Quản lý thủ công

**Feature**: `003-chat-first-shell`

**Date**: 2026-12-22

**Spec**: [../spec.md](../spec.md)

**Plan**: [../plan.md](../plan.md)

Hợp đồng này mô tả giao diện và điều hướng phía frontend. Hợp đồng REST không
thay đổi; frontend tái sử dụng
[001 contracts/openapi.yaml](../../001-core-finance-management/contracts/openapi.yaml).

## 1. Route Contract

| Path | Element / Result | Ghi chú nghiệm thu |
|---|---|---|
| `/` | `ChatWorkspacePage` trong shell có `AppSidebar` + vùng chat chính | Layout full-height; thanh nhập prompt cố định dưới; không có nút AI nổi |
| `/manage` | Redirect (replace) tới `/manage/dashboard` | Trang Tổng quan là mặc định của nhóm quản lý |
| `/manage/dashboard` | `StatisticsPage` | Giữ nguyên nội dung thống kê của đợt 001; có topbar với "← Quay lại Chat" |
| `/manage/transactions` | `TransactionsPage` | Giữ nguyên CRUD/tìm kiếm/lọc/phân trang; có topbar với "← Quay lại Chat" |
| `/manage/accounts` | `WalletsPage` | Giữ nguyên CRUD ví và số dư; có topbar với "← Quay lại Chat" |
| `/manage/categories` | `CategoriesPage` | Giữ nguyên CRUD danh mục; có topbar với "← Quay lại Chat" |
| `*` (không khớp) | Redirect (replace) tới `/` | Áp dụng cả đường dẫn cũ `/wallets`, `/categories`, `/transactions`, `/statistics` |

**Điều kiện chung**:
- Tất cả route hợp lệ tải trực tiếp/tải lại được (dùng `BrowserRouter` hiện có).
- `AppSidebar` hiển thị trên toàn bộ route.
- Link `← Quay lại Chat` là `<Link to="/">` nằm trong thanh điều hướng của vùng
  `/manage/*`; không xuất hiện ở `/`.

## 2. Sidebar Contract (`AppSidebar`)

| Thành phần | Hành vi bắt buộc |
|---|---|
| Điều khiển thu gọn/mở rộng | Có nút với nhãn truy cập rõ ràng; đổi bề rộng sidebar và vùng nội dung; khi thu gọn vẫn luôn còn nút mở rộng; trạng thái giữ nguyên khi điều hướng giữa các route |
| Nút "+ Phiên mới" | Có nhãn chứa `Phiên mới`; nhấn vào thì tạo phiên trống mới ngay lập tức, không hỏi xác nhận, xóa hội thoại hiện tại khỏi màn hình, không đổi dữ liệu tài chính; nếu đang ở `/manage/*` thì điều hướng về `/` |
| Khu vực danh sách phiên | Placeholder/empty state cho đợt sau; ghi rõ chưa có phiên hoặc dữ liệu mẫu nếu dùng mẫu; không tạo phiên thật, không lưu trữ |
| Menu "Quản lý thủ công" | Có nhãn `Quản lý thủ công`; gồm bốn mục: `Tổng quan` → `/manage/dashboard`, `Giao dịch` → `/manage/transactions`, `Ví tiền` → `/manage/accounts`, `Danh mục` → `/manage/categories`; mục active được đánh dấu khi đúng route |
| Nút "+ Nhập thủ công" | Hiển thị trên mọi màn hình có sidebar; nhấn vào mở `ManualTransactionModal` |
| Trạng thái thu gọn | Các nút/nav vẫn truy cập được qua biểu tượng với `aria-label`/`title`; không làm mất chức năng nào |

## 3. Chat Workspace Contract (`ChatWorkspacePage`)

| Khía cạnh | Hành vi bắt buộc |
|---|---|
| Bố cục | Header tối giản + vùng tin nhắn (giữa, cuộn được) + thanh nhập prompt cố định ở dưới cùng; nằm trong shell full-height bên cạnh `AppSidebar` |
| Trạng thái trống | Khi chưa có tin nhắn, hiển thị lời chào/gợi ý ngắn |
| Gửi prompt | Nhấn nút gửi hoặc phím Enter; Shift+Enter xuống dòng; không gửi khi đang composition IME; nội dung được cắt khoảng trắng trước khi xử lý |
| Prompt rỗng | Prompt rỗng hoặc chỉ khoảng trắng không tạo tin nhắn, không hiển thị phản hồi, không thay đổi hội thoại |
| Khi gửi hợp lệ | Thêm tin nhắn người dùng vào hội thoại, sau đó thêm phản hồi cục bộ của trợ lý nêu rõ AI chưa được kết nối và không có thao tác tài chính nào được thực hiện; xóa nội dung ô nhập; tự cuộn tới tin nhắn mới nhất |
| Không gọi mạng | Không gọi bất kỳ API nào và không thay đổi dữ liệu tài chính từ mọi thao tác chat |
| Lưu trữ | Tin nhắn nằm trong bộ nhớ ứng dụng; giữ khi điều hướng trong ứng dụng; mất khi tải lại trang; "+ Phiên mới" đặt lại về trạng thái trống |
| Tin nhắn dài/nhiều dòng | Hiển thị bẻ dòng hợp lý, không làm vỡ bố cục thanh nhập cố định |

## 4. Manual Entry Modal Contract

**Thành phần**: `Modal` (dùng chung) + `ManualTransactionModal` bọc
`TransactionForm` hiện có.

| Khía cạnh | Hành vi bắt buộc |
|---|---|
| Mở | Nhấn "+ Nhập thủ công" mở hộp thoại (`role="dialog"`, `aria-modal="true"`, có tiêu đề); trên nền giao diện hiện tại (chat hoặc trang quản lý) |
| Tải dữ liệu | Khi mở, gọi `GET /api/wallets` và `GET /api/categories` qua API client hiện có; hiển thị trạng thái đang tải/lỗi nếu cần |
| Form | Tái sử dụng đúng các trường của `TransactionForm`: loại Thu/Chi, ví, danh mục, số tiền, ngày giao dịch, ghi chú; chỉ tạo mới (`initialValue = null`) |
| Validate | Dùng nguyên quy tắc Zod của form hiện có và thông báo lỗi từ backend; lỗi hiển thị rõ ràng trong modal |
| Submit hợp lệ | Gọi `POST /api/transactions` với payload hiện có; khi thành công: đóng modal, phát tín hiệu làm mới dữ liệu cho các trang quản lý, hiển thị thông báo thành công |
| Submit lỗi | Giữ modal mở, hiển thị lỗi rõ ràng, không tạo giao dịch, không thay đổi số dư ví |
| Đóng/Hủy | Nút X, nút Hủy, phím Escape hoặc click backdrop (trừ khi đang gửi) đóng modal; không gọi API ghi; không thay đổi dữ liệu; không đặt lại phiên chat hiện tại |

## 5. API Reuse Contract (Không thay đổi Backend)

Modal nhập thủ công chỉ tái sử dụng các endpoint đã có trong đợt 001:

| Method | Endpoint | Dùng khi |
|---|---|---|
| `GET` | `/api/wallets` | Mở modal để nạp lựa chọn ví và số dư hiện tại |
| `GET` | `/api/categories` | Mở modal để nạp lựa chọn danh mục |
| `POST` | `/api/transactions` | Gửi giao dịch hợp lệ từ form trong modal |

- Các trang quản lý tiếp tục dùng đúng các endpoint hiện có (`/api/wallets`,
  `/api/categories`, `/api/transactions`, `/api/statistics`).
- Envelope thành công `{ "data": ... }`, lỗi `{ "error": { "code", "message", "details?" } }`
  giữ nguyên; không thêm mã lỗi, không đổi schema.
- Không có lời gọi AI thực tế; không có endpoint mới cho chat.

## 6. Accessibility & UX Contract

- Các nút chính có tên truy cập rõ ràng bằng tiếng Việt (`+ Phiên mới`,
  `+ Nhập thủ công`, `Thu gọn sidebar`/`Mở rộng sidebar`, `Gửi`, `Quay lại Chat`).
- Modal là hộp thoại truy cập được bằng bàn phím, có `aria-labelledby`, đóng được
  bằng Escape, trả focus về phần tử mở modal sau khi đóng.
- Vùng thông báo lỗi dùng `role="alert"`; thông báo thành công dùng `role="status"`.
- Menu quản lý dùng `NavLink` để có trạng thái active và hỗ trợ điều hướng bàn
  phím; bố cục responsive cơ bản trên màn hình hẹp.
