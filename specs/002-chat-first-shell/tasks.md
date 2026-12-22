# Tasks: Giao diện Chat-First và vỏ khung trò chuyện

**Input**: Design documents from `specs/002-chat-first-shell/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/ui-contract.md](./contracts/ui-contract.md), [quickstart.md](./quickstart.md)

**Tests**: Included because `plan.md` Testing Strategy requires automated frontend tests for routing, chat shell, sidebar, modal and 001 regression. Tests in each user-story phase MUST be written first and fail before implementation.

**Organization**: Tasks are grouped by user story so each story can be implemented, tested, and demonstrated independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: Which user story this task belongs to (`US1`, `US2`, `US3`, `US4`)
- Include exact file paths in descriptions
- **Scope**: Only files under `frontend/` may change for implementation; `backend/`, PostgreSQL schema and API contracts remain untouched.

## Path Conventions

- **Web app**: `frontend/src/`, `frontend/tests/`
- **Feature docs**: `specs/002-chat-first-shell/`
- All commands run from the repository root unless a task says otherwise; frontend npm commands run in `frontend/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm the existing frontend baseline and toolchain before refactoring; no backend or dependency changes.

- [X] T001 [P] Run baseline frontend tests and typecheck defined in `frontend/package.json` (`npm test`, `npm run typecheck`) and review expected regression coverage in `frontend/tests/wallets.test.tsx`, `frontend/tests/categories.test.tsx`, `frontend/tests/transactions.test.tsx`, `frontend/tests/statistics.test.tsx`; inspect `frontend/src/` to confirm no floating AI button exists before refactor.
- [X] T002 [P] Confirm unchanged toolchain and scope boundary by reviewing `frontend/package.json`, `frontend/vite.config.ts`, `frontend/vitest.config.ts`; do not add dependencies and do not modify any file under `backend/`.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared shell, contexts, and test harness required before user-story work.

**CRITICAL**: No user story work can begin until this phase is complete.

- [X] T003 [P] Extend `frontend/tests/test-utils.tsx` with a reusable full-app render helper (MemoryRouter with initial route plus App/providers) while preserving existing `renderWithRouter`, `installFetchMock`, `apiOk`, `apiList`, and `apiError` helpers for current tests.
- [X] T004 [P] Create `frontend/src/context/ChatSessionContext.tsx` with memory-only session state and actions (`sendPrompt`, `startNewSession`), implementing `data-model.md` `Chat Message.id`, `Chat Message.role`, `Chat Message.content`, `Chat Message.createdAt`, `Chat Session State.messages`, and `Chat Session State.isActive`; keep default context values safe for standalone page tests and perform no persistence or network calls.
- [X] T005 [P] Create `frontend/src/context/FinanceRefreshContext.tsx` exposing `revision` and `notifyFinanceChanged()` with a safe default provider value so standalone page tests keep working; increment `revision` after a successful modal transaction.
- [X] T006 [P] Create `frontend/src/components/layout/AppSidebar.tsx` as an accessible sidebar shell with brand block and collapse/expand control driven by `collapsed`/`onToggleCollapse` props, using `data-model.md` `Trạng thái giao diện Sidebar.collapsed` and accessible labels/titles from `contracts/ui-contract.md`.
- [X] T007 Refactor `frontend/src/components/layout/AppLayout.tsx` into the shared shell that owns the `Trạng thái giao diện Sidebar.collapsed` state (default `false`, preserved across child route changes), renders `AppSidebar` and `<main><Outlet /></main>`, and applies a layout class distinguishing chat from manage areas.

**Checkpoint**: Foundation ready; user stories can begin in priority order.

---

## Phase 3: User Story 1 - Trò chuyện là trải nghiệm mặc định (Priority: P1) MVP

**Goal**: Route `/` mở khung chat toàn màn hình trong shell có sidebar, có trạng thái trống, gửi prompt tạo phản hồi cục bộ “AI chưa kết nối”, không gọi mạng và không còn nút AI nổi.

**Independent Test**: Mở `/`, kiểm tra bố cục chat + sidebar, gửi prompt hợp lệ và rỗng, kiểm tra tin nhắn/phản hồi cục bộ, thứ tự, tự cuộn và xác nhận không có lời gọi `fetch`.

### Tests for User Story 1

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation.**

