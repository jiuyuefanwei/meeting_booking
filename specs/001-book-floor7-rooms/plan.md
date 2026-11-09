# Implementation Plan: 计算机学院 7 楼会议室预定

**Branch**: `001-book-floor7-rooms` | **Date**: 2026-11-09 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-book-floor7-rooms/spec.md`

## Summary

为计算机学院 7 楼提供预定、查看签到码、现场签到、超时释放和取消。预约者通过浏览器登录后选择空闲会议室；现场终端用学号、工号或校园卡号加上签到码完成签到。采用单个 Python Web 进程、SQLite 和服务器渲染页面，便于课程演示，不引入独立前端工程。

## Technical Context

**Language/Version**: Python 3.11  
**Primary Dependencies**: FastAPI, Jinja2, SQLAlchemy 2, Uvicorn, itsdangerous（会话签名）  
**Storage**: SQLite 文件数据库  
**Testing**: 规格未要求自动化测试；验收按 `quickstart.md` 的人工场景执行  
**Target Platform**: 本机 Windows 或 Linux 上的浏览器  
**Project Type**: web-service（服务器渲染的 Web 应用）  
**Performance Goals**: 预定提交后立即得到成功或拒绝；超时释放在开始后 15 分钟起的 1 分钟内完成  
**Constraints**: 只覆盖 7 楼；密码只用于登录；签到码只返回给借用者；签到不要求第二个人刷卡；时段按半开区间 `[开始, 结束)` 判断重叠  
**Scale/Scope**: 数十间会议室、数百个账号、4 条用户故事

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. 范围仅限 7 楼**: 会议室数据固定为 7 楼，接口不接受其他楼层。通过。
- **II. 身份与口令分离**: 登录校验工号或学号加密码。签到接口不接收密码，只接收身份号码或校园卡号加签到码。通过。
- **III. 签到码仅借用者可见**: 预定详情只在当前用户是借用者且预定仍有效时包含签到码。通过。
- **IV. 签到成功只认借用者本人**: 服务端同时比对借用者身份与签到码，不统计刷卡人数。通过。
- **V. 超时从开始时刻起算**: 后台每 30 秒扫描 `start_at + 15 分钟 <= now` 且状态仍为未签到的预定并释放。通过。
- **范围与数据边界**: 不实现注册、审批、房间档案维护和预计人数校验。取消仅允许未签到的本人预定。通过。
- **规格驱动**: 本计划不改变 `spec.md` 中的业务规则。通过。

Phase 1 设计之后复核：数据模型、接口和释放任务均未放宽上述门禁。通过。

## Project Structure

### Documentation (this feature)

```text
specs/001-book-floor7-rooms/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── http-api.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── main.py
├── db.py
├── models/
│   ├── account.py
│   ├── room.py
│   └── reservation.py
├── services/
│   ├── auth.py
│   ├── booking.py
│   ├── checkin.py
│   └── release.py
├── api/
│   └── routes.py
└── web/
    └── pages.py
templates/
├── login.html
├── rooms.html
├── reservations.html
├── reservation_detail.html
└── checkin.html
static/
data/
└── app.db
```

**Structure Decision**: 使用单个 Python 项目。页面由服务端渲染，预定、签到和释放规则放在 `src/services/`，避免把业务规则散落到模板里。

## Complexity Tracking

无宪法违规，不填写豁免。
