# server

登录、空间、预约、签到、取消、反馈和用户权限都在这里。字段和失败句见 [docs/接口.md](../docs/接口.md)。行为见 [docs/需求规格说明书.md](../docs/需求规格说明书.md)。

## 启动

在本目录执行：

```text
py -3.9 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe run.py
```

服务监听 `http://127.0.0.1:8000`。数据库出现在 `data/app.db`，不要提交。

检查接口：

```text
.\.venv\Scripts\python.exe -m pytest tests -q
```
