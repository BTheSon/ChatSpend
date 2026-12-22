# Research: Giao diện Chat-First và vỏ khung trò chuyện

**Feature**: `002-chat-first-shell`

**Date**: 2026-12-22

**Spec**: [spec.md](./spec.md)

## 1. Cấu trúc routing và chuyển hướng

- **Decision**: Dùng một bảng route duy nhất trong `frontend/src/App.tsx` với
  layout shell dùng chung:
  - `/` → `ChatWorkspacePage`
  - `/manage` → `<Navigate to="/manage/dashboard" replace />`
  - `/manage/dashboard` → `StatisticsPage` (Tổng quan)
  - `/manage/transactions` → `TransactionsPage`
  - `/manage/accounts` → `WalletsPage` (Ví tiền)
  - `/manage/categories` → `CategoriesPage`
  - `*` → `<Navigate to="/" replace />`
- **Rationale**: Giữ nguyên tên và logic các trang đợt 001, chỉ thay đổi đường
  dẫn. `/manage` mặc định mở Tổng quan đúng FR-013. Fallback `*` về `/` đúng
  FR-020 và tự động xử lý các đường dẫn cũ `/wallets`, `/categories`,
  `/transactions`, `/statistics`. Dùng `replace` để nút Back của trình duyệt
  không bị kẹt trong vòng chuyển hướng.
- **Alternatives considered**:
  - Giữ route cũ song song với route mới: không cần thiết, dễ gây hai nguồn sự
    thật về đường dẫn; spec cho phép đường dẫn cũ không còn bắt buộc.
  - Đặt trang Tổng quan tại chính `/manage`: làm khó phân biệt route nhóm và
    route trang; `/manage` chuyển hướng tới `/manage/dashboard` rõ ràng hơn.
  - Dùng `HashRouter`: không cần, ứng dụng đang dùng `BrowserRouter` và dev server
    hỗ trợ fallback.

## 2. Shell dùng chung và vị trí sidebar

- **Decision**: Refactor `AppLayout` thành shell dùng chung cho cả `/` và
  `/manage/*`: render `AppSidebar` bên trái, vùng nội dung bên phải chứa thanh
  điều hướng quản lý (khi ở `/manage/*`) và `<Outlet />`.
- **Rationale**: Sidebar phải xuất hiện trên mọi màn hình (FR-010, FR-014), trạng
  thái thu gọn cần nhất quán khi điều hướng giữa chat và quản lý, và nút
  "+ Nhập thủ công" cần hoạt động ở mọi màn hình. Một layout cha giữ state
  sidebar/modal ổn định khi đổi route con, tránh render lại/lệch trạng thái.
- **Alternatives considered**:
  - Đặt `AppSidebar` riêng trong `ChatWorkspacePage` và lặp lại ở từng trang quản
    lý: lặp code, mỗi trang tự quản lý collapse/modal, dễ lệch hành vi.
  - Chỉ đặt sidebar ở trang chat: vi phạm yêu cầu điều hướng quản lý thủ công và
    nút nhập thủ công trên mọi màn hình.

## 3. Trạng thái thu gọn sidebar và responsive

- **Decision**: Quản lý `collapsed` bằng state trong `AppLayout` (giữ nguyên khi
  điều hướng giữa các route con), không bắt buộc lưu qua lần tải lại trang. Khi
  thu gọn, sidebar thu về rail hẹp với biểu tượng và `aria-label`/`title`; nút
  mở rộng luôn hiển thị. Ở màn hình nhỏ, sidebar thu gọn mặc định hoặc hoạt động
  như lớp phủ nhưng vẫn mở rộng được.
- **Rationale**: Đáp ứng FR-010, SC-006 và giả định trong spec; không thêm cơ chế
  lưu trữ ngoài phạm vi. Giữ state ở layout cha đủ để không "nhảy" trạng thái khi
  đổi trang.
- **Alternatives considered**:
  - Lưu vào `localStorage`: không cần cho phạm vi này; có thể thêm sau nếu người
    dùng yêu cầu ghi nhớ qua reload.
  - Sidebar cố định không thu gọn: vi phạm yêu cầu.

## 4. Mô hình và hành vi khung chat (UI shell)

- **Decision**: Tạo `ChatSessionContext` nằm trong `App` (dưới `BrowserRouter`)
  giữ `messages` và cung cấp `sendPrompt`, `startNewSession`. `ChatWorkspacePage`
  chỉ render giao diện chat (header tối giản, danh sách tin nhắn, thanh nhập dưới)
  và đọc/ghi qua context. Phản hồi sau prompt là một tin nhắn cục bộ của trợ lý
  nêu rõ AI chưa được kết nối và không thực hiện thao tác tài chính. Không gọi
  `fetch`. "+ Phiên mới" gọi `startNewSession()` ngay lập tức (không xác nhận),
  rồi điều hướng về `/` nếu đang ở trang quản lý.
- **Rationale**: Context giữ hội thoại cục bộ khi người dùng đi vào `/manage/*`
  rồi quay lại, đồng thời nút "+ Phiên mới" trong sidebar có thể reset hội thoại
  từ bất kỳ màn hình nào. Đây là mô hình đơn giản, không lưu bền vững, đúng phạm
  vi UI shell. Xử lý Enter/Shift+Enter và IME giúp nhập tiếng Việt tự nhiên.
- **Alternatives considered**:
  - State cục bộ trong `ChatWorkspacePage`: khi điều hướng sang `/manage/*`,
    component unmount làm mất hội thoại; nút "+ Phiên mới" ở layout cha khó reset.
  - Lưu `localStorage`/`sessionStorage`: vượt quá yêu cầu UI shell và trái giả
    định "không lưu bền vững".
  - Tự tạo phản hồi giả lập như thể đã thực hiện thao tác tài chính: vi phạm
    FR-006 và gây hiểu nhầm.
