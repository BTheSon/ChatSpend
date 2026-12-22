# Feature Specification: Quản lý tài chính cá nhân cốt lõi

**Feature Branch**: `001-core-finance-management`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Xây dựng hệ thống quản lý tài chính cá nhân cốt lõi bao gồm: 1. Quản lý tài khoản/ví tiền (tên ví, loại ví, số dư ban đầu, số dư hiện tại). 2. Quản lý danh mục thu chi (tên danh mục, loại: Thu hoặc Chi, biểu tượng/màu sắc). 3. Quản lý giao dịch thu chi: thêm, sửa, xóa giao dịch (số tiền, loại thu/chi, danh mục, ví thực hiện, ngày giao dịch, ghi chú). Khi thêm/sửa/xóa giao dịch, số dư của ví tương ứng phải tự động cập nhật chính xác. 4. Tra cứu và thống kê cơ bản: tìm kiếm giao dịch theo từ khóa, lọc theo khoảng thời gian, danh mục, ví; xem tổng thu, tổng chi và số dư tổng hợp."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Quản lý ví tiền (Priority: P1)

Người dùng tạo và duy trì các ví tiền cá nhân như tiền mặt, tài khoản ngân hàng
hoặc ví điện tử. Mỗi ví có tên, loại ví, số dư ban đầu và số dư hiện tại. Người
dùng có thể xem danh sách ví, chỉnh sửa thông tin ví và xóa những ví không còn
sử dụng.

**Why this priority**: Ví là nền tảng để ghi nhận mọi giao dịch và theo dõi số
dư. Chỉ riêng chức năng này đã tạo ra giá trị tối thiểu: người dùng quản lý được
các nguồn tiền và biết số dư từng ví.

**Independent Test**: Có thể kiểm thử độc lập bằng cách tạo một ví mới, sửa tên
hoặc số dư ban đầu, xem số dư hiện tại và xóa ví chưa có giao dịch; không cần
đến chức năng giao dịch hay thống kê.

**Acceptance Scenarios**:

1. **Given** người dùng chưa có ví nào, **When** người dùng tạo ví với tên, loại
   ví và số dư ban đầu hợp lệ, **Then** ví xuất hiện trong danh sách với số dư
   hiện tại bằng số dư ban đầu.
2. **Given** một ví đã có giao dịch, **When** người dùng thay đổi số dư ban đầu,
   **Then** số dư hiện tại của ví thay đổi đúng theo phần chênh lệch và lịch sử
   giao dịch không bị ảnh hưởng.
3. **Given** một ví chưa có giao dịch, **When** người dùng xóa ví, **Then** ví bị
   xóa khỏi danh sách và không còn xuất hiện khi chọn ví cho giao dịch mới.
4. **Given** một ví đã có giao dịch, **When** người dùng cố xóa ví, **Then** hệ
   thống từ chối xóa, hiển thị lý do và toàn bộ dữ liệu ví cùng giao dịch vẫn
   được giữ nguyên.

---

### User Story 2 - Quản lý danh mục thu chi (Priority: P2)

Người dùng tạo các danh mục để phân loại khoản thu và khoản chi, ví dụ "Lương",
"Ăn uống" hoặc "Di chuyển". Mỗi danh mục có tên, loại Thu hoặc Chi, biểu tượng
và màu sắc để dễ nhận biết.

**Why this priority**: Danh mục giúp phân loại giao dịch và là nền tảng cho việc
lọc, thống kê. Sau khi có ví, danh mục là dữ liệu cần thiết tiếp theo để ghi nhận
giao dịch có ý nghĩa.

**Independent Test**: Có thể kiểm thử độc lập bằng cách tạo danh mục Thu và Chi,
sửa tên, biểu tượng hoặc màu sắc, và xóa danh mục chưa được sử dụng; không cần
tạo giao dịch.

**Acceptance Scenarios**:

1. **Given** người dùng chưa có danh mục, **When** người dùng tạo danh mục Chi
   với tên, biểu tượng và màu sắc hợp lệ, **Then** danh mục xuất hiện trong danh
   sách danh mục Chi và có thể được chọn cho giao dịch Chi.
