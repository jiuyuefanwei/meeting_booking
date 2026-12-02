# 计算机学院 7 楼会议室预定

教师和学生管理员用微信小程序预约计算机学院 7 楼教室。学院管理员用网页处理账号、申诉和异常。业务规则以 [需求规格说明书](docs/需求规格说明书.md) 为准。

当前是一周半原型阶段：登录、教室清单和预约冲突会做成真接口；签到、违约、申诉和管理员页面先做成可点击界面。代码目录里还只有说明，还不能运行。

## 文档

| 文件 | 作用 |
| --- | --- |
| [docs/需求规格说明书.md](docs/需求规格说明书.md) | 需求。改规则只改这里，由组长合并 |
| [specs/001-book-floor7-rooms/plan.md](specs/001-book-floor7-rooms/plan.md) | 本期范围、界面模块、分工 |
| [specs/001-book-floor7-rooms/quickstart.md](specs/001-book-floor7-rooms/quickstart.md) | 演示时怎么点 |
| [specs/001-book-floor7-rooms/contracts/http-api.md](specs/001-book-floor7-rooms/contracts/http-api.md) | 本期真接口。基址 `http://127.0.0.1:8000`，字段名以这一份为准 |
| [docs/原型界面说明.md](docs/原型界面说明.md) | 每一页的样子、文案和演示数据。照着做界面 |
| [docs/用户流程.md](docs/用户流程.md) | 登录、预约、签到、申诉和管理员怎么走，失败停在哪 |

`specs/001-book-floor7-rooms/` 是规格目录的名字，不是 Git 分支名。

## 目录

| 目录 | 内容 |
| --- | --- |
| `server/` | 登录、教室、预约冲突 |
| `miniprogram/` | 小程序三个标签：教室、预约、我的 |
| `admin/` | 管理网页四个侧栏：预约、申诉、账号、教室 |

一个人负责自己的页面。先看 [原型界面说明](docs/原型界面说明.md) 里自己的第一页，再看 [计划里的先后顺序](specs/001-book-floor7-rooms/plan.md)。组长负责审查和合并。

## 协作

`main` 是唯一的集成分支，始终保持能交给别人看的状态。

1. 从 `main` 拉自己的分支，分支名用目录加短说明，例如 `server-login`、`miniprogram-rooms`。
2. 只改自己领的目录。接口以 `contracts/http-api.md` 为准，不在分支里另定字段。
3. 用 Pull Request 合并回 `main`。组长看过再合并。
4. 一个模块对应一个 Issue。做完在 PR 里写上对应的 Issue。

需求变更先改说明书，再改计划和接口，然后才改代码。不要在代码分支里偷偷改规则。

不要提交数据库文件、`.env`、`node_modules/` 和微信的 `project.private.config.json`。
