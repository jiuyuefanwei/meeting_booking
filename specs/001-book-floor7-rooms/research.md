# Research: 计算机学院 7 楼会议室预定

## Decision: Python 3.11 + FastAPI + Jinja2

- **Decision**: 用一个 FastAPI 进程同时提供页面和业务操作，模板使用 Jinja2。
- **Rationale**: 课程演示只需要浏览器能完成预定和签到。服务器渲染避免单独的前端构建，业务规则集中在服务端，签到码不会被另一套客户端重复实现。
- **Alternatives considered**: 前后端分离的 Vue 或 React 工程；纯静态页面加脚本。分离工程增加构建和联调，超出五周演示所需。

## Decision: SQLite

- **Decision**: 使用 SQLite 文件保存账号、会议室和预定。
- **Rationale**: 规格规模是数十间房、数百个账号。SQLite 不需要单独安装数据库服务，重叠判断可以用事务完成。
- **Alternatives considered**: PostgreSQL。功能足够，但演示环境多一个服务，没有对应的规格需求。

## Decision: 半开区间判断重叠

- **Decision**: 预定占用区间为 `[start_at, end_at)`。两段重叠当且仅当 `start_a < end_b` 且 `start_b < end_a`。
- **Rationale**: 这使 11:00 结束与 11:00 开始的两段不相交，符合规格中「首尾相接不算重叠」。
- **Alternatives considered**: 闭区间。闭区间会把首尾相接判成冲突，违反 FR-005。

## Decision: 会话登录与密码哈希

- **Decision**: 密码只以哈希保存。登录成功后写入签名会话，会话保存账号标识。登出清除会话。
- **Rationale**: 宪法要求密码只用于登录。签到不读取密码字段。
- **Alternatives considered**: 每次操作都重新输入密码。这会把密码带进现场签到，违反原则 II。

## Decision: 六位数字签到码

- **Decision**: 预定成功时生成 6 位数字签到码，保存在该预定上。
- **Rationale**: 现场需要手工输入。6 位数字足够演示，也短到可以在借用者的预定详情里看完再输入。规格没有规定码的形式，这是实现选择。
- **Alternatives considered**: 长随机字符串。更难现场输入，不改变安全边界，因为可见范围已经由「仅借用者可见」约束。

## Decision: 校园卡以卡号代替读卡器

- **Decision**: 现场页面提供「刷校园卡」和「输入学号或工号」两种身份入口。刷卡在本版本提交校园卡号，系统把卡号解析为账号。不接入实体读卡器 SDK。
- **Rationale**: 规格要求刷卡代替输入学号或工号，同时允许手工输入。课程环境没有统一的读卡硬件。卡号映射保持同一套身份核验。
- **Alternatives considered**: 只做手工输入。那会少掉规格里的刷卡路径。

## Decision: 每 30 秒扫描超时预定

- **Decision**: 进程内每 30 秒释放满足 `start_at + 15 分钟 <= 当前时间` 且状态仍为未签到的预定。签到和预定查询前也会先执行一次同样的释放。
- **Rationale**: 成功标准要求满 15 分钟后 1 分钟内释放。30 秒扫描留有余量；查询前再扫一次，避免演示时刚好卡在间隔上。
- **Alternatives considered**: 只在用户打开页面时释放。若无人访问，释放会晚于 1 分钟。

## Decision: 同时预定同一时段时先提交成功者占用

- **Decision**: 创建预定放在数据库事务中，重叠检查和插入一起完成。后到的事务看到已插入记录后拒绝。
- **Rationale**: 规格要求同时提交时先成立的预定获胜。
- **Alternatives considered**: 应用层先查再插入且不加事务。并发时可能两段都成功。