2. **Given** đã có danh mục "Ăn uống" loại Chi, **When** người dùng tạo danh mục
   khác cùng tên và cùng loại Chi, **Then** hệ thống từ chối và thông báo tên
   danh mục đã tồn tại.
3. **Given** một danh mục đang được giao dịch sử dụng, **When** người dùng cố
   xóa danh mục, **Then** hệ thống từ chối xóa và dữ liệu giao dịch vẫn nguyên vẹn.
4. **Given** một danh mục đang được giao dịch sử dụng, **When** người dùng cố
   đổi loại danh mục từ Thu sang Chi hoặc ngược lại, **Then** hệ thống từ chối
   thay đổi để tránh làm sai lệch phân loại giao dịch.

---

### User Story 3 - Ghi nhận, sửa và xóa giao dịch với số dư tự động (Priority: P3)

Người dùng ghi nhận một khoản thu hoặc chi bằng cách chọn ví, danh mục, nhập số
tiền, ngày giao dịch và ghi chú. Khi giao dịch được thêm, sửa hoặc xóa, số dư
hiện tại của ví liên quan phải được cập nhật ngay và chính xác.

**Why this priority**: Đây là giá trị cốt lõi của hệ thống: biến các ví và danh
mục thành sổ thu chi thực tế. Tính đúng đắn của số dư là yêu cầu nghiệp vụ quan
trọng nhất và là nền tảng cho mọi thống kê.

**Independent Test**: Với một ví và một danh mục đã tồn tại, có thể kiểm thử
độc lập bằng cách thêm giao dịch Thu/Chi, sửa số tiền hoặc đổi ví, xóa giao dịch
và kiểm tra số dư của ví trước và sau mỗi thao tác.

**Acceptance Scenarios**:

1. **Given** ví A có số dư hiện tại 1.000.000, **When** người dùng thêm giao dịch
   Chi 100.000 từ ví A với danh mục loại Chi, **Then** giao dịch được lưu và số
   dư hiện tại của ví A còn 900.000.
2. **Given** ví A có giao dịch Chi 100.000, **When** người dùng sửa giao dịch
   sang ví B với cùng số tiền, **Then** số dư ví A tăng lại 100.000, số dư ví B
   giảm 100.000 và không có ví nào bị cập nhật trùng.
3. **Given** một giao dịch Thu 200.000 đã làm tăng số dư ví A, **When** người
   dùng xóa giao dịch, **Then** giao dịch biến mất và số dư ví A giảm đúng
   200.000.
4. **Given** người dùng chọn danh mục Thu nhưng chọn loại giao dịch là Chi,
   **When** người dùng lưu giao dịch, **Then** hệ thống từ chối, hiển thị lỗi rõ
   ràng và không thay đổi số dư của bất kỳ ví nào.

---

### User Story 4 - Tra cứu và thống kê cơ bản (Priority: P4)

Người dùng tìm lại các giao dịch đã ghi bằng từ khóa, lọc theo khoảng thời gian,
danh mục và ví. Người dùng xem tổng thu, tổng chi, chênh lệch thu chi và tổng số
dư của các ví để hiểu tình hình tài chính hiện tại.

**Why this priority**: Tra cứu và thống kê giúp dữ liệu đã ghi trở nên hữu ích.
Chức năng này phụ thuộc vào giao dịch nhưng có thể được kiểm thử độc lập với dữ
liệu giao dịch đã có.

**Independent Test**: Với bộ giao dịch mẫu đã tồn tại, có thể kiểm thử độc lập
bằng cách tìm theo từ khóa, áp dụng từng bộ lọc và kiểm tra danh sách kết quả
cùng các con số tổng thu, tổng chi, chênh lệch và tổng số dư ví.

**Acceptance Scenarios**:

1. **Given** có giao dịch với ghi chú "ăn trưa", danh mục "Ăn uống" và ví "Tiền
   mặt", **When** người dùng tìm từ khóa "ăn", **Then** kết quả chứa các giao
   dịch khớp với ghi chú, tên danh mục hoặc tên ví, không phân biệt chữ hoa/chữ
   thường.
