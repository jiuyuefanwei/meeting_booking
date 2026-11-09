# Data Model: 计算机学院 7 楼会议室预定

## 账号 Account

代表一名可以预定的教师或学生组织者。

| 字段 | 说明 | 规则 |
| --- | --- | --- |
| id | 内部标识 | 唯一 |
| role | `teacher` 或 `organizer` | 必填 |
| account_no | 教师为工号，学生组织者为学号 | 全局唯一 |
| password_hash | 登录密码的哈希 | 不回传给页面，不用于签到 |
| card_no | 校园卡号 | 可空；若填写则唯一 |
| name | 显示名 | 必填 |

账号由种子数据或管理人员预先写入。没有注册接口。

## 会议室 Room

| 字段 | 说明 | 规则 |
| --- | --- | --- |
| id | 内部标识 | 唯一 |
| name | 房间名称 | 必填，唯一 |
| floor | 楼层 | 固定为 7 |
| capacity | 可容纳人数 | 正整数，只用于展示 |

预约者不能新增或删除会议室。

## 预定 Reservation

| 字段 | 说明 | 规则 |
| --- | --- | --- |
| id | 内部标识 | 唯一 |
| account_id | 借用者 | 必填，指向账号 |
| room_id | 会议室 | 必填，指向会议室 |
| reason | 借用原因 | 必填，去空白后非空 |
| start_at | 开始时间 | 不早于创建时的当前时间 |
| end_at | 结束时间 | 必须晚于 start_at |
| status | `pending`、`in_use`、`cancelled`、`released` | 见状态机 |
| checkin_code | 6 位数字签到码 | 创建时生成；取消或释放后不再向借用者展示 |
| checked_in_at | 签到成功时间 | 仅 `in_use` 有值 |

重叠规则：同一 `room_id` 上，状态为 `pending` 或 `in_use` 的预定，区间 `[start_at, end_at)` 不得相交。

### 状态

- `pending`: 已预定、未签到。可被借用者取消，可在窗口内签到，可被超时释放。
- `in_use`: 签到成功。不可取消，不可因 15 分钟规则释放。占用保持到 `end_at`。
- `cancelled`: 借用者取消。签到码作废，时段不再占用。
- `released`: 开始后满 15 分钟仍未签到。签到码作废，时段不再占用。

允许的迁移：

- `pending` → `in_use`：借用者本人、签到码正确、当前时间在 `[start_at, start_at + 15 分钟)` 内。
- `pending` → `cancelled`：操作者是借用者。
- `pending` → `released`：当前时间 `>= start_at + 15 分钟`。

`in_use`、`cancelled`、`released` 不再迁出。

## 关系

- 一个账号拥有多条预定。
- 一间会议室拥有多条预定。
- 签到码不是独立表，它是预定上的字段。
