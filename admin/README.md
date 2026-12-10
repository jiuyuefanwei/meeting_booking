# admin

管理网页，由陈虹宇和王嘉苗一起修改。版式和四个栏目以 [组员规范](../docs/组员规范.md) 第 10 节为准。交给 AI 时先让它读 [AGENTS.md](../AGENTS.md)。陈虹宇做登录、导航、管理预约申请和会议室管理。王嘉苗做申诉审核与处理和用户权限管理。不要新增服务接口。

在本目录执行 `py -m http.server 8772`，浏览器打开 `http://127.0.0.1:8772/`。

登录铺满窗口：左边学校照片，右边表单，不用居中卡片。进入后左侧导航和右侧白色工作区都落到窗口底部，短内容下面不能空出半屏。数据放在浏览器本地。可以新增和编辑空间，可以处理反馈和用户。不要在这里提交小程序上的预约。

## 陈虹宇部分的交接

登录、导航、预约管理和空间管理的视图在 `src/console-views.js`，样式在 `src/console.css`，本地数据逻辑在 `src/console.js`。申诉、用户权限的原有视图和事件仍在 `index.html`，对应数据方法仍在 `src/demo.js`，本次未重写。

空间与预约释放结果存放在 `localStorage` 的 `meeting-booking:admin-console:v1`，不保存登录密码或另外两栏的数据，不与小程序或服务同步。默认选中明天的两条演示预约，历史演示记录保留；到达预约结束时间后不能再释放。释放记录包含原因、操作者、时间及是否记一次违约；不会重复释放。空间编辑保持稳定 `id`，更名时同步管理端本地预约引用。

学校照片未提供时左侧为规范要求的纯色。组长放入 `images/school.jpg` 后，在 `src/console.css` 的 `.school-photo` 上设置 `--school-photo: url("../images/school.jpg")` 即可启用。空间封面沿用仓库现有六张图片，复制至管理端图片目录，以便单独启动 `admin/` 时正常加载。

本地逻辑测试：在仓库根目录执行 `node --test admin/test/console.test.js`。无需安装依赖。

浏览器验收脚本：`node admin/test/browser-check.cjs`（需已安装 Playwright 及 Chromium）。也可通过 `PLAYWRIGHT_MODULE` 指定现有 Playwright 模块路径；`ADMIN_SCREENSHOT_DIR` 可指定截图输出目录。该脚本启动临时本地静态服务，使用独立浏览器上下文，不会污染实际演示数据。