- [X] T008 [P] [US1] Add `frontend/tests/chat-workspace.test.tsx` covering `/` rendering `ChatWorkspacePage` with sidebar shell and no floating AI button, empty state, valid prompt appending user message plus local “AI chưa kết nối” assistant response with zero `fetch` calls, whitespace-only prompt rejection, Enter send and Shift+Enter newline, IME composition guard, message ordering, multiline/long content, and auto-scroll to latest message.

### Implementation for User Story 1

- [X] T009 [P] [US1] Create `frontend/src/pages/ChatWorkspacePage.tsx` with minimal header, centered empty state, scrollable message list, and bottom composer; render `data-model.md` `Chat Message.role`, `Chat Message.content`, and `Chat Message.createdAt` from `ChatSessionContext`, trim prompts, handle Enter/Shift+Enter and IME composition, clear input after send, auto-scroll, preserve multiline content, and make no API/AI/financial calls.
- [X] T010 [US1] Update `frontend/src/App.tsx` to wrap the route tree with `ChatSessionProvider` and `FinanceRefreshProvider`, render `/` as `ChatWorkspacePage` inside `AppLayout`, and redirect unmatched `*` paths to `/` with `replace`.
- [X] T011 [P] [US1] Extend `frontend/src/styles/global.css` with full-height shell/chat styles (flex column conversation area, scrollable message list, bottom composer, empty state, wrapped message bubbles, responsive behavior) and ensure no floating circular AI button styles or markup exist in `frontend/src/`.

**Checkpoint**: User Story 1 is fully functional and testable independently; this is the MVP.

---

## Phase 4: User Story 2 - Sidebar thu gọn được và điều hướng quản lý thủ công (Priority: P2)

**Goal**: Sidebar thu gọn/mở rộng được, có “+ Phiên mới” tạo phiên trống ngay lập tức, khu vực lịch sử phiên placeholder, menu “Quản lý thủ công” dẫn tới `/manage/*`, và các trang `/manage/*` có link “← Quay lại Chat”.

**Independent Test**: Thu gọn/mở rộng sidebar trên chat và trang quản lý; nhấn “+ Phiên mới” khi có tin nhắn; chọn bốn mục quản lý; mở trực tiếp các `/manage/*`; kiểm tra active state, link quay lại chat và redirect `/manage` → `/manage/dashboard`.

### Tests for User Story 2

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation.**

- [X] T012 [P] [US2] Add `frontend/tests/app-sidebar.test.tsx` covering collapse/expand on chat and manage screens with an always-available expand control, collapsed state preserved across navigation, “+ Phiên mới” resetting conversation immediately without a confirmation dialog or financial data change, navigation to `/` from a manage screen, clearly labeled empty/placeholder session history, and four “Quản lý thủ công” links with active state.
- [X] T013 [P] [US2] Add `frontend/tests/routing.test.tsx` covering `/manage` redirecting to `/manage/dashboard`, direct/reload rendering of `/manage/dashboard`, `/manage/transactions`, `/manage/accounts`, `/manage/categories` inside the shell with active nav item and “← Quay lại Chat” link, back-link navigation to `/`, and unknown or legacy paths redirecting to `/`.

### Implementation for User Story 2

- [X] T014 [US2] Extend `frontend/src/components/layout/AppSidebar.tsx` with “+ Phiên mới” (clear `Chat Session State.messages` via `startNewSession`, no confirmation, navigate to `/` when outside it), session history placeholder/empty state per `data-model.md` `Trạng thái giao diện Sidebar.historyPlaceholder`, and “Quản lý thủ công” `NavLink` menu for Tổng quan (`/manage/dashboard`), Giao dịch (`/manage/transactions`), Ví tiền (`/manage/accounts`), và Danh mục (`/manage/categories`).
- [X] T015 [US2] Update `frontend/src/App.tsx` to add `/manage` as a `replace` redirect to `/manage/dashboard` and register `/manage/dashboard` → `StatisticsPage`, `/manage/transactions` → `TransactionsPage`, `/manage/accounts` → `WalletsPage`, `/manage/categories` → `CategoriesPage`; keep `/` and `*` behavior from US1.
- [X] T016 [US2] Update `frontend/src/components/layout/AppLayout.tsx` to detect the `/manage/*` area with `useLocation`, render a manage top bar containing `<Link to="/">← Quay lại Chat</Link>` only there, and apply full-height chat layout versus scrollable manage layout while keeping sidebar collapse state across route changes.
- [X] T017 [P] [US2] Extend `frontend/src/styles/global.css` with collapsed sidebar rail/icon-only styles, active management nav styling, manage top bar and back-link styles, and responsive behavior ensuring the sidebar can always be expanded and never permanently obscures main content.