- **Chi tiết giao diện**: Trạng thái trống hiển thị lời chào và gợi ý ngắn; ô nhập
  tự xóa sau khi gửi; prompt chỉ khoảng trắng bị bỏ qua; vùng tin nhắn tự cuộn
  tới tin nhắn mới nhất; lịch sử phiên là placeholder/empty state cho đợt 003,
  không sinh phiên mẫu gây hiểu nhầm là đã lưu.

## 5. Modal nhập thủ công và tái sử dụng form đợt 001

- **Decision**: Tạo `Modal` dùng chung và `ManualTransactionModal` bọc
  `TransactionForm` hiện có với `initialValue={null}`. Khi mở, modal gọi
  `listWallets()` và `listCategories()` qua API client hiện có; khi submit gọi
  `createTransaction(values)`. Thành công: đóng modal, phát tín hiệu làm mới dữ
  liệu, hiển thị thông báo thành công. Lỗi: giữ modal mở và hiển thị lỗi. Hủy/
  đóng/Escape: đóng modal, không đổi dữ liệu, không reset chat.
- **Rationale**: Tái sử dụng trọn vẹn logic trường nhập, validate Zod và quy tắc
  nghiệp vụ đợt 001, tránh nhân đôi form. Không cần thêm endpoint hay sửa
  backend. Tải ví/danh mục ngay khi mở modal đảm bảo lựa chọn mới nhất mà không
  phụ thuộc trang hiện tại.
- **Alternatives considered**:
  - Tạo form giao dịch riêng cho modal: nhân đôi validate/UI, rủi ro lệch quy tắc.
  - Đặt modal chỉ ở trang Giao dịch rồi điều hướng từ sidebar: không đáp ứng yêu
    cầu mở modal ngay trên màn hình hiện tại.
  - Gọi API tạo giao dịch mới riêng cho modal: trái ràng buộc không đổi backend và
    Hiến pháp về tái sử dụng Service/REST hiện có.

## 6. Làm mới dữ liệu giữa modal và các trang quản lý

- **Decision**: Tạo `FinanceRefreshContext` với `revision` và
  `notifyFinanceChanged()`. `ManualTransactionModal` gọi `notifyFinanceChanged()`
  sau khi tạo giao dịch thành công; bốn trang quản lý đưa `revision` vào
  dependency của effect tải dữ liệu. Context có giá trị mặc định an toàn để test
  render trang độc lập không cần provider.
- **Rationale**: Khi người dùng đang ở `/manage/transactions` hoặc
  `/manage/dashboard` rồi nhập nhanh qua modal, số dư và danh sách phải cập nhật
  ngay (US3, SC-004). Context là cơ chế React gọn, không cần thêm thư viện state
  management, và không ảnh hưởng test hiện có.
- **Alternatives considered**:
  - Bắt người dùng tải lại trang hoặc điều hướng đi rồi quay lại: không đạt trải
    nghiệm "cập nhật ngay".
  - Phát custom DOM event toàn cục: hoạt động nhưng khó theo dõi kiểu và dễ rò rỉ
    listener; context rõ ràng hơn.
  - Nâng toàn bộ dữ liệu tài chính lên context toàn cục: thay đổi lớn, không cần
    thiết và dễ làm hỏng logic hiện có.

## 7. Phong cách và bố cục full-height

- **Decision**: Mở rộng `global.css` hiện có với các nhóm class mới cho shell
  full-height (`100dvh`), chat column (header + message scroll + composer dưới),
  sidebar collapsed, modal overlay/dialog và topbar manage. Giữ bảng màu, font,
  bo góc và nút hiện có để đồng bộ với giao diện đợt 001.
- **Rationale**: Không thêm thư viện UI/CSS; giữ nhất quán thị giác; dễ kiểm soát
  bố cục cố định thanh nhập và danh sách tin nhắn cuộn độc lập. Các trang quản lý
  vẫn cuộn bình thường.
- **Alternatives considered**:
  - CSS-in-JS hoặc Tailwind: thêm dependency/cấu hình ngoài phạm vi.
  - Dùng layout `position: fixed` cho toàn bộ chat: dễ che nội dung trên màn hình
    nhỏ; dùng flex column với chiều cao viewport an toàn hơn.

## 8. Kiểm thử và bảo đảm chỉ sửa frontend

- **Decision**: Bổ sung test Vitest/RTL cho routing, `ChatWorkspacePage`,
  `AppSidebar`, `ManualTransactionModal`; giữ nguyên bộ test hiện có cho bốn
  trang quản lý và chạy lại `npm test`, `npm run typecheck`, `npm run build`.
  Không chỉnh sửa bất kỳ file nào trong `backend/` hay migration.
- **Rationale**: Bộ test hiện có đã bao phủ nghiệp vụ CRUD/thống kê; test mới tập
  trung vào phần giao diện mới và hồi quy routing. Mock `fetch` hiện có trong
  `tests/test-utils.tsx` đủ để kiểm tra modal gọi đúng API mà không cần backend.
- **Alternatives considered**:
  - Test E2E bằng trình duyệt thật: chưa có hạ tầng trong repo; kiểm chứng thủ
    công được mô tả trong quickstart.
  - Chỉ kiểm tra thủ công: rủi ro hồi quy cao cho yêu cầu bảo toàn đợt 001; cần
    test tự động tối thiểu cho route/sidebar/modal/chat.
