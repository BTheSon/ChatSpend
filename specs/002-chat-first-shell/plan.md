# Implementation Plan: Giao diện Chat-First và vỏ khung trò chuyện

**Branch**: `002-chat-first-ai-finance` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

**Note**: Plan này được tạo bởi `/speckit.plan`; các quyết định kỹ thuật chi tiết
nằm trong [research.md](./research.md).

## Summary

Tái cấu trúc hoàn toàn phía Frontend sang định hướng Chat-First, không thay đổi
`backend/`, lược đồ PostgreSQL hay tích hợp AI:

- Route `/` hiển thị `ChatWorkspacePage` trong layout full-height gồm `AppSidebar`
  bên trái (thu gọn/mở rộng được) và vùng chat chính ở giữa; thanh nhập prompt cố
  định ở dưới cùng.
- Toàn bộ trang quản lý của đợt 001 chuyển dưới nhóm `/manage/*`:
  `/manage/dashboard` (Tổng quan/Thống kê), `/manage/transactions` (Giao dịch),
  `/manage/accounts` (Ví tiền), `/manage/categories` (Danh mục). `/manage` chuyển
  về `/manage/dashboard`; đường dẫn không khớp về `/`.
- `AppSidebar` chứa nút "+ Phiên mới", khu vực danh sách phiên (placeholder cho
  đợt sau), menu gọn "Quản lý thủ công" và nút "+ Nhập thủ công".
- Nút "+ Nhập thủ công" mở modal bọc lại `TransactionForm` hiện có của đợt 001,
  dùng lại API tạo giao dịch và tự làm mới dữ liệu các trang quản lý.
- Các trang `/manage/*` có thanh điều hướng với link "← Quay lại Chat".
- Khung chat chỉ là vỏ giao diện cục bộ: trạng thái trống, gửi prompt tạo tin
  nhắn người dùng và phản hồi/thông báo AI chưa kết nối; không gọi AI, không đọc
  ghi dữ liệu tài chính và không lưu bền vững phiên chat.

Cách tiếp cận kỹ thuật:

- Giữ nguyên toàn bộ API client, form hiện có, schema validate và backend.
- Tách các component giao diện nhỏ: `ChatWorkspacePage`, `AppSidebar`, `Modal`,
  `ManualTransactionModal`; refactor `AppLayout` thành shell dùng chung cho cả
  chat và các trang `/manage/*`.
- Dùng hai context nhẹ trong phạm vi frontend: `ChatSessionContext` (giữ tin nhắn
  cục bộ trong bộ nhớ để "+ Phiên mới" hoạt động từ mọi màn hình và giữ hội thoại
  khi điều hướng) và `FinanceRefreshContext` (phát tín hiệu làm mới khi tạo giao
  dịch qua modal).
- Chỉ sửa các file trong `frontend/`; không thêm dependency mới.

## Technical Context

**Language/Version**: TypeScript 5.x; React 19; Vite 6.x; react-router-dom 7.x

**Primary Dependencies** (đã có trong `frontend/package.json`, không thêm mới):
`react`, `react-dom`, `react-router-dom`, `lucide-react`, `zod`.

**Storage**: Không có lưu trữ mới. Tin nhắn chat và trạng thái phiên chỉ nằm
trong bộ nhớ trình duyệt. Dữ liệu tài chính tiếp tục đọc/ghi qua REST API hiện có
của backend (`/api/wallets`, `/api/categories`, `/api/transactions`,
`/api/statistics`) với hợp đồng [001 openapi](../../001-core-finance-management/contracts/openapi.yaml)
không đổi.

**Testing**: Vitest + React Testing Library + `@testing-library/user-event`;
mock `fetch` theo `frontend/tests/test-utils.tsx`. Bổ sung test cho routing, chat,
sidebar và modal; giữ nguyên các test CRUD hiện có.

**Target Platform**: Ứng dụng web chạy trên trình duyệt (desktop-first, responsive
cơ bản); toàn bộ thay đổi phía client.

**Project Type**: Monorepo web application (`frontend/` + `backend/`); phạm vi
thay đổi chỉ là `frontend/`.

**Performance Goals**:
- Phản hồi cục bộ trong khung chat xuất hiện ngay sau khi gửi (dưới 1 giây).
- Điều hướng giữa `/` và `/manage/*` mượt, không tải lại toàn bộ ứng dụng.
- Modal mở trong vòng 1 lần nhấp; sau khi tạo giao dịch thành công, các trang quản
  lý đang mở tự làm mới dữ liệu mà không cần tải lại trang.

