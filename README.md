# 计算机学院 7 楼空间预约

教师和学生管理员用微信小程序预约计算机学院 7 楼空间。普通学生登录后处理自己被选为借用者的预约。学院管理员用网页处理预约、反馈、空间和账号。两边读写同一份服务数据。

当前行为以 [docs/需求规格说明书.md](docs/需求规格说明书.md) 为准。接口字段以 [docs/接口.md](docs/接口.md) 为准。改代码前先读 [AGENTS.md](AGENTS.md)。

## 文档

| 文件 | 作用 |
| --- | --- |
| [AGENTS.md](AGENTS.md) | 人和 AI 改代码前的边界 |
| [docs/需求规格说明书.md](docs/需求规格说明书.md) | 预约、签到、违约、反馈、权限和页面行为 |
| [docs/接口.md](docs/接口.md) | 接口字段和失败句。基址 `http://127.0.0.1:8000` |

## 目录

| 目录 | 内容 |
| --- | --- |
| `server/` | 登录、空间、预约、签到、取消、反馈和权限 |
| `miniprogram/pages/login/`、`pages/me/` | 胡俊哲 |
| `miniprogram/pages/rooms/` | 张天慧。空间预约 |
| `miniprogram/pages/reservations/` | 王馨瑶 |
| `admin/` | 陈虹宇、王嘉苗。管理预约、空间、反馈和用户 |

## 协作

`main` 是唯一的集成分支。

1. 从 `main` 拉自己的分支。管理端两人共用 `admin-console`。
2. 只改自己领的目录。接口字段以 `docs/接口.md` 为准。
3. 用 Pull Request 合并回 `main`。组长看过再合并。

改行为或字段时，先改 `docs/需求规格说明书.md` 和 `docs/接口.md`，再改代码。交给 AI 时，让它先读 `AGENTS.md`，并说明你是哪一位组员。

## 本地看一眼

1. 服务：进入 `server/`，按 [server/README.md](server/README.md) 安装依赖并运行 `run.py`。地址是 `http://127.0.0.1:8000`。
2. 小程序：用微信开发者工具打开 `miniprogram/`。浏览器预览可在该目录执行 `py -m http.server 8770`，打开 `http://127.0.0.1:8770/preview.html`。
3. 管理端：在 `admin/` 执行 `py -m http.server 8772`，打开 `http://127.0.0.1:8772/`。账号 `A1001`，密码 `admin-pass`。

教师密码是 `teacher-pass`，学生密码是 `student-pass`。账号名单见需求规格说明书第 6.1 节。

不要提交数据库文件、`.env`、`node_modules/` 和微信的 `project.private.config.json`。
