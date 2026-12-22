# Feature Specification: Giao diện Chat-First và vỏ khung trò chuyện

**Feature Branch**: `003-chat-first-ai-finance`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Tái cấu trúc giao diện Frontend sang định hướng Chat-First (lấy khung chat làm trung tâm giống Gemini / ChatGPT), KHÔNG thay đổi Backend, Database hay tích hợp AI trong spec này: 1. Trang chủ mặc định (`/`): Hiển thị giao diện khung chat toàn màn hình (khu vực hiển thị tin nhắn ở giữa, thanh nhập prompt cố định ở dưới). Gỡ bỏ hoàn toàn nút tròn AI nổi ở góc màn hình (nếu có từ đợt 001). Ở spec này, khung chat mới chỉ là UI shell (hiển thị trạng thái trống / tin nhắn giả lập cục bộ hoặc thông báo chưa kết nối AI) để chuẩn bị cho đợt 003. 2. Sidebar bên trái (có thể thu gọn/mở rộng): Phía trên: Nút "+ Phiên mới" và khu vực danh sách lịch sử phiên chat (tạm dùng dữ liệu mẫu/empty state). Phía dưới: Gom toàn bộ các trang quản lý của đợt 001 vào một menu nhỏ gọn ("Quản lý thủ công": Tổng quan, Giao dịch, Ví tiền, Danh mục). Có một nút "+ Nhập thủ công" gọn nhẹ mở modal form tạo giao dịch có sẵn của đợt 001. 3. Bảo toàn toàn bộ chức năng đợt 001: Mọi trang và chức năng CRUD thu/chi, ví, danh mục, thống kê của đợt 001 vẫn phải hoạt động đầy đủ và bình thường dưới nhóm route `/manage/*`."

## Clarifications

### Session 2026-12-22

- Q: Khi người dùng nhấn "+ Phiên mới" trong lúc phiên hiện tại đang có tin nhắn, hệ thống nên xử lý như thế nào? → A: Tạo phiên trống mới ngay lập tức, không hỏi xác nhận (giống chatbot thông thường); hội thoại hiện tại được thay khỏi màn hình và dữ liệu tài chính không bị ảnh hưởng.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Trò chuyện là trải nghiệm mặc định (Priority: P1)

Người dùng mở ứng dụng và được đưa thẳng vào một khung trò chuyện toàn
màn hình giống các trợ lý AI hiện đại: khu vực hội thoại ở giữa, thanh nhập
prompt cố định ở dưới cùng và sidebar bên trái. Khi chưa có nội dung, khung
chat hiển thị trạng thái trống thân thiện. Khi người dùng gửi thử một prompt,
tin nhắn của họ xuất hiện trong hội thoại và hệ thống phản hồi bằng thông báo
cục bộ rằng trợ lý AI chưa được kết nối; không có thao tác tài chính nào được
thực hiện. Nút tròn AI nổi ở góc màn hình không còn tồn tại.

**Why this priority**: Đây là thay đổi cốt lõi của yêu cầu: đưa khung chat trở
thành trung tâm của sản phẩm và tạo nền tảng giao diện sẵn sàng cho việc tích
hợp AI ở giai đoạn sau, đồng thời loại bỏ lối vào AI nổi gây phân tán.

**Independent Test**: Mở ứng dụng tại đường dẫn gốc, quan sát bố cục toàn màn
hình (hội thoại ở giữa, thanh nhập cố định dưới, sidebar trái, không có nút AI
nổi), gửi một prompt và kiểm tra tin nhắn người dùng cùng thông báo AI chưa
kết nối xuất hiện mà dữ liệu tài chính không thay đổi.

**Acceptance Scenarios**:

1. **Given** người dùng mở ứng dụng lần đầu, **When** truy cập đường dẫn gốc
   `/`, **Then** màn hình hiển thị khung chat toàn màn hình với sidebar bên
   trái, vùng hội thoại ở giữa và thanh nhập prompt cố định ở dưới cùng; không
   có nút tròn AI nổi ở bất kỳ góc nào của màn hình.
2. **Given** khung chat đang ở trạng thái trống, **When** người dùng nhập một
   prompt hợp lệ và gửi, **Then** prompt xuất hiện như tin nhắn của người dùng
   trong vùng hội thoại và hệ thống hiển thị phản hồi cục bộ hoặc thông báo rõ
   ràng rằng trợ lý AI chưa được kết nối, kèm xác nhận không có thao tác tài
   chính nào được thực hiện.
