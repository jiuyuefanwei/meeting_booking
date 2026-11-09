<!--
Sync Impact Report
- Version change: unversioned template → 1.0.0
- Bump rationale: initial ratification; no prior principles existed to amend.
- Modified principles:
  - [PRINCIPLE_1_NAME] → I. 范围仅限计算机学院 7 楼
  - [PRINCIPLE_2_NAME] → II. 身份凭证与登录口令分离
  - [PRINCIPLE_3_NAME] → III. 签到码仅对借用者可见
  - [PRINCIPLE_4_NAME] → IV. 签到成功只认借用者本人
  - [PRINCIPLE_5_NAME] → V. 超时从预约开始时刻起算
- Added sections:
  - 范围与数据边界
  - 规格驱动与验收
- Removed sections: none (template placeholders replaced)
- Templates reviewed:
  - .specify/templates/plan-template.md ✅ aligned (Constitution Check remains a plan-time gate)
  - .specify/templates/spec-template.md ✅ aligned (no mandatory section added or removed)
  - .specify/templates/tasks-template.md ✅ aligned (story-based tasks still match)
  - .specify/templates/commands/*.md ⚠ absent; no command templates to update
  - README.md / docs/quickstart.md ⚠ not present
- Deferred TODOs: none
-->

# 计算机学院 7 楼会议室预定系统 Constitution

## Core Principles

### I. 范围仅限计算机学院 7 楼

系统只处理计算机学院 7 楼会议室的查询、预定、取消、签到和释放。
其他楼层、其他学院的房间，以及全校统一预约，不在本系统内实现。
会议室名称和可容纳人数是系统内已有资料，本系统不提供会议室档案的新增与删除。

### II. 身份凭证与登录口令分离

教师 MUST 使用工号登录，学生组织者 MUST 使用学号登录。
学生组织者是已经具备预定资格的活动组织同学，不是全体学生。
密码只用于登录预定系统。现场签到不得要求输入登录密码。
账号由学院事先开通。本系统不提供自助注册，也不提供资格审批。

### III. 签到码仅对借用者可见

预定成功时系统 MUST 生成签到码。
该签到码只允许这条预定的借用者在本人的预定详情中查看。
其他师生、同一会议室的其他预约者，都不得看到这条签到码。
预定被取消或因超时释放后，签到码 MUST 作废，之后不得再被查看或使用。

### IV. 签到成功只认借用者本人

现场签到成功的条件只有两条同时成立：身份是该预定的借用者，且签到码与该预定一致。
身份可以输入学号或工号，也可以刷校园卡。刷校园卡只代替输入学号或工号，不代替签到码。
系统 MUST NOT 把「至少两人刷卡」作为签到成功条件。
不到两个人到场，只要借用者本人完成上述核验，签到仍然成功，会议室不得因此被释放。

### V. 超时从预约开始时刻起算

15 分钟从预约开始时刻起算，不从提交预定的时刻起算。
开始后满 15 分钟仍未签到成功时，系统 MUST 释放该会议室，时段恢复空闲，签到码作废。
15 分钟内已经签到成功的预定，不得再因这条超时规则被释放。
已被借用者取消的预定，不得再次被超时处理。

## 范围与数据边界

系统只保存和使用完成预定、签到、释放所必需的数据：账号（工号或学号、密码、角色）、会议室（名称、可容纳人数）、预定（借用原因、起止时间、状态、签到码）。
可容纳人数用于帮助预约者选择房间。预约者不必另行填写预计人数，系统也不得用预计人数拒绝一次空闲预定。
首尾刚好相接的两段预定视为不重叠，两段都可以成立。
借用者可以取消本人尚未签到成功的预定；已经签到成功的预定不得取消。

## 规格驱动与验收

功能是否完成，以规格中的验收场景为准，不以临时对话中的口头补充为准。
规格尚未写明的行为不得自行实现。技术选型只出现在实现计划中，不得写进规格来改变业务规则。
任何与本宪法冲突的实现都不得合并。计划阶段的 Constitution Check MUST 逐条核对以上五条原则。

## Governance

本宪法高于后续规格、计划、任务和代码中的临时约定。冲突时以本宪法为准。
修订 MUST 更新版本号、最后修订日期，并在文首同步影响说明中记录变更。
版本规则：不兼容地删除或重定义原则升主版本；新增原则或显著扩展约束升次版本；措辞澄清升修订号。
初次采纳版本为 1.0.0。日期采用 ISO 格式 YYYY-MM-DD。
评审时 MUST 确认改动没有放宽范围、签到码可见性、签到成功条件和超时释放规则。

**Version**: 1.0.0 | **Ratified**: 2026-11-09 | **Last Amended**: 2026-11-09
