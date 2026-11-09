# Tasks: 计算机学院 7 楼会议室预定

**Input**: Design documents from `/specs/001-book-floor7-rooms/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/http-api.md, quickstart.md

**Tests**: 规格未要求自动化测试。本任务清单不生成测试任务，验收使用 quickstart.md。

**Organization**: 按用户故事分组，使预定、签到、释放和取消可以分步验收。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行（不同文件、无未完成依赖）
- **[Story]**: 所属用户故事（US1、US2、US3、US4）

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 建立单个 Python Web 项目的目录和依赖

- [ ] T001 按 plan.md 创建 `src/models/`、`src/services/`、`src/api/`、`src/web/`、`templates/`、`static/`、`data/`
- [ ] T002 [P] 在 `requirements.txt` 写入 FastAPI、Jinja2、SQLAlchemy、Uvicorn、itsdangerous 的依赖
- [ ] T003 [P] 在 `.gitignore` 忽略 `data/*.db` 和 Python 缓存

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 所有故事共用的数据库、模型和进程入口

**⚠️ CRITICAL**: 本阶段完成前不开始用户故事

- [ ] T004 在 `src/db.py` 建立 SQLite 引擎、会话和建表入口
- [ ] T005 [P] 在 `src/models/account.py` 建立账号模型，包含角色、工号或学号、密码哈希和校园卡号
- [ ] T006 [P] 在 `src/models/room.py` 建立 7 楼会议室模型，包含名称和可容纳人数
- [ ] T007 [P] 在 `src/models/reservation.py` 建立预定模型，包含原因、起止时间、状态和签到码
- [ ] T008 在 `src/seed.py` 写入 quickstart.md 中的教师、学生组织者和两间会议室
- [ ] T009 在 `src/main.py` 创建 FastAPI 应用、会话中间件、模板目录和启动入口

**Checkpoint**: 应用可以启动并读到种子账号与 7 楼会议室

---

## Phase 3: User Story 1 - 预定空闲会议室 (Priority: P1) 🎯 MVP

**Goal**: 已登录预约者能选择空闲的 7 楼会议室并建立预定，本人能看到签到码

**Independent Test**: 用工号 `T1001` 登录，预定一段未来空闲时段，看到签到码；重叠申请被拒绝；首尾相接可以成立

### Implementation for User Story 1

- [ ] T010 [US1] 在 `src/services/auth.py` 实现按角色、工号或学号和密码登录，以及登出
- [ ] T011 [US1] 在 `src/services/booking.py` 用半开区间 `[start_at, end_at)` 检查重叠并创建 `pending` 预定和 6 位签到码
- [ ] T012 [US1] 在 `src/api/routes.py` 实现 `POST /login`、`POST /logout`、`GET /rooms`、`POST /reservations`
- [ ] T013 [US1] 在 `templates/login.html` 和 `templates/rooms.html` 实现登录与填写借用原因、起止时间的页面
- [ ] T014 [US1] 在 `src/web/pages.py` 把登录和会议室页面接到路由，未确认的表单不写入预定

**Checkpoint**: 故事 1 可以按 quickstart.md 单独演示

---

## Phase 4: User Story 2 - 查看签到码并现场签到 (Priority: P2)

**Goal**: 只有借用者能查看有效预定的签到码；本人用校园卡或学号、工号加上签到码即可签到，不要求第二个人

**Independent Test**: 借用者看到签到码，另一名登录用户看不到；开始后 15 分钟内单人刷卡并输入正确签到码后状态变为使用中

### Implementation for User Story 2

- [ ] T015 [US2] 在 `src/services/booking.py` 限制签到码只出现在借用者本人的有效预定详情中
- [ ] T016 [US2] 在 `src/services/checkin.py` 实现校园卡号或学号、工号解析，并按借用者、签到码和 15 分钟窗口决定签到
- [ ] T017 [US2] 在 `src/api/routes.py` 实现 `GET /reservations/mine`、`GET /reservations/{id}` 和 `POST /checkin`
- [ ] T018 [P] [US2] 在 `templates/reservation_detail.html` 显示借用者本人的预定详情和签到码
- [ ] T019 [P] [US2] 在 `templates/checkin.html` 提供刷校园卡和手工输入学号或工号两种入口，并提交签到码

**Checkpoint**: 故事 1 和故事 2 都能独立演示

---

## Phase 5: User Story 3 - 超时释放未签到的会议室 (Priority: P3)

**Goal**: 开始满 15 分钟仍未签到的预定被释放，签到码作废；已签到或已取消的预定不被这条规则处理

**Independent Test**: 一条超时未签到预定在 1 分钟内变为可再次预定，原签到码不能签到

### Implementation for User Story 3

- [ ] T020 [US3] 在 `src/services/release.py` 把 `pending` 且已满 15 分钟的预定改为 `released` 并停止展示签到码
- [ ] T021 [US3] 在 `src/main.py` 启动每 30 秒一次的释放扫描
- [ ] T022 [US3] 在 `src/api/routes.py` 的会议室查询和签到之前先执行一次释放扫描

**Checkpoint**: 超时释放可按 quickstart.md 单独验证，且不释放已签到预定

---

## Phase 6: User Story 4 - 取消尚未使用的预定 (Priority: P4)

**Goal**: 借用者取消本人未签到预定后时段立即空闲；已签到和他人的预定不能取消

**Independent Test**: 取消未签到预定后其他人可以预定该时段；取消已签到预定被拒绝

### Implementation for User Story 4

- [ ] T023 [US4] 在 `src/services/booking.py` 实现仅借用者可取消 `pending` 预定，并作废签到码
- [ ] T024 [US4] 在 `src/api/routes.py` 实现 `POST /reservations/{id}/cancel`
- [ ] T025 [US4] 在 `templates/reservation_detail.html` 为未签到预定显示取消操作

**Checkpoint**: 四个用户故事都可按各自的验收场景演示

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: 让 quickstart 可以被另一名组员直接执行

- [ ] T026 [P] 在 `README.md` 写明安装、启动和种子账号
- [ ] T027 按 `specs/001-book-floor7-rooms/quickstart.md` 走通四条故事并记录结果

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup**: 无前置
- **Foundational**: 依赖 Setup，并阻塞全部用户故事
- **US1**: 依赖 Foundational
- **US2**: 依赖 Foundational；演示时需要一条已存在的预定，可由 US1 或种子预定提供
- **US3**: 依赖 Foundational；作用于 US1 创建的 `pending` 预定
- **US4**: 依赖 Foundational 和 US1 的预定模型
- **Polish**: 依赖希望演示的那些故事

### User Story Dependencies

- **US1**: Foundational 完成后即可开始
- **US2**: 不修改 US1 的预定成功规则，只增加详情可见性和签到
- **US3**: 不改变 15 分钟内签到成功的结果
- **US4**: 只处理仍为 `pending` 的预定

### Parallel Opportunities

- T002 与 T003 可并行
- T005、T006、T007 可并行
- T018 与 T019 可并行
- T026 可在实现进行时并行编写

---

## Parallel Example: User Story 2

```bash
Task: "在 templates/reservation_detail.html 显示借用者本人的预定详情和签到码"
Task: "在 templates/checkin.html 提供刷校园卡和手工输入两种入口"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. 完成 Phase 1 和 Phase 2
2. 完成 Phase 3
3. 停下来按 quickstart 的故事 1 验收

### Incremental Delivery

1. Setup + Foundational
2. US1 预定
3. US2 签到码与现场签到
4. US3 超时释放
5. US4 取消
6. 按 quickstart.md 完整走一遍

---

## Notes

- 不生成自动化测试任务，因为规格没有要求
- 签到页面不收集登录密码，也不收集到场人数
- 校园卡在本版本用卡号提交，不接入实体读卡器