3. **Given** phiên hiện tại đã có tin nhắn, **When** người dùng gửi thêm prompt,
   **Then** tin nhắn mới được nối tiếp theo đúng thứ tự thời gian và vùng hội
   thoại tự cuộn đến tin nhắn mới nhất.
4. **Given** thanh nhập prompt đang trống hoặc chỉ chứa khoảng trắng, **When**
   người dùng cố gửi, **Then** hệ thống không tạo tin nhắn mới và không hiển
   thị phản hồi nào.

---

### User Story 2 - Sidebar thu gọn được và điều hướng quản lý thủ công (Priority: P2)

Người dùng sử dụng sidebar bên trái để quản lý các phiên trò chuyện và di
chuyển nhanh tới các công cụ quản lý tài chính thủ công. Sidebar có thể thu
gọn để nhường chỗ cho vùng chat hoặc nội dung quản lý và mở rộng lại bất cứ
lúc nào. Phía trên sidebar có nút "+ Phiên mới" cùng khu vực lịch sử phiên
chat (tạm hiển thị trạng thái trống hoặc các mục mẫu được chú thích rõ). Phía
dưới là menu gọn "Quản lý thủ công" gồm bốn mục: Tổng quan, Giao dịch, Ví
tiền, Danh mục; tất cả dẫn tới các trang tương ứng dưới nhóm đường dẫn
`/manage/*`.

**Why this priority**: Sidebar là điểm điều phối giữa trải nghiệm chat mới và
toàn bộ công cụ quản lý đã có; nếu thiếu, người dùng không thể tiếp cận các
chức năng của đợt 001 từ giao diện mới.

**Independent Test**: Thu gọn rồi mở rộng sidebar trên màn hình chat và trên
một trang quản lý; nhấn "+ Phiên mới" để kiểm tra phiên trống; lần lượt chọn
bốn mục trong "Quản lý thủ công" và xác nhận mở đúng trang dưới `/manage/*`;
tải trực tiếp một đường dẫn `/manage/*` để kiểm tra trang vẫn hoạt động.

**Acceptance Scenarios**:

1. **Given** sidebar đang mở rộng, **When** người dùng nhấn điều khiển thu gọn,
   **Then** sidebar thu gọn và vùng nội dung chính mở rộng tương ứng; vẫn luôn
   có điều khiển rõ ràng để mở rộng lại sidebar trên mọi màn hình.
2. **Given** sidebar đang thu gọn, **When** người dùng nhấn điều khiển mở rộng,
   **Then** sidebar hiển thị lại đầy đủ nút "+ Phiên mới", khu vực lịch sử phiên,
   menu "Quản lý thủ công" và nút "+ Nhập thủ công".
3. **Given** phiên hiện tại đang có tin nhắn, **When** người dùng nhấn
   "+ Phiên mới", **Then** hệ thống tạo phiên trống mới ngay lập tức mà không
   hiển thị hộp thoại xác nhận, vùng hội thoại được đặt lại về trạng thái trống
   của một phiên mới và dữ liệu tài chính không bị ảnh hưởng.
4. **Given** chưa có phiên trò chuyện thực nào được lưu, **When** người dùng xem
   khu vực lịch sử phiên, **Then** khu vực này hiển thị trạng thái trống phù hợp
   hoặc danh sách mục mẫu được đánh dấu rõ là dữ liệu mẫu, và không tạo phiên
   thật nào.
5. **Given** người dùng đang ở bất kỳ màn hình nào có sidebar, **When** chọn
   một trong bốn mục Tổng quan, Giao dịch, Ví tiền hoặc Danh mục, **Then** hệ
   thống mở trang tương ứng dưới `/manage/*` và mục đang xem được đánh dấu nổi
   bật.
6. **Given** người dùng mở trực tiếp hoặc tải lại một đường dẫn hợp lệ thuộc
   `/manage/*`, **When** trang được tải, **Then** trang tương ứng hiển thị đầy
   đủ bên trong khung ứng dụng kèm sidebar và mục điều hướng đang hoạt động.

---

### User Story 3 - Nhập giao dịch nhanh bằng modal "+ Nhập thủ công" (Priority: P3)