**Constraints**:
- Chỉ thay đổi trong `frontend/`; giữ nguyên 100% `backend/` và schema PostgreSQL.
- Không thêm/đổi endpoint, payload hay mã lỗi API; mọi thao tác dữ liệu tài chính
  đi qua API client hiện có.
- Không có tích hợp AI thực tế; khung chat không gọi mạng và không thay đổi dữ
  liệu tài chính.
- Không thêm dependency mới; dùng lại React Router, `lucide-react`, Zod, CSS hiện có.
- Không có đăng nhập/phân quyền; một người dùng cá nhân.

**Scale/Scope**: Một người dùng; 5 màn hình chính (`/`, 4 trang `/manage/*`),
1 redirect `/manage`, 1 fallback; khoảng 3 component mới chính + 1 modal dùng
chung + 2 context nhẹ; mở rộng `global.css` và bổ sung test frontend.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Pre-Phase 0 Gate

| Nguyên tắc / ràng buộc | Đánh giá | Cách đáp ứng trong plan |
|---|---|---|
| I. RESTful API & validate đầu vào | PASS | Không tạo đường truy cập dữ liệu mới. Modal nhập thủ công gọi lại `GET /api/wallets`, `GET /api/categories`, `POST /api/transactions` qua `apiRequest` hiện có; form tái sử dụng `TransactionForm` với Zod và backend vẫn validate lần cuối. |
| II. Backend ba lớp rõ ràng | PASS | Không sửa bất kỳ file nào trong `backend/`; Routes/Controllers/Services giữ nguyên. |
| III. Thao tác dữ liệu bằng AI qua Service nghiệp vụ | PASS | Khung chat không thao tác dữ liệu và không gọi AI. Thao tác tạo giao dịch thủ công đi qua REST API hiện có vào Service nghiệp vụ, không có SQL trực tiếp từ frontend. |
| IV. Code rõ ràng, dễ đọc và giải trình | PASS | Component nhỏ, tách theo trách nhiệm; context chỉ phục vụ hai luồng rõ ràng (phiên chat, làm mới dữ liệu); comment giải thích luồng trạng thái và lý do quyết định ở các phần quan trọng. |
| Ràng buộc công nghệ | PASS | Giữ React + TypeScript + Vite; không thêm framework/thư viện mới; không đổi backend/PostgreSQL. |
| Phạm vi yêu cầu | PASS | Chỉ sửa `frontend/`; route `/`, `/manage/*`, `AppSidebar`, `ChatWorkspacePage`, modal nhập thủ công và link "← Quay lại Chat" đúng yêu cầu. |

**Gate result**: PASS. Không có vi phạm cần biện luận; Complexity Tracking không
cần điền.

### Post-Phase 1 Design Re-check

- **Data model**: Chỉ thêm khái niệm UI cục bộ (tin nhắn chat, trạng thái
  sidebar/modal, bảng route); không đổi thực thể tài chính hay lược đồ DB. **PASS**
- **Contracts**: Hợp đồng UI (route, hành vi sidebar/chat/modal) được mô tả trong
  [contracts/ui-contract.md](./contracts/ui-contract.md); hợp đồng REST của đợt
  001 được tái sử dụng nguyên vẹn, không thêm endpoint. **PASS**
- **Layering**: Không có truy cập DB từ frontend; mọi thao tác ghi giao dịch đi
  qua Service backend hiện có. **PASS**
- **Kết luận**: Thiết kế sau Phase 1 tiếp tục tuân thủ Hiến pháp. **PASS**

## Project Structure

### Documentation (this feature)

```text
specs/002-chat-first-shell/
├── plan.md                    # File này (/speckit.plan)
├── research.md                # Phase 0: quyết định kỹ thuật
├── data-model.md              # Phase 1: mô hình dữ liệu UI + thực thể hiện có
├── contracts/
│   └── ui-contract.md         # Phase 1: hợp đồng route, component, modal
├── quickstart.md              # Phase 1: hướng dẫn kiểm chứng
├── checklists/
│   └── requirements.md        # Checklist chất lượng spec
└── tasks.md                   # Phase 2 (/speckit.tasks - chưa tạo)
```

### Source Code (repository root)

