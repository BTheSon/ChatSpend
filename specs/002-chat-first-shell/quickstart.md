# Quickstart Validation: Giao diện Chat-First và vỏ khung trò chuyện

**Feature**: `002-chat-first-shell`

**Date**: 2026-12-22

**Spec**: [spec.md](./spec.md)

**Plan**: [plan.md](./plan.md)

**UI Contract**: [contracts/ui-contract.md](./contracts/ui-contract.md)

**Data Model**: [data-model.md](./data-model.md)

Tài liệu này mô tả cách chạy và kiểm chứng tính năng sau khi triển khai. Không
chứa mã nguồn cài đặt; các kịch bản dùng thao tác trên trình duyệt và lệnh kiểm
thử frontend.

## 1. Điều kiện tiên quyết

- Node.js 20 LTS trở lên và npm 10 trở lên.
- Backend và PostgreSQL chạy theo hướng dẫn của đợt 001:
  [001 quickstart.md](../../001-core-finance-management/quickstart.md) mục 1–2.
- Chỉ thay đổi code trong `frontend/`; không sửa `backend/`, migration hay schema
  PostgreSQL.

## 2. Cài đặt và chạy kiểm thử frontend

```bash
cd frontend
npm install
npm test
npm run typecheck
npm run build
```

Kỳ vọng:
- Toàn bộ test hiện có của đợt 001 (ví, danh mục, giao dịch, thống kê) vẫn đạt.
- Các test mới cho routing, chat shell, sidebar và modal nhập thủ công đạt.
- Typecheck và build không lỗi; không cần thêm dependency mới.

Khởi động giao diện để kiểm chứng thủ công:

```bash
cd frontend
npm run dev
```

Mở `http://localhost:5173` (backend mặc định tại `http://localhost:3000`).

## 3. Kịch bản kiểm chứng: Trang chủ Chat (`/`)

1. Truy cập `http://localhost:5173/`.
   - Kỳ vọng: hiển thị giao diện chat toàn màn hình gồm sidebar trái và vùng chat
     chính; vùng tin nhắn ở giữa, thanh nhập prompt cố định ở dưới cùng; trạng
     thái trống có lời chào/gợi ý; **không** có nút tròn AI nổi ở bất kỳ góc nào.
2. Nhập `ăn trưa 50k` vào ô prompt và gửi (nút Gửi hoặc Enter).
   - Kỳ vọng: tin nhắn người dùng xuất hiện trong hội thoại; phản hồi cục bộ nêu
     rõ AI chưa được kết nối và không thực hiện thao tác tài chính nào; ô nhập
     được xóa; không có lời gọi mạng từ khung chat (kiểm tra tab Network).
3. Gửi thêm một prompt nhiều dòng (Shift+Enter để xuống dòng rồi gửi).
   - Kỳ vọng: tin nhắn mới nối tiếp theo thứ tự, hiển thị đúng nhiều dòng, không
     làm vỡ thanh nhập; danh sách tự cuộn tới tin nhắn mới nhất.
4. Thử gửi prompt rỗng hoặc chỉ có khoảng trắng.
   - Kỳ vọng: không có tin nhắn mới và không có phản hồi.
5. Tải lại trang.
   - Kỳ vọng: hội thoại cục bộ bị xóa, quay về trạng thái trống ban đầu.

## 4. Kịch bản kiểm chứng: Sidebar và "+ Phiên mới"

1. Trên `/`, nhấn điều khiển thu gọn sidebar.
   - Kỳ vọng: sidebar thu về rail hẹp, vùng chat mở rộng; vẫn có nút mở rộng rõ
     ràng; các chức năng chính vẫn truy cập được qua biểu tượng có nhãn.
2. Nhấn mở rộng sidebar.
   - Kỳ vọng: hiển thị đầy đủ nút "+ Phiên mới", khu vực lịch sử phiên,
     "Quản lý thủ công" và "+ Nhập thủ công".
3. Quan sát khu vực lịch sử phiên.
   - Kỳ vọng: hiển thị trạng thái trống/placeholder được chú thích cho đợt sau;
     không có phiên giả được lưu như phiên thật.
4. Gửi một prompt để có tin nhắn trong phiên, sau đó nhấn "+ Phiên mới".
   - Kỳ vọng: hội thoại được thay bằng trạng thái trống ngay lập tức, không hiện
     hộp thoại xác nhận; dữ liệu ví/danh mục/giao dịch không thay đổi.
5. Thu gọn sidebar, chuyển sang `/manage/transactions` rồi mở rộng lại.
   - Kỳ vọng: trang quản lý vẫn hiển thị và dùng được khi sidebar thu gọn; mở
     rộng lại hiển thị đúng bốn mục menu.

## 5. Kịch bản kiểm chứng: Routing `/manage/*` và quay lại Chat