Từ bất kỳ màn hình nào có sidebar, người dùng nhấn nút "+ Nhập thủ công" để
mở một modal chứa form tạo giao dịch sẵn có của đợt 001. Người dùng nhập số
tiền, loại thu/chi, danh mục, ví, ngày giao dịch và ghi chú rồi lưu; giao dịch
được ghi nhận, số dư ví liên quan cập nhật chính xác, modal đóng lại và có
phản hồi thành công. Nếu dữ liệu không hợp lệ hoặc lưu thất bại, modal vẫn mở
và hiển thị lỗi rõ ràng để người dùng sửa.

**Why this priority**: Đây là lối tắt giúp người dùng ghi chép thu chi ngay
trong lúc đang ở khung chat mà không phải rời màn hình, đồng thời tái sử dụng
trọn vẹn nghiệp vụ và kiểm tra dữ liệu đã có của đợt 001.

**Independent Test**: Mở modal từ sidebar ở màn hình chat, gửi một giao dịch hợp
lệ và kiểm tra giao dịch xuất hiện cùng số dư ví đúng; mở lại modal, thử dữ
liệu không hợp lệ để kiểm tra lỗi được hiển thị và không có thay đổi dữ liệu;
mở modal rồi hủy để kiểm tra dữ liệu giữ nguyên.

**Acceptance Scenarios**:

1. **Given** sidebar hiển thị ở màn hình chat hoặc màn hình quản lý, **When**
   người dùng nhấn "+ Nhập thủ công", **Then** modal chứa form tạo giao dịch
   hiện có của đợt 001 mở ra trên nền giao diện hiện tại.
2. **Given** modal đang mở, **When** người dùng nhập dữ liệu hợp lệ và lưu,
   **Then** giao dịch được ghi nhận với đúng số tiền, loại, danh mục, ví, ngày
   và ghi chú; số dư ví liên quan cập nhật đúng ngay; modal đóng và người dùng
   nhận phản hồi thành công.
3. **Given** modal đang mở, **When** người dùng gửi dữ liệu vi phạm quy tắc kiểm
   tra của đợt 001 (ví dụ số tiền không dương, thiếu ví/danh mục, danh mục
   không khớp loại giao dịch, ngày không hợp lệ), **Then** modal vẫn mở, hiển
   thị thông báo lỗi rõ ràng và không có giao dịch nào được tạo, không có số dư
   ví nào bị thay đổi.
4. **Given** modal đang mở, **When** người dùng chọn hủy hoặc đóng modal,
   **Then** modal đóng lại, không có dữ liệu nào bị thay đổi và nội dung phiên
   trò chuyện hiện tại vẫn được giữ nguyên.
5. **Given** giao dịch vừa được tạo qua modal, **When** người dùng mở trang Giao
   dịch hoặc trang Tổng quan dưới `/manage/*`, **Then** giao dịch mới và số dư
   cập nhật xuất hiện đúng trong các trang đó.

---

### User Story 4 - Bảo toàn đầy đủ chức năng quản lý của đợt 001 dưới `/manage/*` (Priority: P4)

Người dùng vẫn sử dụng được toàn bộ các trang và chức năng quản lý tài chính đã
có: ví tiền, danh mục thu chi, giao dịch thu chi và thống kê. Các chức năng này
được truy cập qua menu "Quản lý thủ công" hoặc đường dẫn trực tiếp dưới nhóm
`/manage/*`, với hành vi nghiệp vụ, kiểm tra dữ liệu, cập nhật số dư và thông
báo trạng thái giữ nguyên như đợt 001.

**Why this priority**: Việc tái cấu trúc giao diện không được làm mất hoặc suy
giảm bất kỳ năng lực quản lý tài chính nào đã hoạt động; đây là điều kiện bảo
toàn để người dùng có thể tiếp tục công việc quản lý tài chính ngay sau khi
chuyển sang giao diện mới.

**Independent Test**: Thực hiện lại các kịch bản kiểm thử của đợt 001 (quản lý
ví, danh mục, giao dịch, tìm kiếm/lọc và thống kê) khi truy cập qua nhóm đường
dẫn `/manage/*` và kiểm tra toàn bộ kết quả, số dư ví, thông báo lỗi và trạng
thái rỗng đều giữ nguyên.

**Acceptance Scenarios**:

1. **Given** người dùng chọn Tổng quan hoặc truy cập `/manage`, **When** trang
   mở ra, **Then** thông tin tổng quan thống kê của đợt 001 hoạt động bình
   thường, bao gồm tổng thu, tổng chi, chênh lệch thu chi và tổng số dư ví.