```text
backend/                       # KHÔNG CHỈNH SỬA
└── ...                        # Giữ nguyên 100% routes/controllers/services/migrations

frontend/
├── package.json               # Giữ nguyên dependency
├── src/
│   ├── App.tsx                # Cập nhật bảng route + bọc provider
│   ├── main.tsx               # Giữ nguyên BrowserRouter
│   ├── api/                   # Giữ nguyên toàn bộ API client
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppLayout.tsx          # Refactor thành shell: AppSidebar + topbar manage + Outlet
│   │   │   └── AppSidebar.tsx         # MỚI: thu gọn, phiên mới, lịch sử placeholder, menu quản lý, nút nhập thủ công
│   │   └── ui/
│   │       └── Modal.tsx              # MỚI: modal dùng chung (dialog, backdrop, Escape, đóng)
│   ├── context/
│   │   ├── ChatSessionContext.tsx     # MỚI: tin nhắn cục bộ + phiên mới
│   │   └── FinanceRefreshContext.tsx  # MỚI: tín hiệu làm mới dữ liệu sau khi tạo giao dịch
│   ├── features/
│   │   ├── transactions/
│   │   │   ├── TransactionForm.tsx    # Tái sử dụng nguyên trạng trong modal
│   │   │   └── ManualTransactionModal.tsx  # MỚI: bọc TransactionForm + nạp ví/danh mục + gọi createTransaction
│   │   ├── wallets/ ...               # Giữ nguyên
│   │   └── categories/ ...            # Giữ nguyên
│   ├── pages/
│   │   ├── ChatWorkspacePage.tsx      # MỚI: header tối giản + danh sách tin nhắn + input dưới
│   │   ├── TransactionsPage.tsx       # Thêm lắng nghe tín hiệu làm mới
│   │   ├── WalletsPage.tsx            # Thêm lắng nghe tín hiệu làm mới
│   │   ├── CategoriesPage.tsx         # Thêm lắng nghe tín hiệu làm mới
│   │   └── StatisticsPage.tsx         # Thêm lắng nghe tín hiệu làm mới
│   ├── styles/
│   │   └── global.css                 # Bổ sung style sidebar thu gọn, chat full-height, modal, topbar manage
│   ├── types/api.ts                   # Giữ nguyên
│   ├── utils/format.ts                # Giữ nguyên
│   └── validation/schemas.ts          # Giữ nguyên
└── tests/
    ├── test-utils.tsx                 # Có thể bổ sung helper render route nếu cần
    ├── routing.test.tsx               # MỚI: route /, /manage/*, redirect, back link
    ├── chat-workspace.test.tsx        # MỚI: trạng thái trống, gửi prompt, thông báo AI chưa kết nối
    ├── app-sidebar.test.tsx           # MỚI: thu gọn/mở rộng, phiên mới, menu, nút nhập thủ công
    ├── manual-transaction-modal.test.tsx  # MỚI: mở modal, tạo giao dịch, lỗi validate/API, hủy/Escape
    ├── wallets.test.tsx               # Giữ nguyên/điều chỉnh tối thiểu nếu cần
    ├── categories.test.tsx            # Giữ nguyên/điều chỉnh tối thiểu nếu cần
    ├── transactions.test.tsx          # Giữ nguyên/điều chỉnh tối thiểu nếu cần
    └── statistics.test.tsx            # Giữ nguyên/điều chỉnh tối thiểu nếu cần
```

**Structure Decision**: Giữ nguyên cấu trúc monorepo và chỉ can thiệp `frontend/`.
`AppLayout` trở thành shell dùng chung cho toàn bộ route: render `AppSidebar` và
`Outlet`, đồng thời hiển thị thanh điều hướng có link "← Quay lại Chat" khi
đường dẫn bắt đầu bằng `/manage`. `App.tsx` khai báo route `/` trỏ tới
`ChatWorkspacePage`, nhóm route `/manage/*` trỏ tới bốn trang hiện có (giữ nguyên
tên component trang để bảo toàn logic), `/manage` chuyển hướng tới
`/manage/dashboard`, và fallback `*` chuyển hướng về `/`. Các API client, form
CRUD hiện có, schema validate và backend không bị thay đổi hành vi.

## Routing & Navigation Architecture

Hợp đồng chi tiết: [contracts/ui-contract.md](./contracts/ui-contract.md).

