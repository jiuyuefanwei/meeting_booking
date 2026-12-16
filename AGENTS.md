# 给改代码的人和 AI

改这个仓库之前先读完本文，再读 [docs/需求规格说明书.md](docs/需求规格说明书.md) 和 [docs/接口.md](docs/接口.md)。

## 以哪份文档为准

- 谁能登录、谁能预约、借用者、时段、重叠、违约、反馈、管理端和页面行为：看 `docs/需求规格说明书.md`。
- 接口字段和失败句：看 `docs/接口.md`。
- 两份文档不一致时，先改文档，再改代码。

## 只改谁的目录

| 正在帮谁 | 只能改 | 不能改 |
| --- | --- | --- |
| 胡俊哲 | `miniprogram/pages/login/`、`miniprogram/pages/me/` | 其他目录，以及下面的公共文件 |
| 王馨瑶 | `miniprogram/pages/reservations/` | 同上 |
| 陈虹宇 | `admin/` 里的登录、左导航、管理预约申请、会议室管理 | 小程序、王嘉苗负责的两栏 |
| 王嘉苗 | `admin/` 里的申诉审核与处理、用户权限管理，以及 `server/` | 小程序 |
| 张天慧 | `miniprogram/pages/rooms/`、`miniprogram/app.json`、`miniprogram/app.wxss`、`miniprogram/app.js`、`miniprogram/utils/request.js`、`miniprogram/preview.html`、`miniprogram/test/` | 别人的页面目录 |

公共文件是 `miniprogram/app.json`、`miniprogram/app.wxss`、`miniprogram/app.js`、`miniprogram/utils/request.js`、`miniprogram/preview.html`。只有张天慧可以改。

陈虹宇和王嘉苗都改 `admin/`。不要两人同时重写同一段。

## 不准做的事

- 不新增页面，不改 `app.json` 的页面列表和底部标签文字。详情、扫码、反馈、取消确认留在原页面里切换。普通学生不显示「空间预约」。
- 不新增注册、审批流、消息推送、定位、重复预约、站内聊天。
- 签到、取消、门锁密码、反馈、空间编辑和用户权限都走 `docs/接口.md` 里的接口，小程序和管理端读写同一份服务数据。
- 页面上的失败句只用 `docs/接口.md` 里的原文。
- 不提交 `server/data/`、`server/.venv/`、`.env`、`node_modules/`、`project.private.config.json`。
- 不改 `docs/需求规格说明书.md`、`docs/接口.md`，除非张天慧明确要求改文档。