**Checkpoint**: User Stories 1 and 2 work independently and together.

---

## Phase 5: User Story 3 - Nhập giao dịch nhanh bằng modal "+ Nhập thủ công" (Priority: P3)

**Goal**: Nút “+ Nhập thủ công” trên sidebar mở modal tái sử dụng `TransactionForm`, tạo giao dịch qua API hiện có, đóng modal và phản hồi thành công; lỗi giữ modal mở; hủy/đóng không đổi dữ liệu hay reset chat; các trang quản lý tự làm mới.

**Independent Test**: Mở modal từ chat và trang quản lý, tải ví/danh mục, tạo giao dịch hợp lệ, kiểm tra `POST /transactions`, đóng modal, thông báo thành công và dữ liệu trang làm mới; thử lỗi validate/API; thử hủy/Escape/backdrop.

### Tests for User Story 3

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation.**

- [X] T018 [P] [US3] Add `frontend/tests/manual-transaction-modal.test.tsx` covering opening the modal from sidebar on chat and manage screens, `GET /wallets` and `GET /categories` loading with loading/error states, rendering `TransactionForm` fields, valid submission calling `POST /transactions` then closing modal with success status and refresh signal, Zod/API validation errors keeping modal open with `role="alert"`, and cancel/X/Escape/backdrop closing without writes or chat reset.

### Implementation for User Story 3

