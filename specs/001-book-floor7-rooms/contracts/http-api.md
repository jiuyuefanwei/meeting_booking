# HTTP 接口: 计算机学院 7 楼会议室预定

页面和接口由同一个进程提供。未登录访问预定、取消和本人预定详情时，返回未登录。签到页面可以在现场使用，身份由本次提交的学号、工号或校园卡号证明，不使用登录密码。

时间使用 ISO 8601，比较时转换到同一时区。

## POST /login

请求：`account_no`、`password`、`role`（`teacher` 或 `organizer`）。

成功：建立会话。教师的 `role` 必须是 `teacher`，学生组织者必须是 `organizer`，且密码匹配。

失败：账号不存在、角色不符或密码错误。不建立会话。

## POST /logout

清除当前会话。

## GET /rooms

查询参数：`start_at`、`end_at`。

返回 7 楼会议室的名称、可容纳人数，以及在给定时段是否空闲。空闲判断使用 `[start_at, end_at)`，只把 `pending` 和 `in_use` 视为占用。

## POST /reservations

已登录。请求：`room_id`、`reason`、`start_at`、`end_at`。

成功：创建 `pending` 预定，生成 6 位签到码，响应里把签到码返回给当前借用者。

失败：

- 结束时间不晚于开始时间
- 开始时间早于当前时间
- 借用原因为空
- 会议室不存在或不在 7 楼
- 与已有 `pending` 或 `in_use` 预定重叠

## GET /reservations/mine

已登录。返回当前用户的预定。状态为 `pending` 时包含签到码；`cancelled` 和 `released` 不包含签到码；`in_use` 可以显示已签到，不再需要把签到码继续当作凭证展示。

## GET /reservations/{id}

已登录且是借用者。字段规则与本人列表相同。其他用户访问时不返回签到码，并拒绝查看该详情。

## POST /reservations/{id}/cancel

已登录且是借用者，状态为 `pending`。成功后状态变为 `cancelled`，签到码作废。

已签到、已取消、已释放，或不是借用者时拒绝。

## POST /checkin

请求：`room_id`、`method`（`card` 或 `manual`）、`identity`、`checkin_code`。

`manual` 的 `identity` 是学号或工号。`card` 的 `identity` 是校园卡号。系统把身份解析为账号后，查找该账号在该会议室、当前时间处于 `[start_at, start_at + 15 分钟)` 内的 `pending` 预定，并比对签到码。

成功：状态变为 `in_use`，记录签到时间。不检查现场人数。

失败：未到开始时间、已超过 15 分钟、身份不是借用者、签到码错误、预定已取消或已释放。失败不改变仍有效的 `pending` 预定。

## 释放

没有对外接口。进程每 30 秒，以及在预定查询和签到之前，把 `pending` 且 `now >= start_at + 15 分钟` 的预定改为 `released`。
