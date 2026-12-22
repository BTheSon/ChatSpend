<!--
Sync Impact Report
==================
Version change: (unratified template scaffold) → 1.0.0
Bump rationale: Initial ratification of the project constitution (MAJOR-equivalent
first adoption of project-specific governance).

Modified principles:
- Template principle slot 1 → I. RESTful API & Kiểm tra dữ liệu đầu vào (NON-NEGOTIABLE)
- Template principle slot 2 → II. Kiến trúc Backend ba lớp rõ ràng (NON-NEGOTIABLE)
- Template principle slot 3 → III. Thao tác dữ liệu bằng AI qua Service nghiệp vụ (NON-NEGOTIABLE)
- Template principle slot 4 → IV. Code rõ ràng, dễ đọc và giải trình
- Template principle slot 5 → (removed; not needed)

Added sections:
- Technology & Architecture Constraints
- Development Workflow & Compliance
- Governance rules

Removed sections:
- None (only unfilled template placeholders were replaced)

Deferred TODOs:
- None
-->

# ChatSpend Constitution

## Core Principles

### I. RESTful API & Kiểm tra dữ liệu đầu vào (NON-NEGOTIABLE)

Mọi tương tác dữ liệu giữa Frontend và Backend PHẢI đi qua RESTful API với
định dạng JSON thống nhất. Mỗi endpoint PHẢI validate dữ liệu đầu vào (body,
query, route params) ở phía Backend trước khi gọi lớp nghiệp vụ; dữ liệu không
hợp lệ PHẢI bị từ chối với mã lỗi HTTP 4xx và response JSON có cấu trúc lỗi
nhất quán. Frontend KHÔNG ĐƯỢC truy cập trực tiếp cơ sở dữ liệu và KHÔNG ĐƯỢC
phụ thuộc vào hành vi không được khai báo trong API contract.

Lý do: Đảm bảo một hợp đồng dữ liệu duy nhất, giảm lỗi tích hợp và bảo vệ
Backend trước dữ liệu đầu vào không tin cậy.

### II. Kiến trúc Backend ba lớp rõ ràng (NON-NEGOTIABLE)

Backend PHẢI tách biệt rõ ba lớp:

- **Routes**: chỉ khai báo định tuyến, gắn middleware validate và chuyển tiếp
  request tới Controller. Routes KHÔNG chứa logic nghiệp vụ và KHÔNG truy vấn
  cơ sở dữ liệu.
- **Controllers**: chỉ xử lý HTTP (đọc request, gọi Service, trả JSON và HTTP
  status). Controllers KHÔNG chứa logic nghiệp vụ và KHÔNG truy vấn trực tiếp
  PostgreSQL.
- **Services**: nơi chứa logic nghiệp vụ và thực hiện truy vấn cơ sở dữ liệu.
  Mọi thao tác thêm/sửa/xóa dữ liệu PHẢI đi qua Service tương ứng.

Lý do: Phân tách trách nhiệm giúp code dễ đọc, dễ kiểm thử, dễ giải trình và
tránh logic bị phân tán hoặc vượt quyền kiểm soát.

### III. Thao tác dữ liệu bằng AI qua Service nghiệp vụ (NON-NEGOTIABLE)

Mọi tác vụ AI thao tác lên dữ liệu người dùng (thêm/sửa/xóa giao dịch) PHẢI
gọi qua lớp Service nghiệp vụ chuẩn của hệ thống. AI KHÔNG ĐƯỢC tự chạy lệnh
SQL ghi/xóa trực tiếp vào PostgreSQL và KHÔNG ĐƯỢC cấp kênh thực thi SQL ghi
trực tiếp. Service được gọi PHẢI thực hiện đầy đủ validate, kiểm tra quyền sở
hữu dữ liệu, ràng buộc nghiệp vụ và transaction khi cần thiết.

Lý do: Dữ liệu người dùng chỉ được thay đổi qua một đường đi đã kiểm soát, có
validate và có thể kiểm toán; tránh AI ghi/xóa sai hoặc bỏ qua quy tắc nghiệp vụ.

### IV. Code rõ ràng, dễ đọc và giải trình

Code PHẢI viết rõ ràng, ưu tiên cấu trúc đơn giản, dễ đọc hiểu để phục vụ giải
trình đồ án. Các hàm quan trọng (validate, nghiệp vụ, truy vấn dữ liệu, luồng
xử lý AI) PHẢI có comment giải thích luồng xử lý và lý do của quyết định quan
trọng. Comment PHẢI mô tả luồng/lý do, không lặp lại điều code đã hiển nhiên.
Giải pháp PHẢI tránh trừu tượng hóa hoặc tối ưu hóa không cần thiết làm giảm
khả năng giải trình.

Lý do: Đồ án cần dễ theo dõi, dễ bảo trì và dễ trả lời các câu hỏi về luồng
xử lý trước hội đồng.

## Technology & Architecture Constraints

- Dự án sử dụng kiến trúc Monorepo gồm hai thư mục: `frontend` và `backend`.
- Frontend: ReactJS, TypeScript, Vite.
- Backend: Node.js, ExpressJS, TypeScript, PostgreSQL.
- Mọi giao tiếp dữ liệu Frontend–Backend PHẢI là RESTful API JSON có validate
  đầu vào theo Nguyên tắc I.
- Kiến trúc Backend PHẢI tuân thủ mô hình Routes → Controllers → Services
  theo Nguyên tắc II.
- Mọi thao tác ghi/xóa dữ liệu người dùng do AI thực hiện PHẢI đi qua Service
  nghiệp vụ theo Nguyên tắc III.

## Development Workflow & Compliance

- Mọi spec, plan và task PHẢI kiểm tra mức độ tuân thủ bốn nguyên tắc cốt lõi
  trước khi triển khai.
- Mọi thay đổi code PHẢI được review theo checklist: hợp đồng REST JSON có
  validate đầu vào; Routes/Controllers/Services đúng trách nhiệm; thao tác dữ
  liệu của AI đi qua Service; code có comment giải thích luồng xử lý ở các hàm
  quan trọng.
- Vi phạm nguyên tắc NON-NEGOTIABLE PHẢI được sửa trước khi merge; nếu cần thay
  đổi nguyên tắc, PHẢI thực hiện quy trình sửa đổi Hiến pháp.
- Khi có xung đột giữa tài liệu hoặc thói quen cũ với Hiến pháp, Hiến pháp
  được ưu tiên áp dụng.

## Governance

- Hiến pháp này có hiệu lực cao nhất đối với các quy ước phát triển của dự án.
- Sửa đổi Hiến pháp PHẢI được ghi rõ lý do, nội dung thay đổi và tác động; chỉ
  có hiệu lực sau khi được chủ dự án phê duyệt và cập nhật tài liệu này.
- Phiên bản Hiến pháp tuân theo Semantic Versioning:
  - **MAJOR**: xóa hoặc định nghĩa lại nguyên tắc/quy định theo hướng không
    tương thích ngược.
  - **MINOR**: thêm nguyên tắc/mục mới hoặc mở rộng hướng dẫn đáng kể.
  - **PATCH**: làm rõ câu chữ, sửa lỗi chính tả, tinh chỉnh không thay đổi ý
    nghĩa.
- Mọi đợt review và thay đổi PHẢI xác minh tuân thủ Hiến pháp; hành vi không
  tuân thủ PHẢI được sửa hoặc biện luận rõ ràng và được phê duyệt trước khi
  hoàn tất.

**Version**: 1.0.0 | **Ratified**: 2026-12-22 | **Last Amended**: 2026-12-22
