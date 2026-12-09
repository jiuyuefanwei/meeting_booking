# 计算机学院 7 楼空间预约

教师和学生管理员用微信小程序预约计算机学院 7 楼空间。学院管理员用网页管理用户、反馈和空间。

当前界面、用词、跳转和分工以 [docs/组员规范.md](docs/组员规范.md) 为准。改代码前，人和 AI 都先读 [AGENTS.md](AGENTS.md)。只改自己的目录，不新增页面，不新增接口。

## 文档

| 文件 | 作用 |
| --- | --- |
| [AGENTS.md](AGENTS.md) | 人和 AI 改代码前的边界。先看这一份 |
| [docs/组员规范.md](docs/组员规范.md) | 组员修改时的界面、分工和待办 |
| [docs/需求规格说明书.md](docs/需求规格说明书.md) | 时段、重叠、违约次数、黑名单 |
| [docs/接口.md](docs/接口.md) | 已有接口的字段和失败句。基址 `http://127.0.0.1:8000`。不新增接口 |

## 目录

| 目录 | 内容 |
| --- | --- |
| `server/` | 王嘉苗。登录、空间清单、预约冲突。不新增接口 |
| `miniprogram/pages/login/`、`pages/me/` | 胡俊哲 |
| `miniprogram/pages/rooms/` | 张天慧。空间预约 |
| `miniprogram/pages/reservations/` | 王馨瑶 |
| `admin/` | 陈虹宇、王嘉苗一起做。登录铺满窗口，左侧导航，右侧工作区落到窗口底部 |

除管理端外，一个人只改自己的目录。管理端由陈虹宇和王嘉苗共用 `admin/`。做法、跳转和验收看 [组员规范](docs/组员规范.md)。组长负责审查和合并。

## 协作

`main` 是唯一的集成分支，始终保持能交给别人看的状态。

1. 从 `main` 拉自己的分支，分支名用 `miniprogram-login`、`miniprogram-reservations`、`admin-console`。管理端两人共用 `admin-console`。服务本期不改，不必开 `server-api`。
2. 只改自己领的目录。已有接口的字段以 `docs/接口.md` 为准，不新增接口，也不在分支里另定字段。
3. 用 Pull Request 合并回 `main`。组长看过再合并。
4. 一个模块对应一个 Issue。做完在 PR 里写上对应的 Issue。

改界面或跳转先找张天慧改 `docs/组员规范.md`，再改代码。不要在分支里自己加一条和规范不同的需求。交给 AI 时，让它先读 `AGENTS.md`，并说明你是哪一位组员。

## 本地看一眼

1. 服务：进入 `server/`，按 [server/README.md](server/README.md) 安装依赖并运行 `run.py`。地址是 `http://127.0.0.1:8000`。
2. 小程序：用微信开发者工具打开 `miniprogram/`。浏览器预览可在该目录执行 `py -m http.server 8770`，打开 `http://127.0.0.1:8770/preview.html`。预览页只由张天慧改。
3. 管理端：在 `admin/` 执行 `py -m http.server 8772`，打开 `http://127.0.0.1:8772/`。任意非空账号和密码可以进入。

不要提交数据库文件、`.env`、`node_modules/` 和微信的 `project.private.config.json`。
