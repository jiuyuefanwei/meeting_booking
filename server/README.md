# server

本期接口：登录、退出、空间清单、某日占用、我的预约、提交预约。字段和失败句见仓库根目录的 `docs/接口.md`。不要新增接口。

签到、取消、门锁密码、反馈、空间编辑和用户权限不在这里实现。

## 启动

在本目录执行：

```text
py -3.9 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe run.py
```

服务监听 `http://127.0.0.1:8000`。数据库出现在 `data/app.db`，不要提交。

检查现有接口：

```text
.\.venv\Scripts\python.exe -m pytest tests -q
```