2. **Given** người dùng ở trang Giao dịch dưới `/manage/*`, **When** thực hiện
   thêm, sửa, xóa giao dịch hoặc tìm kiếm/lọc theo từ khóa, khoảng thời gian,
   danh mục và ví, **Then** mọi hành vi và kết quả tính toán giữ nguyên như đợt
   001, bao gồm cập nhật số dư ví đúng và thông báo lỗi khi dữ liệu không hợp
   lệ.
3. **Given** người dùng ở trang Ví tiền dưới `/manage/*`, **When** thực hiện
   tạo, sửa, xóa ví, **Then** các quy tắc của đợt 001 vẫn hoạt động đầy đủ, bao
   gồm cập nhật số dư hiện tại khi đổi số dư ban đầu, chặn tên trùng và chặn
   xóa ví đang có giao dịch.
4. **Given** người dùng ở trang Danh mục dưới `/manage/*`, **When** thực hiện
   tạo, sửa, xóa danh mục, **Then** các quy tắc của đợt 001 vẫn hoạt động đầy
   đủ, bao gồm chặn trùng tên trong cùng loại, chặn đổi loại và chặn xóa danh
   mục đang được giao dịch sử dụng.
5. **Given** người dùng đã tạo ví, danh mục và giao dịch dưới `/manage/*`,
   **When** tải lại trang hoặc mở lại ứng dụng, **Then** dữ liệu vẫn còn nguyên
   và phản ánh đúng trên mọi trang quản lý.

---

### Edge Cases

- Người dùng nhập prompt chỉ gồm khoảng trắng hoặc ký tự xuống dòng: hệ thống
  không gửi, không tạo tin nhắn mới và giữ nguyên nội dung hội thoại trước đó.
- Prompt nhiều dòng hoặc rất dài: nội dung được hiển thị trong vùng hội thoại
  mà không làm vỡ bố cục cố định của thanh nhập prompt ở dưới cùng.
- Người dùng nhấn "+ Phiên mới" khi phiên hiện tại đã có tin nhắn: hệ thống
  tạo phiên trống mới ngay lập tức, không hỏi xác nhận; hội thoại hiện tại được
  thay khỏi màn hình bằng trạng thái trống và không ảnh hưởng dữ liệu tài chính
  hay lịch sử mẫu.
- Người dùng tải lại trang khi đang xem một phiên chat cục bộ: nội dung tin
  nhắn cục bộ không được bảo đảm còn lại (vì chưa lưu bền vững) và giao diện
  quay về trạng thái trống ban đầu.
- Mục lịch sử phiên mẫu (nếu dùng) phải được chú thích rõ là dữ liệu mẫu hoặc
  trạng thái trống để người dùng không nhầm là phiên thật đã được lưu.
- Phản hồi cục bộ trong khung chat không được ngụ ý rằng giao dịch đã được ghi
  nhận hay số dư đã thay đổi; mọi thông báo phải nêu rõ AI chưa được kết nối.
- Sidebar đang thu gọn khi người dùng chuyển sang một trang quản lý dưới
  `/manage/*`: trang vẫn hiển thị bình thường và luôn có cách mở rộng lại
  sidebar.
- Modal "+ Nhập thủ công" đang mở khi người dùng nhấn phím thoát hoặc chọn
  đóng/hủy: modal đóng, dữ liệu không đổi, không tạo giao dịch và phiên chat
  hiện tại không bị đặt lại.
- Modal "+ Nhập thủ công" mở khi chưa có ví hoặc danh mục phù hợp: form giữ
  hành vi hiện có của đợt 001, hiển thị lỗi/trạng thái thiếu dữ liệu cần thiết
  và không tạo giao dịch mồ côi.
- Người dùng nhập dữ liệu không hợp lệ hoặc xảy ra lỗi khi lưu trong modal:
  modal không đóng, lỗi được hiển thị và không có thay đổi nào trên giao dịch
  hay số dư ví.
- Người dùng truy cập một đường dẫn không tồn tại: hệ thống đưa về trang chủ
  chat `/` thay vì để lại màn hình trống hoặc lỗi.