1. Truy cập trực tiếp (hoặc tải lại) các đường dẫn:
   - `/manage` → tự chuyển tới `/manage/dashboard`.
   - `/manage/dashboard` → trang Tổng quan/Thống kê với tổng thu, tổng chi, chênh
     lệch, tổng số dư ví và bộ lọc.
   - `/manage/transactions` → trang Giao dịch.
   - `/manage/accounts` → trang Ví tiền.
   - `/manage/categories` → trang Danh mục.
   Kỳ vọng: cả bốn trang tải trực tiếp không lỗi, hiển thị trong shell có
   sidebar, mục tương ứng trong "Quản lý thủ công" được đánh dấu active, và có
   link **"← Quay lại Chat"** trên thanh điều hướng.
2. Nhấn "← Quay lại Chat" từ từng trang `/manage/*`.
   - Kỳ vọng: quay về `/` không tải lại toàn bộ ứng dụng; giao diện chat hiển thị.
3. Truy cập `/quan-ly-khong-ton-tai` hoặc đường dẫn cũ `/wallets`.
   - Kỳ vọng: tự chuyển về `/`.
4. Từ sidebar ở màn hình quản lý, nhấn "+ Phiên mới".
   - Kỳ vọng: hội thoại cục bộ được đặt lại và ứng dụng về `/` với trạng thái
     trống.

## 6. Kịch bản kiểm chứng: Modal "+ Nhập thủ công"

Chuẩn bị: có ít nhất một ví và một danh mục Thu/Chi (tạo ở `/manage/accounts`,
`/manage/categories` nếu chưa có).

1. Từ `/` nhấn "+ Nhập thủ công".
   - Kỳ vọng: modal mở trên nền chat, có tiêu đề và form giao dịch với đủ trường
     loại giao dịch, ví, danh mục, số tiền, ngày giao dịch, ghi chú; lựa chọn
     ví/danh mục được nạp từ backend.
2. Nhập dữ liệu hợp lệ (ví dụ Chi 50.000₫, ví hiện có, danh mục Chi) và lưu.
   - Kỳ vọng: giao dịch được tạo, modal đóng, có thông báo thành công; số dư ví
     liên quan giảm đúng 50.000₫.
3. Mở `/manage/transactions` hoặc `/manage/dashboard`.
   - Kỳ vọng: giao dịch mới xuất hiện trong danh sách và tổng chi/tổng số dư phản
     ánh đúng thay đổi.
4. Đang đứng ở `/manage/transactions`, mở "+ Nhập thủ công" từ sidebar và tạo
   thêm một giao dịch hợp lệ.
   - Kỳ vọng: sau khi modal đóng, danh sách giao dịch và số dư ví trên trang đang
     mở tự làm mới mà không cần tải lại trang.
5. Mở lại modal và gửi dữ liệu không hợp lệ (số tiền `0`, ngày tương lai, thiếu
   danh mục/ví).
   - Kỳ vọng: lỗi hiển thị rõ ràng trong modal; modal vẫn mở; không có giao dịch
     mới và số dư ví không đổi.
6. Mô phỏng lỗi API khi lưu (ví dụ backend tắt hoặc trả lỗi).
   - Kỳ vọng: modal vẫn mở, hiển thị thông báo lỗi, không mất dữ liệu đang nhập
     nếu có thể, không có thay đổi dữ liệu.
7. Nhấn Hủy/X, phím Escape hoặc click backdrop khi modal đang mở.
   - Kỳ vọng: modal đóng, không có giao dịch nào được tạo, hội thoại chat hiện tại
     vẫn còn nguyên.

## 7. Kịch bản hồi quy đợt 001 dưới `/manage/*`

Thực hiện lại các kịch bản chính của đợt 001 qua giao diện mới:

- **Ví tiền** (`/manage/accounts`): tạo ví, sửa tên/số dư ban đầu, xóa ví chưa có
  giao dịch, chặn xóa ví đang có giao dịch, hiển thị số dư âm đúng.
- **Danh mục** (`/manage/categories`): tạo Thu/Chi, lọc theo loại, sửa tên/biểu
  tượng/màu, chặn trùng tên trong cùng loại, chặn đổi loại/xóa khi đang được
  dùng.
- **Giao dịch** (`/manage/transactions`): thêm/sửa/xóa giao dịch, số dư ví cập
  nhật đúng, tìm kiếm theo từ khóa, lọc theo khoảng ngày/danh mục/ví, phân trang,
  trạng thái rỗng và thông báo lỗi.
- **Tổng quan** (`/manage/dashboard`): tổng thu, tổng chi, chênh lệch, tổng số dư
  ví, lọc kết hợp và trạng thái không có kết quả.
- Tải lại trang và mở lại ứng dụng: dữ liệu ví/danh mục/giao dịch vẫn còn nguyên.
