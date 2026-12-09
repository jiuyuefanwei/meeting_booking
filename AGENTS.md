# 给改代码的人和 AI

改这个仓库之前先读完本文，再读 [docs/组员规范.md](docs/组员规范.md)。组员把任务交给 AI 时，也要让 AI 先读这两份。

## 以哪份文档为准

- 界面、用词、跳转、反馈、管理端、谁改哪个目录：只看 `docs/组员规范.md`。
- 时段、重叠、8 小时、14 天、违约次数、黑名单、日后账号怎么开通：只看 `docs/需求规格说明书.md`。
- 接口字段和失败句：只看 `docs/接口.md`。
- 规格说明书里如果还有和组员规范不一样的页面描述，以组员规范为准，不要把旧句子实现出来。

## 只改谁的目录

| 正在帮谁 | 只能改 | 不能改 |
| --- | --- | --- |
| 胡俊哲 | `miniprogram/pages/login/`、`miniprogram/pages/me/` | 其他目录，以及下面的公共文件 |
| 王馨瑶 | `miniprogram/pages/reservations/` | 同上 |
| 陈虹宇 | `admin/` 里的登录、左导航、管理预约申请、会议室管理 | 小程序、`server/`、王嘉苗负责的两栏 |
| 王嘉苗 | `admin/` 里的申诉审核与处理、用户权限管理 | 小程序。`server/` 本期不改 |
| 张天慧 | `miniprogram/pages/rooms/`、`miniprogram/app.json`、`miniprogram/app.wxss`、`miniprogram/app.js`、`miniprogram/utils/request.js`、`miniprogram/preview.html`、`miniprogram/test/` | 别人的页面目录 |

公共文件是 `miniprogram/app.json`、`miniprogram/app.wxss`、`miniprogram/app.js`、`miniprogram/utils/request.js`、`miniprogram/preview.html`。只有张天慧可以改。

陈虹宇和王嘉苗都改 `admin/`。陈虹宇先铺登录和整页框架。王嘉苗再补申诉和用户权限。不要两人同时重写同一段。

## 不准做的事

- 不新增页面，不改 `app.json` 的页面列表和底部标签文字。详情、扫码、反馈、取消确认留在原页面里切换。
- 不新增接口。签到、取消、门锁密码、反馈、空间编辑、用户权限都在页面本地完成。
- 不新增注册、审批流、消息推送、定位、重复预约、站内聊天。
- 不把现有页面当成视觉样板。现有页面是旧 demo。要改成组员规范里这个人那一节写的样子，已经接通的数据和跳转按「现状和待办」保留。
- 不改失败句。页面只显示 `docs/接口.md` 里的原文。
- 测试和旧页面打架时，以组员规范为准，不要把界面改回旧文案。`miniprogram/test/` 只由张天慧改。
- 不自己找学校照片。没有 `school.jpg` 时，照片区域用 `#005767`，尺寸仍按组员规范。
- 不提交 `server/data/`、`server/.venv/`、`.env`、`node_modules/`、`project.private.config.json`。
- 不改 `docs/组员规范.md`、`docs/需求规格说明书.md`、`docs/接口.md`，除非张天慧明确要求改文档。