| Route | Nội dung | Ghi chú |
|---|---|---|
| `/` | `ChatWorkspacePage` trong shell full-height có `AppSidebar` | Mặc định của ứng dụng |
| `/manage` | Chuyển hướng tới `/manage/dashboard` | FR-013 |
| `/manage/dashboard` | `StatisticsPage` (Tổng quan) | Giữ nguyên logic thống kê |
| `/manage/transactions` | `TransactionsPage` (Giao dịch) | Giữ nguyên CRUD/tìm kiếm/lọc |
| `/manage/accounts` | `WalletsPage` (Ví tiền) | Giữ nguyên CRUD ví |
| `/manage/categories` | `CategoriesPage` (Danh mục) | Giữ nguyên CRUD danh mục |
| `*` | Chuyển hướng về `/` | FR-020; bao gồm đường dẫn cũ `/wallets`, `/categories`, `/transactions`, `/statistics` |

- Menu "Quản lý thủ công" trong `AppSidebar` dùng `NavLink` tới đúng bốn đường
  dẫn trên, nhãn lần lượt: Tổng quan, Giao dịch, Ví tiền, Danh mục; mục đang xem
  có trạng thái active.
- Trong shell, khi ở nhóm `/manage/*` (bao gồm `/manage`) hiển thị thanh điều
  hướng phía trên nội dung với link `← Quay lại Chat` trỏ về `/`; tại `/` không
  hiển thị link này. Link dùng `<Link>` của React Router để không tải lại trang.
- Sidebar xuất hiện trên cả `/` và `/manage/*`; khi mở rộng hiển thị đầy đủ nhãn,
  khi thu gọn còn rail biểu tượng và nút mở rộng; trạng thái thu gọn được giữ
  trong state của shell khi điều hướng giữa các route.

## Component & State Design

- **`AppSidebar`**:
  - Nhận trạng thái `collapsed` và callback `onToggleCollapse` từ shell (hoặc
    quản lý tại shell); hiển thị logo/tên ứng dụng, nút thu gọn/mở rộng.
  - Nút `+ Phiên mới`: gọi hành động tạo phiên mới từ `ChatSessionContext`
    (xóa tin nhắn hiện tại ngay lập tức, không hỏi xác nhận) và đưa người dùng về
    `/` nếu đang ở `/manage/*`; không gọi API, không đổi dữ liệu tài chính.
  - Khu vực lịch sử phiên: placeholder trạng thái trống cho đợt 003 (ví dụ
    "Chưa có phiên trò chuyện nào" kèm chú thích lịch sử phiên sẽ có ở giai đoạn
    sau); không tạo phiên thật, không lưu trữ.
  - Nhóm dưới "Quản lý thủ công" gồm bốn `NavLink` tới `/manage/*`.
  - Nút `+ Nhập thủ công`: mở `ManualTransactionModal`; sau khi tạo giao dịch
    thành công, modal đóng, hiển thị thông báo thành công (role `status`) và gọi
    tín hiệu làm mới dữ liệu.
  - Ở trạng thái thu gọn, các nút/nav vẫn có `aria-label`/`title` đầy đủ để truy
    cập được bằng bàn phím và trình đọc màn hình.

- **`ChatWorkspacePage`**:
  - Bố cục full-height: header tối giản (tên khu vực trò chuyện/trạng thái chưa
    kết nối AI), vùng danh sách tin nhắn co giãn và tự cuộn tới cuối, thanh nhập
    prompt cố định ở đáy.
  - Trạng thái trống: lời chào/gợi ý ngắn khi chưa có tin nhắn.
  - Gửi prompt: cắt khoảng trắng; từ chối prompt rỗng/chỉ khoảng trắng; thêm tin
    nhắn người dùng; thêm phản hồi cục bộ của trợ lý nêu rõ AI chưa được kết nối
    và không có thao tác tài chính nào được thực hiện; xóa ô nhập sau khi gửi.
  - Hỗ trợ Enter để gửi và Shift+Enter để xuống dòng (có xử lý trạng thái IME
    composition để không gửi nhầm khi gõ tiếng Việt); nút gửi có nhãn truy cập.
  - Nội dung tin nhắn được bẻ dòng/giữ khoảng trắng hợp lý để không làm vỡ layout.
  - Không gọi bất kỳ API nào từ component này.

- **`ChatSessionContext`**:
  - Lưu danh sách tin nhắn cục bộ trong bộ nhớ (mất khi tải lại trang), giữ được
    khi điều hướng giữa `/` và `/manage/*` trong cùng phiên làm việc.
  - Cung cấp `messages`, `sendPrompt(text)`, `startNewSession()`.
  - `startNewSession()` xóa danh sách tin nhắn ngay lập tức, không xác nhận.

