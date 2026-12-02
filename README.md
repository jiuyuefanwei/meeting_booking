# 计算机学院 7 楼会议室预定

教师和学生管理员用微信小程序预约 7 楼教室，学院管理员用网页处理账号和异常。业务规则以说明书为准。

## 先读这些

| 文件 | 作用 |
| --- | --- |
| [docs/需求规格说明书.md](docs/需求规格说明书.md) | 唯一的需求。改规则只改这里 |
| [specs/001-book-floor7-rooms/plan.md](specs/001-book-floor7-rooms/plan.md) | 一周半原型的范围、模块和分工 |
| [specs/001-book-floor7-rooms/quickstart.md](specs/001-book-floor7-rooms/quickstart.md) | 演示时怎么点 |
| [specs/001-book-floor7-rooms/contracts/http-api.md](specs/001-book-floor7-rooms/contracts/http-api.md) | 本期真接口 |

## 目录

| 目录 | 谁在里面工作 |
| --- | --- |
| `server/` | 登录、教室、预约冲突 |
| `miniprogram/` | 小程序三个标签：教室、预约、我的 |
| `admin/` | 管理网页四个侧栏：预约、申诉、账号、教室 |
| `docs/` | 说明书 |
| `specs/001-book-floor7-rooms/` | 计划、数据模型和接口 |

代码目录里目前只有说明，还没有实现。

## 协作

当前分支是 `001-book-floor7-rooms`。功能做在这个分支上，再合并到主分支。

不要提交数据库文件、`.env`、`node_modules/` 和微信的 `project.private.config.json`。