- [X] T019 [P] [US3] Create `frontend/src/components/ui/Modal.tsx` as an accessible dialog with `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, Escape/backdrop close disabled while submitting, background scroll lock, and focus restoration on close.
- [X] T020 [US3] Create `frontend/src/features/transactions/ManualTransactionModal.tsx` reusing `frontend/src/features/transactions/TransactionForm.tsx` with `initialValue={null}` and existing API helpers (`listWallets`, `listCategories`, `createTransaction`); implement `data-model.md` `Trạng thái Modal nhập thủ công.isOpen`, `Trạng thái Modal nhập thủ công.loading`, `Trạng thái Modal nhập thủ công.wallets`, `Trạng thái Modal nhập thủ công.categories`, `Trạng thái Modal nhập thủ công.submitting`, `Trạng thái Modal nhập thủ công.error`, and `Trạng thái Modal nhập thủ công.successMessage`, notify `FinanceRefreshContext` on success, keep modal open on errors, and perform no writes or chat reset on close/cancel.
- [X] T021 [US3] Integrate “+ Nhập thủ công” into `frontend/src/components/layout/AppSidebar.tsx` as an always-available accessible button across chat/manage screens and collapsed state, wire `Trạng thái Modal nhập thủ công.isOpen`, render `ManualTransactionModal`, and display `Trạng thái Modal nhập thủ công.successMessage` as a `role="status"` notice after closing.
- [X] T022 [P] [US3] Wire `FinanceRefreshContext` `revision` into the wallet loading effect of `frontend/src/pages/WalletsPage.tsx` so current balances refresh immediately after modal transaction creation while preserving existing CRUD behavior.
- [X] T023 [P] [US3] Wire `FinanceRefreshContext` `revision` into the category loading effect of `frontend/src/pages/CategoriesPage.tsx` so management data refreshes after modal transaction creation while preserving type filtering and CRUD behavior.
- [X] T024 [P] [US3] Wire `FinanceRefreshContext` `revision` into the transaction loading effect of `frontend/src/pages/TransactionsPage.tsx` so the current list refreshes after modal transaction creation while preserving active filters, pagination, and CRUD behavior.
- [X] T025 [P] [US3] Wire `FinanceRefreshContext` `revision` into the statistics/reference loading effects of `frontend/src/pages/StatisticsPage.tsx` so summary totals and wallet balances refresh after modal transaction creation while preserving active filters.
- [X] T026 [P] [US3] Extend `frontend/src/styles/global.css` with modal overlay/dialog styles (scrollable dialog content for long forms, responsive sizing, status/alert presentation) consistent with existing design tokens.

**Checkpoint**: User Stories 1, 2, and 3 work independently and together.

---

## Phase 6: User Story 4 - Bảo toàn đầy đủ chức năng quản lý của đợt 001 dưới `/manage/*` (Priority: P4)

**Goal**: Toàn bộ CRUD ví, danh mục, giao dịch, tìm kiếm/lọc, thống kê, cập nhật số dư và thông báo lỗi/trạng thái rỗng của đợt 001 hoạt động đầy đủ dưới `/manage/*`.

**Independent Test**: Chạy lại các luồng kiểm thử đợt 001 qua các route `/manage/*`; kiểm tra dữ liệu còn nguyên sau tải lại và không có thay đổi backend/database.

### Tests for User Story 4

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation.**

- [X] T027 [P] [US4] Add route-level regression tests in `frontend/tests/manage-regression.test.tsx` rendering the four `/manage/*` routes through `App` with mocked REST API to verify primary CRUD API calls, derived wallet balance display, transaction search/filter/pagination, statistics summary, empty/error states, and persistence via stubbed API responses; keep existing `frontend/tests/wallets.test.tsx`, `frontend/tests/categories.test.tsx`, `frontend/tests/transactions.test.tsx`, and `frontend/tests/statistics.test.tsx` intact as regression coverage.

### Implementation for User Story 4

- [X] T028 [US4] Audit `frontend/src/pages/WalletsPage.tsx`, `frontend/src/pages/CategoriesPage.tsx`, `frontend/src/pages/TransactionsPage.tsx`, and `frontend/src/pages/StatisticsPage.tsx` for hardcoded legacy routes or assumptions broken by the new shell; update only route-dependent UI references while preserving all CRUD/statistics logic, validation/error messages, and REST payload behavior documented in `data-model.md` section 3 and `contracts/ui-contract.md`.
- [X] T029 [P] [US4] Ensure manage pages render cleanly inside the shared shell by tightening manage content spacing/scrolling in `frontend/src/styles/global.css` if needed, without altering any page component logic or existing card/form/filter styles.

**Checkpoint**: All four user stories are independently functional and the 001 management features are preserved under `/manage/*`.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Accessibility, verification, quickstart validation, and scope/constitution audit across stories.

- [X] T030 [P] Audit and polish keyboard/focus/ARIA behavior across `frontend/src/components/layout/AppSidebar.tsx`, `frontend/src/components/layout/AppLayout.tsx`, `frontend/src/pages/ChatWorkspacePage.tsx`, and `frontend/src/components/ui/Modal.tsx`, including Vietnamese accessible names, collapsed sidebar labels/titles, modal focus restoration, `role="status"` success notices, and `role="alert"` error regions.
- [X] T031 [P] Run full frontend verification from `frontend/` using scripts in `frontend/package.json` (`npm test`, `npm run typecheck`, `npm run build`), and fix any failures only within `frontend/`.
- [X] T032 [P] Run the manual validation scenarios in `specs/002-chat-first-shell/quickstart.md` against `frontend/` (with the existing backend from `specs/001-core-finance-management/quickstart.md`) covering `/`, sidebar, `/manage/*` direct reload, modal success/error/cancel, 001 CRUD regression, and narrow viewport behavior; fix any frontend-only discrepancies found.
- [X] T033 [P] Perform final scope and constitution audit of `frontend/` changes against `specs/002-chat-first-shell/plan.md` and `.specify/memory/constitution.md`: confirm no `backend/` or PostgreSQL changes, no new dependencies in `frontend/package.json`, no AI/network calls from chat, explanatory comments on important new functions in `frontend/src/context/ChatSessionContext.tsx`, `frontend/src/features/transactions/ManualTransactionModal.tsx`, and `frontend/src/components/ui/Modal.tsx`, and no leftover floating AI button or legacy route references.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately.
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories.
- **User Story 1 (Phase 3, P1)**: Depends on Foundational; delivers the default chat shell (MVP).
- **User Story 2 (Phase 4, P2)**: Depends on Foundational and US1 routes/context (`ChatWorkspacePage`, `/` route) to integrate the sidebar menu and manage routes.
- **User Story 3 (Phase 5, P3)**: Depends on Foundational, US1 providers, and US2 sidebar integration point for the manual-entry button/modal; modal components themselves can be built after Foundational.
- **User Story 4 (Phase 6, P4)**: Depends on US1, US2, and US3 to verify preserved management behavior under the complete shell and live-refresh wiring.
- **Polish (Phase 7)**: Depends on all desired user stories being complete.

### User Story Dependencies

- **US1 (P1)**: Independent after Foundational; no dependency on later stories.
- **US2 (P2)**: Integrates with US1 chat/session state but remains independently testable through sidebar and routing tests.
- **US3 (P3)**: Integrates with US1/US2 sidebar and pages, but modal behavior can be tested independently with mocked API responses.
- **US4 (P4)**: Preservation/regression story; relies on route/shell changes from US1–US3 and existing 001 pages/API clients.

### Within Each User Story

- Tests (if included) MUST be written and FAIL before implementation.
- Contexts/components/routes before integration with sidebar/pages.
- Core implementation before page-refresh and regression validation.
- Complete a story checkpoint before moving to the next priority unless working in parallel where dependencies allow.

### Parallel Opportunities

- Setup: `T001` and `T002` can run in parallel.
- Foundational: `T003`, `T004`, `T005`, and `T006` can run in parallel; `T007` depends on `T006`.
- US1: `T008` (tests), `T009` (chat page), and `T011` (chat styles) can start in parallel after Foundational; `T010` depends on `T009`.
- US2: `T012` and `T013` tests can run in parallel; `T014`, `T015`, and `T017` can start after Foundational/US1; `T016` depends on `T014`/`T015`.
- US3: `T018` tests, `T019` modal component, `T026` modal styles, and `T022`–`T025` page refresh tasks can run in parallel where files differ; `T020` depends on `T019`; `T021` depends on `T020`; page refresh tasks depend on `FinanceRefreshContext` and successful modal wiring.
- US4: `T027` regression tests and `T029` manage styles can run in parallel; `T028` page audit depends on route/shell/refresh tasks.
- Polish: `T030`, `T032`, and `T033` can run in parallel; `T031` verification should run after implementation tasks and can be repeated after fixes.

---

## Parallel Example: User Story 1

```bash
# After Foundational (T003–T007):
Task: "Add chat workspace tests in frontend/tests/chat-workspace.test.tsx"
Task: "Create ChatWorkspacePage in frontend/src/pages/ChatWorkspacePage.tsx"
Task: "Extend chat and shell styles in frontend/src/styles/global.css"
```

## Parallel Example: User Story 2

```bash
# After Foundational/US1:
Task: "Add sidebar tests in frontend/tests/app-sidebar.test.tsx"
Task: "Add routing tests in frontend/tests/routing.test.tsx"
Task: "Extend AppSidebar with new-session/history/manage menu in frontend/src/components/layout/AppSidebar.tsx"
Task: "Update manage route table in frontend/src/App.tsx"
Task: "Extend sidebar/manage styles in frontend/src/styles/global.css"
```

## Parallel Example: User Story 3

```bash
# After Foundational (and US2 sidebar integration point):
Task: "Add manual transaction modal tests in frontend/tests/manual-transaction-modal.test.tsx"
Task: "Create accessible Modal in frontend/src/components/ui/Modal.tsx"
Task: "Wire refresh signal in frontend/src/pages/WalletsPage.tsx"
Task: "Wire refresh signal in frontend/src/pages/TransactionsPage.tsx"
Task: "Wire refresh signal in frontend/src/pages/StatisticsPage.tsx"
Task: "Extend modal styles in frontend/src/styles/global.css"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories).
3. Complete Phase 3: User Story 1.
4. **STOP and VALIDATE**: Test User Story 1 independently via `frontend/tests/chat-workspace.test.tsx` and the `/` quickstart scenario.
5. Deploy/demo the chat-first shell if ready.

### Incremental Delivery

1. Complete Setup + Foundational → shared shell/contexts ready.
2. Add User Story 1 → validate `/` chat shell, local response, no AI/network calls (MVP).
3. Add User Story 2 → validate sidebar collapse/new session/manage navigation and `/manage/*` routes.
4. Add User Story 3 → validate modal manual transaction entry, errors, and page refresh.
5. Add User Story 4 → validate 001 CRUD/statistics regression under `/manage/*`.
6. Polish → accessibility, full test/typecheck/build, quickstart scenarios, scope audit.

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together.
2. After foundational:
   - Developer A: User Story 1 (chat shell)
   - Developer B: User Story 2 (sidebar/routing) after US1 routes exist, or coordinate on shared shell
   - Developer C: User Story 3 modal component/tests after Foundational, then integrate with AppSidebar
3. Once routes/shell are in place, User Story 4 regression tests can run alongside US3 integration; all stories validate independently before final polish.

---

## Notes

- `[P]` tasks touch different files or are independent and have no dependency on incomplete tasks.
- Keep all task IDs sequential and preserve exact file paths when implementing.
- Do not change `backend/`, PostgreSQL schema, API payloads, or add dependencies; all implementation changes stay in `frontend/`.
- Tests in each story phase are required by the plan’s Testing Strategy; keep existing 001 tests passing as regression coverage.
- Verify tests fail before implementing each story’s behavior, then run the full suite after each checkpoint.