- **`Modal` + `ManualTransactionModal`**:
  - `Modal` dùng chung: `role="dialog"`, `aria-modal="true"`, tiêu đề liên kết qua
    `aria-labelledby`, hỗ trợ đóng bằng nút X/hủy/Escape/backdrop (trừ khi đang
    gửi), khóa cuộn nền và trả focus hợp lý khi đóng.
  - `ManualTransactionModal`: khi mở sẽ tải `listWallets()` và `listCategories()`
    qua API client hiện có; hiển thị trạng thái đang tải/lỗi; khi sẵn dữ liệu thì
    render `TransactionForm` với `initialValue={null}` (chỉ tạo mới, không sửa).
  - Khi submit hợp lệ gọi `createTransaction(values)`; thành công thì đóng modal,
    phát tín hiệu làm mới dữ liệu và thông báo thành công. Khi validate frontend
    hoặc API báo lỗi thì giữ modal mở, hiển thị lỗi rõ ràng và không đóng form.
  - Hủy/đóng modal không gọi API ghi, không xóa nội dung chat.

- **`FinanceRefreshContext`**:
  - Cung cấp `revision` (số tăng dần) và `notifyFinanceChanged()`.
  - Bốn trang quản lý thêm `revision` vào dependency của effect tải dữ liệu để tự
    làm mới khi giao dịch được tạo từ modal (kể cả khi đang đứng ở trang Giao dịch
    hoặc Tổng quan). Giá trị mặc định của context vẫn hoạt động khi các trang được
    render độc lập trong test hiện có.

- **`AppLayout` (shell)**:
  - Render `AppSidebar`, thanh điều hướng manage (chỉ khi ở `/manage/*`) với link
    `← Quay lại Chat`, và `<main>` chứa `<Outlet />`.
  - Quản lý state `collapsed` của sidebar trong phiên làm việc; không bắt buộc lưu
    qua reload.
  - Phân biệt vùng chat (`/`) và vùng quản lý để áp dụng class bố cục phù hợp
    (chat full-height, quản lý cuộn trang bình thường).

## Styling & Responsive Design

- Mở rộng `frontend/src/styles/global.css`, tận dụng biến màu/bo góc hiện có:
  - Layout shell: `height: 100dvh`/`min-height: 100vh`, sidebar cố định chiều cao,
    cột nội dung co giãn; trạng thái thu gọn đổi bề rộng sidebar và ẩn nhãn chữ.
  - Vùng chat: flex column toàn chiều cao, danh sách tin nhắn `overflow-y: auto`,
    thanh nhập dính/cố định ở đáy, bong bóng tin nhắn người dùng/trợ lý rõ ràng,
    trạng thái trống căn giữa.
  - Modal: overlay nền mờ, hộp thoại cuộn được khi form dài, phù hợp màn hình nhỏ.
  - Thanh điều hướng manage: nút/link `← Quay lại Chat` gọn, dễ thấy.
- Responsive: dưới breakpoint hẹp (khoảng `820px` hiện có), sidebar mặc định thu
  gọn hoặc hoạt động như lớp phủ nhưng luôn có điều khiển mở rộng; nội dung chat
  và form modal vẫn sử dụng được.

## Implementation Phases (Định hướng cho `/speckit.tasks`)

1. **Routing & shell**: cập nhật `App.tsx`, refactor `AppLayout` thành shell dùng
   chung với `AppSidebar` placeholder + thanh điều hướng `← Quay lại Chat`, khai
   báo các route `/`, `/manage`, `/manage/dashboard|transactions|accounts|categories`
   và fallback `*`.
2. **Chat UI shell**: thêm `ChatSessionContext`, `ChatWorkspacePage`, style vùng
   chat full-height, trạng thái trống, gửi/nhận tin nhắn cục bộ, cuộn tự động,
   chặn prompt rỗng, xử lý "+ Phiên mới".
3. **Sidebar hoàn chỉnh**: thêm `AppSidebar` với thu gọn/mở rộng, khu vực lịch sử
   phiên placeholder, menu "Quản lý thủ công" với trạng thái active, nút
   "+ Nhập thủ công"; style collapsed/responsive.
4. **Modal nhập thủ công**: tạo `Modal` dùng chung, `ManualTransactionModal`,
   `FinanceRefreshContext`; nối nút sidebar với modal; tích hợp làm mới ở bốn
   trang quản lý mà không đổi hành vi CRUD hiện có.
