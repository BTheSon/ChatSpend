# Tasks: Quản lý tài chính cá nhân cốt lõi

**Input**: Design documents from `specs/001-core-finance-management/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/openapi.yaml](./contracts/openapi.yaml)

**Tests**: Included because `plan.md` Testing Strategy requires automated backend/frontend verification. Tests in each user-story phase MUST be written first and fail before implementation.

**Organization**: Tasks are grouped by user story so each story can be implemented, tested, and demonstrated independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: Which user story this task belongs to (`US1`, `US2`, `US3`, `US4`)
- Include exact file paths in descriptions
- Citations use `data-model.md` and the canonical `Entity.field` names from that document

## Path Conventions

- **Web app**: `backend/src/`, `backend/tests/`, `backend/migrations/`, `frontend/src/`, `frontend/tests/`
- **Feature docs**: `specs/001-core-finance-management/`
- All commands run from the repository root unless a task says otherwise.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize the monorepo projects, dependencies, test runners, and ignore rules.

- [X] T001 [P] Create backend project manifest, TypeScript config, env example, and npm scripts (`dev`, `build`, `start`, `db:migrate`, `test`, `test:integration`, `typecheck`) in `backend/package.json`, `backend/tsconfig.json`, `backend/.env.example`.
- [X] T002 [P] Create frontend Vite React TypeScript project manifest, TypeScript config, Vite config, env example, and HTML entry in `frontend/package.json`, `frontend/tsconfig.json`, `frontend/vite.config.ts`, `frontend/.env.example`, `frontend/index.html`.
- [X] T003 [P] Configure backend Vitest with Node environment and test setup in `backend/vitest.config.ts`, `backend/tests/setup.ts`.
- [X] T004 [P] Configure frontend Vitest with jsdom and React Testing Library setup in `frontend/vitest.config.ts`, `frontend/tests/setup.ts`.
- [X] T005 [P] Update `.gitignore` to ignore `node_modules/`, `dist/`, `coverage/`, `.env`, `.env.*` except `*.example`, and editor/OS artifacts.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared database schema, backend infrastructure, frontend shell, and test harness required before any user story.

**CRITICAL**: No user story work can begin until this phase is complete.

- [X] T006 [P] Create PostgreSQL migration `backend/migrations/001_create_core_tables.js` for `wallets`, `categories`, and `transactions` with checks, unique indexes, `ON DELETE RESTRICT` foreign keys, and indexes from `data-model.md`; enforce static constraints for `data-model.md` `wallet.name`, `wallet.type`, `wallet.initial_balance`, `category.name`, `category.type`, `category.icon`, `category.color`, `transaction.wallet_id`, `transaction.category_id`, `transaction.type`, `transaction.amount`, `transaction.transaction_date`, and `transaction.note`.
- [X] T007 [P] Implement PostgreSQL connection pool and transaction helper in `backend/src/db/pool.ts`.
- [X] T008 [P] Implement `AppError` and async controller wrapper in `backend/src/utils/app-error.ts`, `backend/src/utils/async-handler.ts`.
- [X] T009 [P] Implement money/date helpers and shared Zod schemas for UUID, positive/non-negative/signed money, ISO date, and pagination in `backend/src/utils/money.ts`, `backend/src/validation/common.ts`.
- [X] T010 [P] Create shared backend domain types matching the data model in `backend/src/types/domain.ts`.
- [X] T011 Implement request validation middleware, centralized error handler, and not-found middleware in `backend/src/middleware/validate.ts`, `backend/src/middleware/error-handler.ts`, `backend/src/middleware/not-found.ts`.
- [X] T012 Implement Express app, server bootstrap, health endpoint, and root API router in `backend/src/app.ts`, `backend/src/server.ts`, `backend/src/routes/index.ts`, `backend/src/routes/health.routes.ts`, `backend/src/controllers/health.controller.ts`.
- [X] T013 [P] Create backend integration test helpers for running migrations, truncating tables, and creating a Supertest app in `backend/tests/helpers/test-db.ts`, `backend/tests/helpers/test-app.ts`.
- [X] T014 [P] Implement frontend API client with JSON envelope and error handling plus shared API response types in `frontend/src/api/client.ts`, `frontend/src/types/api.ts`.
- [X] T015 [P] Implement frontend app shell with navigation, routes, global styles, and placeholder pages in `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/components/layout/AppLayout.tsx`, `frontend/src/styles/global.css`, `frontend/src/pages/WalletsPage.tsx`, `frontend/src/pages/CategoriesPage.tsx`, `frontend/src/pages/TransactionsPage.tsx`, `frontend/src/pages/StatisticsPage.tsx`.
- [X] T016 [P] Create frontend test utilities for rendering routes and mocking API responses in `frontend/tests/test-utils.tsx`.
- [X] T017 [P] Create frontend money/date formatting helpers in `frontend/src/utils/format.ts`.

**Checkpoint**: Foundation ready; user stories can begin in priority order.

---

## Phase 3: User Story 1 - Quản lý ví tiền (Priority: P1) MVP

**Goal**: Người dùng tạo, xem, sửa và xóa ví; số dư hiện tại được tính chính xác từ số dư ban đầu và giao dịch.

**Independent Test**: Tạo ví, sửa tên/loại/số dư ban đầu, xem số dư hiện tại, xóa ví chưa có giao dịch; thử xóa ví đang có giao dịch và nhận 409. Không cần UI giao dịch.

### Tests for User Story 1

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation.**

- [X] T018 [P] [US1] Add backend integration tests for wallet CRUD, duplicate-name 409, delete-in-use 409 with a seeded transaction, and derived balance in `backend/tests/integration/wallet.routes.test.ts`; cover `data-model.md` `wallet.name`, `wallet.type`, `wallet.initial_balance`.
- [X] T019 [P] [US1] Add backend unit tests for wallet Zod schemas, money formats, and update validation in `backend/tests/unit/wallet.schema.test.ts`.
- [X] T020 [P] [US1] Add frontend tests for wallet form validation, list rendering, current balance display, empty state, and API error state in `frontend/tests/wallets.test.tsx`.

### Implementation for User Story 1

- [X] T021 [P] [US1] Create wallet create/update Zod schemas in `backend/src/validation/wallet.schema.ts` enforcing `data-model.md` `wallet.name`, `wallet.type`, and `wallet.initial_balance`.
- [X] T022 [US1] Implement wallet service in `backend/src/services/wallet.service.ts` with list/get/create/update/delete, derived `current_balance` SQL, duplicate conflict mapping, 404 handling, and in-use delete guard; enforce `data-model.md` `wallet.name`, `wallet.type`, `wallet.initial_balance`, and `transaction.wallet_id` reference protection.
- [X] T023 [US1] Implement wallet controller in `backend/src/controllers/wallet.controller.ts` returning JSON envelopes and HTTP status codes per `contracts/openapi.yaml`.
- [X] T024 [US1] Create wallet routes with validation middleware in `backend/src/routes/wallet.routes.ts`.
- [X] T025 [US1] Mount wallet routes under `/api/wallets` in `backend/src/routes/index.ts`.
- [X] T026 [P] [US1] Create frontend wallet API functions in `frontend/src/api/wallets.ts`.
- [X] T027 [P] [US1] Build wallet form and wallet list components in `frontend/src/features/wallets/WalletForm.tsx`, `frontend/src/features/wallets/WalletList.tsx`.
- [X] T028 [US1] Implement `frontend/src/pages/WalletsPage.tsx` with create/edit/delete flows, current balance display, loading/error/empty states, and refetch after mutations.

**Checkpoint**: User Story 1 is fully functional and testable independently.

---

## Phase 4: User Story 2 - Quản lý danh mục thu chi (Priority: P2)

**Goal**: Người dùng tạo, sửa, xóa danh mục Thu/Chi với biểu tượng, màu sắc; chặn trùng tên trong cùng loại và bảo vệ danh mục đang được sử dụng.

**Independent Test**: Tạo danh mục Thu và Chi, sửa tên/icon/màu, thử trùng tên cùng loại (409), thử đổi loại hoặc xóa danh mục đang dùng (409), xóa danh mục chưa dùng (204). Không cần UI giao dịch.

### Tests for User Story 2

- [X] T029 [P] [US2] Add backend integration tests for category CRUD, duplicate-in-type 409, same-name-different-type success, type-change guard, and delete-in-use 409 in `backend/tests/integration/category.routes.test.ts`; cover `data-model.md` `category.name`, `category.type`, `category.icon`, `category.color`.
- [X] T030 [P] [US2] Add backend unit tests for category Zod schemas and icon/color validation in `backend/tests/unit/category.schema.test.ts`.
- [X] T031 [P] [US2] Add frontend tests for category form, type filter, icon/color rendering, empty state, and API error state in `frontend/tests/categories.test.tsx`.

### Implementation for User Story 2

- [X] T032 [P] [US2] Create category create/update Zod schemas in `backend/src/validation/category.schema.ts` enforcing `data-model.md` `category.name`, `category.type`, `category.icon`, and `category.color`.
- [X] T033 [US2] Implement category service in `backend/src/services/category.service.ts` with type-filtered list, create/update/delete, duplicate conflict mapping, type-change guard when used, and delete guard; enforce `data-model.md` `category.name`, `category.type`, `category.icon`, `category.color`, and `transaction.category_id` reference protection.
- [X] T034 [US2] Implement category controller in `backend/src/controllers/category.controller.ts` returning JSON envelopes and HTTP status codes per `contracts/openapi.yaml`.
- [X] T035 [US2] Create category routes with validation middleware in `backend/src/routes/category.routes.ts`.
- [X] T036 [US2] Mount category routes under `/api/categories` in `backend/src/routes/index.ts`.
- [X] T037 [P] [US2] Create frontend category API functions in `frontend/src/api/categories.ts`.
- [X] T038 [P] [US2] Build category form and category list components in `frontend/src/features/categories/CategoryForm.tsx`, `frontend/src/features/categories/CategoryList.tsx`.
- [X] T039 [US2] Implement `frontend/src/pages/CategoriesPage.tsx` with type filter, create/edit/delete flows, loading/error/empty states, and refetch after mutations.

**Checkpoint**: User Stories 1 and 2 work independently and together.

---

## Phase 5: User Story 3 - Ghi nhận, sửa và xóa giao dịch với số dư tự động (Priority: P3)

**Goal**: Người dùng thêm/sửa/xóa giao dịch thu chi; ví liên quan luôn hiển thị số dư đúng sau mỗi thao tác.

**Independent Test**: Với ví và danh mục đã có, thêm giao dịch Chi/Thu, kiểm tra số dư ví; sửa số tiền/loại/ví, kiểm tra cả ví cũ và ví mới; xóa giao dịch, kiểm tra hoàn tác số dư; thử dữ liệu sai và nhận 400 không thay đổi số dư.

### Tests for User Story 3

- [X] T040 [P] [US3] Add backend integration tests for transaction create/edit/delete, derived wallet balance after each mutation, wallet change, category-type mismatch, invalid amount, future date, nonexistent wallet/category, and no partial changes in `backend/tests/integration/transaction.routes.test.ts`; cover `data-model.md` `transaction.wallet_id`, `transaction.category_id`, `transaction.type`, `transaction.amount`, `transaction.transaction_date`, `transaction.note`.
- [X] T041 [P] [US3] Add backend unit tests for transaction Zod schemas, money precision, and date validation in `backend/tests/unit/transaction.schema.test.ts`.
- [X] T042 [P] [US3] Add frontend tests for transaction form validation, create/edit/delete flows, and balance refresh after mutations in `frontend/tests/transactions.test.tsx`.

### Implementation for User Story 3

- [X] T043 [P] [US3] Create transaction create/update Zod schemas in `backend/src/validation/transaction.schema.ts` enforcing `data-model.md` `transaction.wallet_id`, `transaction.category_id`, `transaction.type`, `transaction.amount`, `transaction.transaction_date`, and `transaction.note`.
- [X] T044 [US3] Implement transaction service in `backend/src/services/transaction.service.ts` with get/list/create/update/delete, existence checks for wallet/category, category-type match, future-date rejection, default sort `transaction_date DESC, created_at DESC`, pagination defaults, and derived wallet balance (no direct balance writes); enforce `data-model.md` `transaction.wallet_id`, `transaction.category_id`, `transaction.type`, `transaction.amount`, `transaction.transaction_date`, `transaction.note`, and `category.type`.
- [X] T045 [US3] Implement transaction controller in `backend/src/controllers/transaction.controller.ts` returning JSON envelopes and HTTP status codes per `contracts/openapi.yaml`.
- [X] T046 [US3] Create transaction routes with validation middleware in `backend/src/routes/transaction.routes.ts`.
- [X] T047 [US3] Mount transaction routes under `/api/transactions` in `backend/src/routes/index.ts`.
- [X] T048 [P] [US3] Create frontend transaction API functions in `frontend/src/api/transactions.ts`.
- [X] T049 [P] [US3] Build transaction form and transaction list components in `frontend/src/features/transactions/TransactionForm.tsx`, `frontend/src/features/transactions/TransactionList.tsx`.
- [X] T050 [US3] Implement `frontend/src/pages/TransactionsPage.tsx` with transaction CRUD, wallet/category loading, wallet balance display or refetch after mutations, and loading/error/empty states.

**Checkpoint**: User Story 3 delivers the core transaction and balance behavior; all prior stories remain functional.

---

## Phase 6: User Story 4 - Tra cứu và thống kê cơ bản (Priority: P4)

**Goal**: Người dùng tìm kiếm, lọc giao dịch theo từ khóa/thời gian/danh mục/ví, phân trang kết quả và xem tổng thu, tổng chi, chênh lệch, tổng số dư ví.

**Independent Test**: Với bộ giao dịch mẫu, tìm theo từ khóa (không phân biệt hoa/thường) trên ghi chú/tên danh mục/tên ví, lọc kết hợp các điều kiện, kiểm tra phân trang, tổng thu/chi/net và tổng số dư tất cả ví; thử khoảng ngày sai và kết quả rỗng.

### Tests for User Story 4

- [X] T051 [P] [US4] Add backend integration tests for keyword search, date range inclusive, category/wallet filters, combined AND filters, invalid date range 400, pagination metadata, filtered totals/net/count, empty results, and all-wallet total balance in `backend/tests/integration/search-statistics.routes.test.ts`.
- [X] T052 [P] [US4] Add frontend tests for transaction filters/pagination and statistics summary cards, empty state, and error state in `frontend/tests/statistics.test.tsx`.

### Implementation for User Story 4

- [X] T053 [P] [US4] Extend transaction query schema with `keyword`, `from`, `to`, `categoryId`, `walletId`, `page`, and `pageSize` validation in `backend/src/validation/transaction.schema.ts`.
- [X] T054 [P] [US4] Create statistics query schema with `keyword`, `from`, `to`, `categoryId`, and `walletId` validation in `backend/src/validation/statistics.schema.ts`.
- [X] T055 [P] [US4] Extend transaction service list query for keyword search, date/category/wallet filters, count query, and pagination metadata in `backend/src/services/transaction.service.ts`.
- [X] T056 [P] [US4] Implement statistics service in `backend/src/services/statistics.service.ts` for filtered `totalIncome`, `totalExpense`, `net`, `transactionCount`, and unfiltered all-wallet `totalWalletBalance`; aggregate `data-model.md` `transaction.amount`, `transaction.type`, and `transaction.transaction_date`.
- [X] T057 [US4] Update transaction controller to pass parsed filter/pagination query to the service in `backend/src/controllers/transaction.controller.ts`.
- [X] T058 [US4] Implement statistics controller in `backend/src/controllers/statistics.controller.ts`.
- [X] T059 [US4] Create statistics routes with validation middleware and mount them under `/api/statistics` in `backend/src/routes/statistics.routes.ts`, `backend/src/routes/index.ts`.
- [X] T060 [P] [US4] Extend frontend transaction API functions for filters and pagination in `frontend/src/api/transactions.ts`.
- [X] T061 [P] [US4] Create frontend statistics API functions in `frontend/src/api/statistics.ts`.
- [X] T062 [P] [US4] Build transaction filter controls in `frontend/src/features/transactions/TransactionFilters.tsx`.
- [X] T063 [US4] Update `frontend/src/pages/TransactionsPage.tsx` to apply keyword/date/category/wallet filters, pagination, and empty/error/loading states.
- [X] T064 [US4] Implement `frontend/src/pages/StatisticsPage.tsx` with filter controls, summary cards for `totalIncome`, `totalExpense`, `net`, `totalWalletBalance`, and loading/error/empty states.

**Checkpoint**: All four user stories are functional and independently testable.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Cross-cutting quality, performance, security, documentation, and end-to-end validation.

- [X] T065 [P] Add cross-cutting API error-contract tests for 400/404/409/500 envelopes and validation details in `backend/tests/integration/error-contract.test.ts`.
- [X] T066 [P] Review and add concise flow comments to important functions in `backend/src/services/*.ts`, `backend/src/controllers/*.ts`, `backend/src/middleware/*.ts`, and `frontend/src/pages/*.tsx` per Constitution Principle IV.
- [X] T067 Review security and input hardening across `backend/src/app.ts`, `backend/src/services/*.ts`, and `.env.example`: confirm Helmet, restricted CORS origin, JSON body limit, parameterized SQL, and no committed secrets.
- [X] T068 [P] Add a performance integration test with 10,000 seeded transactions verifying search/filter completes within 2 seconds in `backend/tests/integration/performance.test.ts`.
- [X] T069 Run `npm test`, `npm run typecheck`, and `npm run build` in both `backend/` and `frontend/`; fix all failures.
- [X] T070 Execute the end-to-end scenarios in `specs/001-core-finance-management/quickstart.md` and reconcile any script/command/response discrepancies in that file.

---

## Data Model Constraint Coverage

Every constrained field in `data-model.md` is cited by at least one implementing task.

| Constrained field (`data-model.md`) | Implementing tasks |
|---|---|
| `wallet.name` | T006, T021, T022 |
| `wallet.type` | T006, T021, T022 |
| `wallet.initial_balance` | T006, T021, T022 |
| `category.name` | T006, T032, T033 |
| `category.type` | T006, T032, T033 |
| `category.icon` | T006, T032, T033 |
| `category.color` | T006, T032, T033 |
| `transaction.wallet_id` | T006, T022, T043, T044 |
| `transaction.category_id` | T006, T033, T043, T044 |
| `transaction.type` | T006, T043, T044, T056 |
| `transaction.amount` | T006, T043, T044, T056 |
| `transaction.transaction_date` | T006, T043, T044, T056 |
| `transaction.note` | T006, T043, T044 |

Derived values `wallet.current_balance`, filtered totals, and `total_wallet_balance` are covered by T022, T044, and T056 per the derived-value rules in `data-model.md`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Can start immediately.
- **Foundational (Phase 2)**: Depends on Setup completion; blocks all user stories.
- **User Stories (Phase 3–6)**: Depend on Foundational completion; proceed in priority order or in parallel where capacity allows.
- **Polish (Phase 7)**: Depends on all selected user stories being complete.

### User Story Dependencies

- **US1 (P1 - Wallets)**: Starts after Phase 2; no dependency on other stories. Delete-in-use test seeds a transaction directly.
- **US2 (P2 - Categories)**: Starts after Phase 2; no dependency on US1. Type-change/delete-in-use tests seed a transaction directly.
- **US3 (P3 - Transactions)**: Starts after Phase 2; backend integration tests seed a wallet and category directly. Frontend page uses wallet/category APIs from US1/US2 and should be delivered after them.
- **US4 (P4 - Search & Statistics)**: Starts after Phase 2; backend tests seed transactions directly. Frontend filters/statistics build on the US3 transaction UI/API.

### Within Each User Story

- Tests MUST be written and fail before implementation.
- Backend: schemas → services → controllers → routes → mount router.
- Frontend: API module → components → page.
- Core behavior before UI integration.
- Validate the story checkpoint before moving to the next priority.

### Parallel Opportunities

- Phase 1: T001, T002, T003, T004, T005 are file-independent (`[P]`).
- Phase 2: T006–T010 and T013–T017 can run in parallel in their independent file groups; T011 waits for T008/T009; T012 waits for T007/T011.
- In every story, test tasks marked `[P]` can run together before implementation.
- Backend story implementation and frontend API/components can proceed in parallel once schemas/types are available.
- US4 backend filter/statistics tasks T053–T056 have parallel pairs; frontend API/filter tasks T060–T062 are parallel.

---

## Parallel Examples

### User Story 1

```text
Run tests first in parallel:
- T018 Backend wallet integration tests
- T019 Backend wallet unit tests
- T020 Frontend wallet tests

Then run independent implementation work in parallel:
- T021 Wallet Zod schemas (backend)
- T026 Wallet API functions (frontend)
- T027 Wallet form/list components (frontend)
```

### User Story 2

```text
Run tests first in parallel:
- T029 Backend category integration tests
- T030 Backend category unit tests
- T031 Frontend category tests

Then run independent implementation work in parallel:
- T032 Category Zod schemas (backend)
- T037 Category API functions (frontend)
- T038 Category form/list components (frontend)
```

### User Story 3

```text
Run tests first in parallel:
- T040 Backend transaction integration tests
- T041 Backend transaction unit tests
- T042 Frontend transaction tests

Then run independent implementation work in parallel:
- T043 Transaction Zod schemas (backend)
- T048 Transaction API functions (frontend)
- T049 Transaction form/list components (frontend)
```

### User Story 4

```text
Run tests first in parallel:
- T051 Backend search/statistics integration tests
- T052 Frontend statistics/filter tests

Then run independent implementation work in parallel:
- T053 Transaction query schema + T054 Statistics query schema
- T055 Transaction filter query + T056 Statistics service
- T060 Transaction API filters + T061 Statistics API + T062 Filter controls
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 Setup.
2. Complete Phase 2 Foundational (blocks all stories).
3. Complete Phase 3 User Story 1.
4. Stop and validate wallet CRUD, balance derivation, duplicate handling, and delete guard.
5. Demo the wallet MVP.

### Incremental Delivery

1. Setup + Foundational → foundation ready.
2. US1 Wallets → validate independently → demo.
3. US2 Categories → validate independently → demo.
4. US3 Transactions + automatic balances → validate independently → demo core value.
5. US4 Search + statistics → validate independently → demo complete feature.
6. Polish + performance/security/quickstart validation.

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together.
2. Once foundational is complete:
   - Developer A: US1 Wallets
   - Developer B: US2 Categories
   - Developer C: US3 backend transaction/balance tests and services
3. After US1/US2/US3 stabilize, Developer D handles US4 search/statistics frontend while backend filters/statistics are completed.
4. Integrate at story checkpoints and run full test suites.

---

## Notes

- `[P]` tasks touch different files and have no dependency on incomplete tasks.
- `[US1]`–`[US4]` labels map tasks to user stories in `spec.md`.
- Tests are included because the design plan requires automated verification; keep tests first within each story.
- Do not add database columns for `current_balance`, totals, or AI-specific write paths; balances remain derived and all writes stay in Services.
- Commit after each logical group, for example after each story checkpoint.
- Stop at any checkpoint to validate a story independently before continuing.