- Người dùng mở ứng dụng trên màn hình hẹp: bố cục vẫn sử dụng được, sidebar
  không được che khuất vĩnh viễn nội dung chính và có thể mở rộng lại bằng
  điều khiển rõ ràng.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Hệ thống MUST hiển thị giao diện chat toàn màn hình tại đường dẫn
  gốc `/`, với khu vực hội thoại ở giữa, thanh nhập prompt cố định ở dưới cùng
  và sidebar bên trái.
- **FR-002**: Hệ thống MUST loại bỏ hoàn toàn nút tròn AI nổi ở góc màn hình
  trên tất cả các màn hình nếu nút này tồn tại từ đợt 001.
- **FR-003**: Khi phiên chat chưa có tin nhắn, vùng hội thoại MUST hiển thị
  trạng thái trống phù hợp (lời chào và/hoặc gợi ý ngắn) thay vì khoảng trống
  không có ngữ cảnh.
- **FR-004**: Người dùng MUST có thể nhập prompt vào thanh nhập cố định ở dưới
  cùng và gửi bằng điều khiển gửi hoặc phím gửi; nội dung nhiều dòng MUST được
  hỗ trợ mà không làm hỏng bố cục.
- **FR-005**: Hệ thống MUST từ chối gửi prompt rỗng hoặc chỉ chứa khoảng trắng,
  không tạo tin nhắn mới và không thay đổi hội thoại hiện tại.
- **FR-006**: Khi người dùng gửi prompt hợp lệ, hệ thống MUST hiển thị prompt đó
  như tin nhắn của người dùng trong vùng hội thoại và MUST hiển thị phản hồi
  cục bộ hoặc thông báo rõ ràng rằng trợ lý AI chưa được kết nối; phản hồi này
  MUST NOT thực hiện cuộc gọi AI thực tế, MUST NOT đọc/ghi dữ liệu tài chính và
  MUST NOT tuyên bố đã thực hiện giao dịch nào.
- **FR-007**: Vùng hội thoại MUST hiển thị các tin nhắn theo đúng thứ tự thời
  gian và MUST tự động cuộn đến tin nhắn mới nhất sau khi gửi hoặc nhận.
- **FR-008**: Sidebar MUST chứa nút "+ Phiên mới"; khi người dùng nhấn nút này,
  hệ thống MUST tạo phiên trống mới ngay lập tức mà không yêu cầu xác nhận, đặt
  lại vùng hội thoại về trạng thái trống của một phiên mới và MUST NOT thay đổi
  dữ liệu tài chính.
- **FR-009**: Sidebar MUST có khu vực lịch sử phiên chat; trong phạm vi này khu
  vực đó MUST hiển thị trạng thái trống phù hợp hoặc các mục dữ liệu mẫu được
  đánh dấu rõ là dữ liệu mẫu, và MUST NOT tạo hay lưu bền vững phiên trò chuyện
  thật.
- **FR-010**: Sidebar MUST có khả năng thu gọn và mở rộng; khi thu gọn, vùng
  nội dung chính MUST mở rộng tương ứng và MUST luôn còn một điều khiển rõ ràng
  để mở rộng lại sidebar trên mọi màn hình.
- **FR-011**: Phía dưới sidebar MUST có menu gọn nhãn "Quản lý thủ công" gồm
  bốn mục: Tổng quan, Giao dịch, Ví tiền, Danh mục.
- **FR-012**: Người dùng MUST có thể chọn từng mục trong "Quản lý thủ công" để
  mở trang quản lý tương ứng dưới nhóm đường dẫn `/manage/*`; mục đang xem MUST
  được đánh dấu nổi bật và mỗi đường dẫn hợp lệ dưới `/manage/*` MUST tải được
  khi truy cập trực tiếp hoặc tải lại trang.
- **FR-013**: Truy cập đường dẫn `/manage` MUST mở trang Tổng quan làm mặc định
  của nhóm quản lý thủ công.
- **FR-014**: Sidebar MUST có nút "+ Nhập thủ công" hiển thị trên mọi màn hình
  có sidebar; khi nhấn, hệ thống MUST mở modal chứa form tạo giao dịch hiện có
  của đợt 001.
- **FR-015**: Modal "+ Nhập thủ công" MUST hỗ trợ đầy đủ các trường và quy tắc
  kiểm tra tạo giao dịch của đợt 001 (số tiền, loại thu/chi, danh mục, ví, ngày
  giao dịch, ghi chú).