5. **Kiểm thử & kiểm chứng**: bổ sung test routing/chat/sidebar/modal; chạy lại
   toàn bộ test frontend hiện có; kiểm tra `npm run typecheck`, `npm run build`
   và các kịch bản trong [quickstart.md](./quickstart.md).

## API Surface Summary

Không có thay đổi hợp đồng API. Frontend tái sử dụng các endpoint hiện có theo
[001 contracts/openapi.yaml](../../001-core-finance-management/contracts/openapi.yaml):

| Nhóm | Endpoint được dùng lại từ frontend |
|---|---|
| Wallets | `GET /api/wallets` (nạp lựa chọn ví cho modal; trang Ví tiền) |
| Categories | `GET /api/categories` (nạp lựa chọn danh mục cho modal; trang Danh mục) |
| Transactions | `POST /api/transactions` (tạo giao dịch từ modal), `GET/PATCH/DELETE` giữ nguyên ở trang Giao dịch |
| Statistics | `GET /api/statistics` (trang Tổng quan giữ nguyên) |

Backend, cơ sở dữ liệu và tích hợp AI không thay đổi.

## Testing Strategy

- **Routing**: `/` render `ChatWorkspacePage` + `AppSidebar`; `/manage` chuyển tới
  `/manage/dashboard`; bốn route `/manage/*` render đúng trang trong shell; link
  "← Quay lại Chat" hiển thị ở `/manage/*` và đưa về `/`; đường dẫn lạ và đường
  dẫn cũ chuyển về `/`.
- **Chat shell**: trạng thái trống; gửi prompt hiển thị tin nhắn người dùng và
  thông báo AI chưa kết nối; không có lời gọi `fetch`; prompt rỗng/khoảng trắng bị
  chặn; nội dung nhiều dòng; "+ Phiên mới" xóa hội thoại ngay lập tức, không có
  hộp thoại xác nhận, và giữ nguyên dữ liệu tài chính.
- **Sidebar**: thu gọn/mở rộng trên chat và trang quản lý; điều khiển mở rộng vẫn
  hiện khi thu gọn; nhãn active đúng theo route; lịch sử phiên hiển thị
  placeholder/empty state.
- **Modal nhập thủ công**: mở từ chat và từ trang quản lý; tải ví/danh mục; submit
  hợp lệ gọi `POST /transactions`, đóng modal, hiện thông báo thành công và làm
  mới trang đang mở; lỗi validate/Zod hoặc API giữ modal mở và hiển thị lỗi; hủy/
  Escape đóng mà không đổi dữ liệu và không xóa chat.
- **Hồi quy đợt 001**: giữ nguyên toàn bộ test hiện có cho ví, danh mục, giao
  dịch, thống kê; bổ sung trường hợp render trong shell nếu cần.
- **Kiểm chứng thủ công**: các kịch bản trong [quickstart.md](./quickstart.md).

## Risks & Mitigations

| Rủi ro | Giảm thiểu |
|---|---|
| Làm đứt gãy chức năng CRUD/route cũ của đợt 001 khi đổi route | Giữ nguyên component trang và API client; chỉ đổi route table; chạy lại toàn bộ test hiện có và bổ sung test `/manage/*`. |
| Test hiện có render trang trực tiếp không có provider mới | Cung cấp giá trị mặc định an toàn cho `ChatSessionContext`/`FinanceRefreshContext` để trang vẫn hoạt động độc lập trong test. |
| Modal tạo giao dịch xong nhưng trang đang mở không cập nhật số dư | Dùng `FinanceRefreshContext` với `revision` trong dependency của effect tải dữ liệu của cả bốn trang quản lý. |
| Hội thoại cục bộ bị mất khi điều hướng sang `/manage/*` và quay lại | Giữ tin nhắn trong `ChatSessionContext` ở phía trên bảng route, chỉ mất khi tải lại trang hoặc "+ Phiên mới". |
| Sidebar thu gọn làm mất nút/nhãn truy cập | Giữ rail biểu tượng với `aria-label`/`title`, nút mở rộng luôn hiển thị; hỗ trợ bàn phím. |
| Form modal dài tràn màn hình nhỏ | Modal có vùng cuộn nội bộ và style responsive; tái sử dụng form hiện có với lưới 2 cột/1 cột theo breakpoint. |
| Vi phạm phạm vi chỉ sửa frontend | Không chỉnh sửa `backend/`, migration, API contract; rà soát diff trước khi hoàn tất. |

## Complexity Tracking

Không có vi phạm Hiến pháp; không cần biện luận độ phức tạp bổ sung.