2. **Given** có giao dịch trong nhiều ngày, **When** người dùng lọc từ ngày
   2026-12-01 đến 2026-12-31, **Then** kết quả chỉ gồm các giao dịch có ngày
   trong khoảng đó, bao gồm cả hai ngày đầu và cuối.
3. **Given** có giao dịch ở nhiều danh mục và ví, **When** người dùng kết hợp
   bộ lọc danh mục, ví và khoảng thời gian, **Then** kết quả chỉ gồm giao dịch
   thỏa tất cả điều kiện đã chọn.
4. **Given** một tập giao dịch đã lọc, **When** người dùng xem thống kê, **Then**
   tổng thu bằng tổng các khoản Thu, tổng chi bằng tổng các khoản Chi, chênh lệch
   bằng tổng thu trừ tổng chi, và tổng số dư bằng tổng số dư hiện tại của tất cả ví.
5. **Given** không có giao dịch nào khớp bộ lọc, **When** người dùng xem kết quả,
   **Then** hệ thống hiển thị danh sách rỗng kèm thông báo không có kết quả và
   các tổng bằng 0, không gây lỗi.

### Edge Cases

- Số tiền giao dịch bằng 0, âm hoặc không phải số phải bị từ chối và không làm
  thay đổi số dư ví.
- Số dư ban đầu âm hoặc không hợp lệ phải bị từ chối khi tạo hoặc sửa ví.
- Tên ví trùng với ví đã có (không phân biệt chữ hoa/chữ thường) phải bị từ chối.
- Tên danh mục trùng trong cùng một loại Thu hoặc Chi phải bị từ chối; cùng tên
  nhưng khác loại được phép.
- Xóa ví hoặc danh mục đang được giao dịch sử dụng phải bị chặn để bảo toàn dữ
  liệu và số dư.
- Sửa giao dịch sang ví khác hoặc đổi loại Thu/Chi phải hoàn tác ảnh hưởng cũ và
  áp dụng ảnh hưởng mới đúng một lần.
- Nếu một thao tác thêm, sửa hoặc xóa giao dịch thất bại giữa chừng, không được
  để giao dịch và số dư ví rơi vào trạng thái không nhất quán.
- Khoảng thời gian lọc có ngày bắt đầu sau ngày kết thúc phải bị từ chối với
  thông báo rõ ràng.
- Từ khóa chỉ gồm khoảng trắng được coi như không có từ khóa và trả về danh sách
  theo bộ lọc còn lại.
- Số dư ví được phép âm khi tổng chi vượt số dư; hệ thống vẫn hiển thị đúng số âm
  thay vì chặn giao dịch.
- Ngày giao dịch không hợp lệ hoặc nằm sau ngày hiện tại phải bị từ chối.
- Dữ liệu phải được giữ nguyên khi người dùng đóng và mở lại hệ thống.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Hệ thống MUST cho phép người dùng tạo ví với tên ví, loại ví và số
  dư ban đầu.
- **FR-002**: Hệ thống MUST hiển thị số dư hiện tại của từng ví, được xác định
  bằng số dư ban đầu cộng tổng khoản Thu trừ tổng khoản Chi của ví đó.
- **FR-003**: Hệ thống MUST đảm bảo tên ví là duy nhất, không phân biệt chữ hoa
  và chữ thường.
- **FR-004**: Hệ thống MUST cho phép sửa tên, loại ví và số dư ban đầu; khi số dư
  ban đầu thay đổi, số dư hiện tại MUST thay đổi theo đúng chênh lệch.
- **FR-005**: Hệ thống MUST chỉ cho phép xóa ví khi ví không có giao dịch nào;
  nếu ví đang được sử dụng, hệ thống MUST từ chối và giải thích lý do.
- **FR-006**: Hệ thống MUST cung cấp danh sách loại ví cố định gồm Tiền mặt, Tài
  khoản ngân hàng, Ví điện tử và Khác để người dùng lựa chọn.
- **FR-007**: Hệ thống MUST cho phép người dùng tạo danh mục với tên, loại Thu
  hoặc Chi, biểu tượng và màu sắc.