- **FR-016**: Khi người dùng lưu giao dịch hợp lệ trong modal, hệ thống MUST ghi
  nhận giao dịch, cập nhật đúng số dư ví liên quan, đóng modal và hiển thị phản
  hồi thành công.
- **FR-017**: Khi dữ liệu trong modal không hợp lệ hoặc việc lưu thất bại, hệ
  thống MUST giữ modal mở, hiển thị lỗi rõ ràng và MUST NOT tạo giao dịch hay
  thay đổi số dư ví.
- **FR-018**: Khi người dùng hủy hoặc đóng modal, hệ thống MUST đóng modal mà
  không thay đổi dữ liệu tài chính và không đặt lại nội dung phiên chat hiện
  tại.
- **FR-019**: Hệ thống MUST bảo toàn đầy đủ tất cả chức năng của đợt 001 dưới
  nhóm đường dẫn `/manage/*`, bao gồm quản lý ví, quản lý danh mục, quản lý
  giao dịch thu chi, tìm kiếm/lọc giao dịch, thống kê tổng thu/tổng chi/chênh
  lệch/tổng số dư, cập nhật số dư tự động, kiểm tra dữ liệu, thông báo lỗi và
  trạng thái rỗng.
- **FR-020**: Mọi đường dẫn không khớp với `/` hoặc nhóm `/manage/*` (và không
  khớp điều hướng hợp lệ nào khác của ứng dụng) MUST đưa người dùng về trang
  chủ chat `/`.
- **FR-021**: Tính năng này MUST NOT thay đổi hành vi lưu trữ hay nghiệp vụ phía
  máy chủ, MUST NOT thêm tích hợp AI thực tế và MUST NOT cho phép khung chat
  thay đổi dữ liệu tài chính trong giai đoạn này.

### Key Entities

- **Phiên trò chuyện (Chat Session)**: Đại diện cho một cuộc hội thoại trong
  khung chat, gồm thông tin hiển thị (như tiêu đề/mục trong lịch sử) và danh
  sách tin nhắn. Trong giai đoạn này đây là khái niệm giao diện tạm thời, không
  được lưu bền vững; lịch sử chỉ là trạng thái trống hoặc dữ liệu mẫu.
- **Tin nhắn trò chuyện (Chat Message)**: Một lượt nội dung trong phiên chat,
  gồm vai trò (người dùng hoặc trợ lý/hệ thống), nội dung văn bản và thứ tự
  hiển thị. Tin nhắn chỉ tồn tại cục bộ trong giai đoạn này và không chứa kết
  quả thao tác tài chính thật.
- **Nhóm Quản lý thủ công**: Tập hợp điều hướng gồm bốn mục Tổng quan, Giao
  dịch, Ví tiền, Danh mục, ánh xạ tới các trang quản lý hiện có của đợt 001
  dưới `/manage/*`.
- **Các thực thể tài chính hiện có (Ví, Danh mục, Giao dịch, Tổng hợp tài
  chính)**: Giữ nguyên định nghĩa, quan hệ và quy tắc nghiệp vụ như đợt 001;
  không có thay đổi về dữ liệu hay hành vi.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% lần truy cập đường dẫn gốc `/` hiển thị giao diện chat toàn
  màn hình với vùng hội thoại ở giữa, thanh nhập cố định ở dưới và sidebar bên
  trái; 0 nút AI nổi xuất hiện trên bất kỳ màn hình nào.
- **SC-002**: Người dùng gửi được prompt hợp lệ và nhận phản hồi cục bộ/thông
  báo AI chưa kết nối trong vòng 1 giây; 100% prompt rỗng hoặc chỉ có khoảng
  trắng bị chặn không tạo tin nhắn.
- **SC-003**: Từ bất kỳ màn hình nào có sidebar, người dùng tới được cả bốn
  trang quản lý dưới `/manage/*` trong tối đa 2 lần nhấp (kể cả khi sidebar đang
  thu gọn); 100% đường dẫn hợp lệ thuộc `/manage/*` tải trực tiếp không lỗi.
- **SC-004**: Khi sidebar đang mở, nút "+ Nhập thủ công" mở modal trong tối đa
  1 lần nhấp; 100% giao dịch hợp lệ lưu qua modal được ghi nhận và số dư ví liên
  quan cập nhật đúng ngay khi lưu, modal đóng lại.
- **SC-005**: 100% kịch bản kiểm thử hồi quy của đợt 001 về CRUD ví, danh mục,
  giao dịch, tìm kiếm/lọc và thống kê vẫn đạt khi thực hiện dưới `/manage/*`.
