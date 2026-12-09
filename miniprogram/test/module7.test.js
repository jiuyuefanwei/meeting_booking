const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const session = require("../pages/login/session.js");
const reservations = require("../pages/reservations/model.js");
const me = require("../pages/me/model.js");
const admin = require("../../admin/src/demo.js");

const MINE = {
  id: "r1",
  room: "7091",
  reason: "计科 2 班班会",
  start: "2026-12-03T14:00+08:00",
  end: "2026-12-03T16:00+08:00",
  status: "未签到"
};

test("login stores the session and keeps the server failure text", async function () {
  const calls = [];
  const next = await session.login(function (options) {
    calls.push(options);
    return Promise.resolve({
      token: "tok",
      account: "T1001",
      name: "张老师",
      role: "teacher",
      is_student_admin: false
    });
  }, "T1001", "teacher-pass");
  assert.equal(calls[0].path, "/api/auth/login");
  assert.deepEqual(calls[0].data, { account: "T1001", password: "teacher-pass" });
  assert.equal(next.qq, "10086001");
  const stored = {};
  session.applySession(stored, next);
  assert.equal(stored.token, "tok");
  assert.equal(stored.name, "张老师");
  session.clearSession(stored);
  assert.equal(stored.token, "");
  await assert.rejects(session.login(function () {
    return Promise.reject({ message: "登录失败" });
  }, "T1001", "nope"), function (error) {
    assert.equal(error.message, "登录失败");
    return true;
  });
  const loginPage = fs.readFileSync(path.join(__dirname, "../pages/login/login.wxml"), "utf8");
  assert.equal(loginPage.indexOf("注册") >= 0, false);
});

test("reservation list comes from mine, while cancel password and scan stay local", async function () {
  const calls = [];
  const items = await reservations.loadMine(function (options) {
    calls.push(options);
    return Promise.resolve([MINE]);
  });
  assert.equal(calls[0].path, "/api/reservations/mine");
  assert.equal(items[0].rangeText, "12月3日 14:00–16:00");
  assert.equal(items[0].status, "未签到");
  const cancelled = reservations.applyLocal(items, reservations.cancel(reservations.emptyLocal(), "r1"));
  assert.equal(cancelled.length, 0);
  const wrong = reservations.scan(reservations.emptyLocal(), items[0], "7060");
  assert.equal(wrong.error, "空间不符");
  assert.equal(wrong.matched, false);
  const right = reservations.scan(reservations.emptyLocal(), items[0], "7091");
  assert.equal(reservations.applyLocal(items, right.local)[0].status, "使用中");
  assert.equal(reservations.DOOR_PASSWORD, "70911234#");
  const page = fs.readFileSync(path.join(__dirname, "../pages/reservations/reservations.wxml"), "utf8");
  assert.equal(page.indexOf("还没有预约") >= 0, true);
  assert.equal(page.indexOf("借用原因") >= 0, true);
  assert.equal(fs.readFileSync(path.join(__dirname, "../pages/rooms/rooms.js"), "utf8").indexOf("requireLogin") >= 0, true);
  assert.equal(fs.readFileSync(path.join(__dirname, "../pages/reservations/reservations.js"), "utf8").indexOf("requireLogin") >= 0, true);
  assert.equal(fs.readFileSync(path.join(__dirname, "../pages/me/me.js"), "utf8").indexOf("requireLogin") >= 0, true);
  assert.equal(page.indexOf("签到码") >= 0, false);
  assert.equal(page.indexOf("定位") >= 0, false);
});

test("me and appeal use the local demo record", function () {
  const page = me.profile({ name: "张老师", qq: "10086001", account: "T1001" });
  assert.equal(page.violations, 1);
  assert.equal(page.blacklist, "未停约");
  const markup = fs.readFileSync(path.join(__dirname, "../pages/me/me.wxml"), "utf8");
  assert.equal(markup.indexOf("退出登录") >= 0, true);
  assert.equal(markup.indexOf("排名") >= 0, false);
});

test("admin screens stay on local data", function () {
  let state = admin.createState();
  assert.equal(admin.login(state, "", "x").authed, false);
  state = admin.login(state, "any", "pass");
  assert.equal(state.authed, true);
  assert.equal(state.rows["2026-12-04"][0].status, "未签到");
  state = admin.selectDate(state, "2026-12-01");
  assert.equal(state.rows["2026-12-01"][0].status, "已结束");
  state = admin.selectRow(state, "old");
  const blocked = admin.release(state);
  assert.equal(blocked.error, "请填写原因");
  assert.equal(blocked.rows["2026-12-01"][0].status, "已结束");
  state = admin.release(admin.setRelease(blocked, { releaseReason: "会议改期", markViolation: true }));
  assert.equal(state.rows["2026-12-01"][0].status, "已释放");
  assert.equal(state.rows["2026-12-01"][0].violation, true);
  state = admin.decideAppeal(state, "a1", "已通过");
  assert.equal(state.appeals[0].status, "已通过");
  assert.equal(state.appeals[0].closed, true);
  state = admin.promote(state, "S2001");
  const promoted = state.accounts.filter(function (item) { return item.id === "S2001"; })[0];
  assert.equal(promoted.role === "学生管理员" || promoted.canBook === true, true);
  assert.equal(admin.clearTerm(state).notice, "已清零");
  state = admin.saveRoom(state, "7091");
  assert.equal(state.rooms.filter(function (room) { return room.name === "7091"; })[0].saved, true);
  assert.equal(state.rooms.length, 6);
  const html = fs.readFileSync(path.join(__dirname, "../../admin/index.html"), "utf8");
  assert.equal(html.indexOf("强制释放") >= 0, true);
  assert.equal(html.indexOf("本学期次数清零") >= 0, true);
});