- **FR-008**: Hệ thống MUST đảm bảo tên danh mục là duy nhất trong cùng một loại
  Thu hoặc Chi, không phân biệt chữ hoa và chữ thường.
- **FR-009**: Hệ thống MUST cho phép sửa tên, biểu tượng và màu sắc của danh mục;
  hệ thống MUST từ chối đổi loại danh mục nếu danh mục đang được giao dịch sử
  dụng.
- **FR-010**: Hệ thống MUST chỉ cho phép xóa danh mục khi danh mục không được
  giao dịch nào sử dụng; nếu đang được sử dụng, hệ thống MUST từ chối và giải
  thích lý do.
- **FR-011**: Hệ thống MUST cho phép người dùng thêm giao dịch với số tiền, loại
  Thu hoặc Chi, danh mục, ví thực hiện, ngày giao dịch và ghi chú.
- **FR-012**: Hệ thống MUST yêu cầu số tiền giao dịch là số dương, lớn hơn 0 và
  có tối đa hai chữ số thập phân.
- **FR-013**: Hệ thống MUST yêu cầu loại của danh mục khớp với loại giao dịch
  (danh mục Thu cho giao dịch Thu, danh mục Chi cho giao dịch Chi).
- **FR-014**: Hệ thống MUST yêu cầu ví và danh mục được chọn phải tồn tại tại
  thời điểm lưu giao dịch.
- **FR-015**: Hệ thống MUST cập nhật số dư hiện tại của ví ngay khi thêm giao
  dịch: khoản Thu làm tăng số dư, khoản Chi làm giảm số dư.
- **FR-016**: Hệ thống MUST xử lý đúng việc sửa giao dịch khi số tiền, loại giao
  dịch hoặc ví thay đổi: hoàn tác ảnh hưởng cũ trên ví cũ và áp dụng ảnh hưởng
  mới trên ví mới, mỗi ảnh hưởng đúng một lần.
- **FR-017**: Hệ thống MUST hoàn tác đúng ảnh hưởng lên số dư ví khi xóa giao dịch.
- **FR-018**: Hệ thống MUST đảm bảo mỗi thao tác thêm, sửa hoặc xóa giao dịch là
  một đơn vị nhất quán: hoặc giao dịch và số dư ví cùng được cập nhật, hoặc
  không thay đổi gì.
- **FR-019**: Hệ thống MUST hiển thị danh sách giao dịch theo thứ tự ngày giao
  dịch mới nhất trước, với giao dịch cùng ngày sắp xếp theo lần ghi nhận gần nhất.
- **FR-020**: Hệ thống MUST cho phép tìm giao dịch theo từ khóa, so khớp một phần
  và không phân biệt chữ hoa/chữ thường với ghi chú, tên danh mục hoặc tên ví.
- **FR-021**: Hệ thống MUST cho phép lọc giao dịch theo khoảng thời gian (bao gồm
  ngày bắt đầu và ngày kết thúc), theo danh mục và theo ví; các bộ lọc MUST có
  thể kết hợp với nhau.
- **FR-022**: Hệ thống MUST hiển thị tổng thu, tổng chi và chênh lệch thu chi của
  tập giao dịch sau khi áp dụng từ khóa và bộ lọc.
- **FR-023**: Hệ thống MUST hiển thị tổng số dư hiện tại của tất cả ví.
- **FR-024**: Hệ thống MUST từ chối dữ liệu không hợp lệ với thông báo rõ ràng
  và MUST không thay đổi dữ liệu hoặc số dư khi việc lưu thất bại.
- **FR-025**: Hệ thống MUST lưu bền vững ví, danh mục và giao dịch để dữ liệu
  còn nguyên sau khi người dùng đóng và mở lại hệ thống.
- **FR-026**: Hệ thống MUST hiển thị trạng thái rỗng phù hợp khi chưa có ví,
  chưa có danh mục, chưa có giao dịch hoặc không có kết quả tìm kiếm/lọc.

### Key Entities *(include if feature involves data)*

- **Ví (Wallet)**: Nguồn tiền cá nhân. Thuộc tính chính gồm tên ví, loại ví, số
  dư ban đầu và số dư hiện tại. Số dư hiện tại là giá trị được xác định từ số dư
  ban đầu và các giao dịch của ví, không phải giá trị người dùng tự nhập tùy ý.