- **SC-006**: Sidebar thu gọn và mở rộng được trên mọi màn hình; sau khi thu
  gọn, 100% màn hình vẫn hiển thị điều khiển mở rộng và không che khuất vĩnh
  viễn nội dung chính.
- **SC-007**: 0 thay đổi dữ liệu ví, danh mục hoặc giao dịch và 0 lời gọi AI
  thực tế phát sinh từ mọi thao tác trong khung chat.
- **SC-008**: 100% trường hợp dữ liệu không hợp lệ hoặc lỗi khi lưu trong modal
  "+ Nhập thủ công" được hiển thị thông báo rõ ràng và không để lại giao dịch
  hoặc số dư sai lệch.

## Assumptions

- Ứng dụng tiếp tục phục vụ một người dùng cá nhân, dùng đơn vị tiền tệ VND và
  giữ toàn bộ quy tắc nghiệp vụ, kiểm tra dữ liệu của đợt 001; không bổ sung
  đăng nhập, phân quyền hay chia sẻ dữ liệu.
- "Tổng quan" tương ứng với trang thống kê/tổng quan hiện có của đợt 001 (tổng
  thu, tổng chi, chênh lệch thu chi, tổng số dư ví và các bộ lọc hiện có); ba
  mục còn lại tương ứng với các trang Giao dịch, Ví tiền và Danh mục hiện có.
- Đường dẫn `/manage` mặc định mở Tổng quan; các đường dẫn con cụ thể dưới
  `/manage/*` sẽ được xác định ở bước lập kế hoạch kỹ thuật, miễn là mọi trang
  và chức năng của đợt 001 đều truy cập được dưới nhóm này.
- Các đường dẫn cũ của đợt 001 (như `/wallets`, `/categories`, `/transactions`,
  `/statistics`) không bắt buộc phải giữ nguyên; đường dẫn không khớp sẽ đưa về
  trang chủ chat `/`.
- Khung chat trong giai đoạn này chỉ là vỏ giao diện: không kết nối AI, không
  gửi yêu cầu tới dịch vụ AI, không đọc/ghi dữ liệu tài chính và không lưu bền
  vững phiên hay tin nhắn. Phản hồi sau khi gửi prompt là thông báo cục bộ nêu
  rõ AI chưa được kết nối; không được mô phỏng như thể đã tạo/sửa giao dịch.
- Nội dung trò chuyện cục bộ có thể được giữ lại khi người dùng điều hướng
  giữa các màn hình trong cùng phiên làm việc của ứng dụng, nhưng không được
  bảo đảm còn sau khi tải lại trang; "+ Phiên mới" luôn tạo phiên mới ngay lập
  tức, không hỏi xác nhận và đặt lại về trạng thái trống (giống chatbot thông
  thường).
- Lịch sử phiên chat tạm thời dùng trạng thái trống hoặc dữ liệu mẫu được chú
  thích rõ; các mục mẫu không tạo phiên thật, không lưu bền vững và không ảnh
  hưởng tới dữ liệu tài chính.
- Modal "+ Nhập thủ công" dùng lại đúng form và quy tắc tạo giao dịch của đợt
  001; khi chưa có ví hoặc danh mục cần thiết, người dùng vẫn có thể mở và
  đóng modal và sẽ thấy thông báo/lỗi phù hợp khi cố lưu giao dịch.
- Giao diện ưu tiên trải nghiệm trên màn hình máy tính và hỗ trợ hiển thị cơ
  bản trên màn hình nhỏ; ở màn hình nhỏ, sidebar có thể mặc định thu gọn hoặc
  hoạt động như lớp phủ nhưng vẫn phải mở rộng và sử dụng được.
- Trạng thái thu gọn/mở rộng của sidebar không bắt buộc phải lưu qua lần tải
  lại trang, nhưng phải được giữ nhất quán khi người dùng điều hướng giữa các
  màn hình trong cùng phiên làm việc.
- Ngoài phạm vi giai đoạn này: tích hợp AI thực tế, lưu lịch sử phiên chat thật,
  tìm kiếm/đổi tên/xóa phiên chat, nhập liệu bằng giọng nói hoặc hình ảnh, thay
  đổi API, cơ sở dữ liệu hay quy tắc nghiệp vụ tài chính.