- **Danh mục (Category)**: Cách phân loại giao dịch. Thuộc tính chính gồm tên,
  loại Thu hoặc Chi, biểu tượng và màu sắc. Một danh mục chỉ thuộc một loại.
- **Giao dịch (Transaction)**: Một khoản thu hoặc chi đã xảy ra. Thuộc tính
  chính gồm số tiền, loại Thu/Chi, danh mục, ví thực hiện, ngày giao dịch và ghi
  chú. Mỗi giao dịch thuộc đúng một ví và một danh mục.
- **Tổng hợp tài chính (Financial Summary)**: Giá trị tính toán từ tập giao dịch
  và danh sách ví, gồm tổng thu, tổng chi, chênh lệch thu chi và tổng số dư ví.
  Đây là dữ liệu dẫn xuất, không phải bản ghi người dùng chỉnh sửa trực tiếp.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Ít nhất 95% người dùng mới có thể tạo ví đầu tiên, tạo danh mục
  đầu tiên và ghi giao dịch đầu tiên trong vòng 3 phút mà không cần trợ giúp.
- **SC-002**: 100% thao tác thêm, sửa hoặc xóa giao dịch trong bộ kiểm thử cập
  nhật đúng số dư của tất cả ví liên quan ngay khi thao tác hoàn tất, không cần
  tải lại trang.
- **SC-003**: 100% trường hợp dữ liệu không hợp lệ trong bộ kiểm thử bị từ chối
  với thông báo rõ ràng và không để lại giao dịch hoặc số dư sai lệch.
- **SC-004**: Ít nhất 95% lượt tìm kiếm hoặc lọc trên tập 10.000 giao dịch trả
  kết quả trong vòng 2 giây.
- **SC-005**: 100% bộ dữ liệu kiểm thử cho kết quả tổng thu, tổng chi, chênh
  lệch và tổng số dư ví khớp với phép tính độc lập do người kiểm thử thực hiện.
- **SC-006**: Ít nhất 90% người dùng tìm được giao dịch mong muốn hoặc áp dụng
  bộ lọc mong muốn trong vòng 1 phút ở lần thử đầu tiên.
- **SC-007**: 100% ví, danh mục và giao dịch đã lưu vẫn còn nguyên sau khi người
  dùng đóng và mở lại hệ thống.

## Assumptions

- Hệ thống phục vụ một người dùng cá nhân; đăng nhập, phân quyền và chia sẻ dữ
  liệu giữa nhiều người dùng nằm ngoài phạm vi phiên bản này.
- Phiên bản này sử dụng một đơn vị tiền tệ duy nhất là VND, hỗ trợ tối đa hai
  chữ số thập phân cho số tiền.
- Loại ví được chọn từ danh sách cố định gồm Tiền mặt, Tài khoản ngân hàng, Ví
  điện tử và Khác.
- Số dư ban đầu phải lớn hơn hoặc bằng 0; số dư hiện tại được phép âm nếu tổng
  chi vượt số dư, và hệ thống hiển thị số âm thay vì chặn giao dịch.
- Ngày giao dịch là ngày theo lịch địa phương của người dùng, không bao gồm giờ;
  ngày sau ngày hiện tại không được chấp nhận.
- Khi ví hoặc danh mục đang được sử dụng, hệ thống chặn xóa thay vì tự động
  chuyển giao dịch sang ví/danh mục khác.
- Tìm kiếm từ khóa là so khớp một phần, không phân biệt chữ hoa/chữ thường, trên
  ghi chú, tên danh mục và tên ví.
- Tổng số dư tổng hợp là tổng số dư hiện tại của tất cả ví; tổng thu, tổng chi và
  chênh lệch thu chi phản ánh tập giao dịch sau khi áp dụng bộ lọc hiện tại.
- Các chức năng chuyển tiền giữa các ví, ngân sách, giao dịch định kỳ, nhập/xuất
  dữ liệu, đa tiền tệ và nhập liệu bằng AI nằm ngoài phạm vi phiên bản này.
