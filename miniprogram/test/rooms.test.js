const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const model = require("../pages/rooms/model.js");

const TODAY = "2026-12-03";
const NOW = "2026-12-03T09:53";

function state() {
  return model.initialState(TODAY);
}

test("timeline opens on today and places the demo block like the prototype", function () {
  const page = state();
  assert.equal(page.view, "timeline");
  assert.equal(page.selected, TODAY);
  assert.equal(page.dateLine, "12月3日 周四");
  assert.equal(page.weekLabel, "11月30日 – 12月6日");
  assert.equal(page.week.length, 7);
  assert.equal(page.canPrev, false);
  assert.equal(page.week[3].weekday, "四");
  assert.equal(model.shiftWeek(page, -1).selected, TODAY);
  assert.equal(model.shiftWeek(page, 1).selected, "2026-12-07");
  assert.deepEqual(page.hours.map(function (mark) { return mark.label; }), ["8:00", "10:00", "14:00", "16:00", "18:00", "20:00"]);
  assert.equal(page.hours[0].left, "0.000%");
  assert.equal(page.hours[1].left, "14.286%");
  assert.equal(page.hours[4].left, "71.429%");
  assert.equal(page.hours[5].left, "85.714%");
  assert.deepEqual(
    page.timeline.map(function (room) {
      return room.name + " " + room.timelineLabel;
    }),
    ["7060 8人以内", "7081 10人以内", "7091 10人以内", "7119 70人以内", "7052 40人以内", "7117 面试厅"]
  );
  const meeting = page.timeline.filter(function (room) { return room.name === "7091"; })[0];
  assert.equal(meeting.events.length, 3);
  assert.equal(meeting.events[1].blockText, "班会");
  assert.deepEqual(model.eventBox("14:00", "16:00"), { left: "42.857%", width: "14.286%" });
  assert.equal(meeting.bookable, true);
  assert.equal(page.timeline[5].bookable, false);
  const tomorrow = model.selectDay(page, "2026-12-04");
  assert.equal(tomorrow.timeline[0].events.length, 0);
  assert.equal(model.selectDay(page, "2026-12-02").selected, TODAY);
  assert.equal(page.days[0].past, true);
  assert.equal(page.days.some(function (day) {
    return day.date === "2026-12-17";
  }), true);
  assert.equal(page.days.some(function (day) {
    return day.date === "2026-12-18";
  }), false);
});

test("time filter keeps only rooms free in that range", function () {
  const page = state();
  assert.equal(page.filterTimeText, "时间不限");
  assert.equal(page.timeline.length, 6);
  assert.equal(page.headcountText, "人数");
  const filtered = model.setFilter(page, { filterStart: "14:00", filterEnd: "16:00" });
  assert.equal(filtered.filterTimeText, "14:00–16:00");
  assert.deepEqual(filtered.timeline.map(function (room) {
    return room.name;
  }), ["7060", "7081", "7119", "7052"]);
  const cleared = model.setFilter(filtered, { filterStart: "", filterEnd: "" });
  assert.equal(cleared.timeline.length, 6);
  assert.equal(cleared.timeline.filter(function (room) { return room.name === "7091"; })[0].events.length, 3);
  const byCount = model.setFilter(filtered, { band: "10" });
  assert.equal(byCount.headcountText, "10人以内");
  assert.deepEqual(byCount.timeline.map(function (room) {
    return room.name;
  }), ["7060", "7081"]);
  const medium = model.setFilter(page, { band: "30" });
  assert.deepEqual(medium.timeline.map(function (room) {
    return room.name;
  }), ["7052"]);
  const byType = model.setFilter(page, { roomType: "作业教室" });
  assert.deepEqual(byType.timeline.map(function (room) {
    return room.name;
  }), ["7052"]);
});

test("event opens borrower details and the two card entries differ only by time", function () {
  const page = state();
  const detail = model.openEvent(page, "r1");
  assert.deepEqual(detail.detail, {
    timeText: "12月3日 14:00–16:00",
    bookerName: "张老师",
    qq: "10086001",
    reason: "计科 2 班班会"
  });
  assert.equal(Object.prototype.hasOwnProperty.call(detail.detail, "doorPassword"), false);
  assert.equal(model.openFromTimeline(page, "7117").card, null);
  const empty = model.openFromTimeline(page, "7060");
  assert.equal(empty.card.room, "7060");
  assert.equal(empty.card.start, "");
  assert.equal(empty.card.end, "");
  assert.equal(empty.card.bookerName, "张老师");
  assert.equal(empty.card.bookerAccount, "T1001");
  assert.equal(empty.card.qq, "10086001");
  const choosing = model.openBorrower(empty);
  const switched = model.pickBorrower(choosing, "S2002");
  assert.equal(switched.sheet, "borrower");
  assert.equal(switched.card.bookerName, "张老师");
  assert.equal(model.pickBorrower(choosing, "S2003").borrowerPick, "T1001");
  assert.equal(model.setBorrowerQuery(choosing, "赵").borrowers[0].tag, "未开通");
  const confirmed = model.confirmBorrower(switched);
  assert.equal(confirmed.sheet, "");
  assert.equal(confirmed.card.bookerName, "王同学");
  assert.equal(confirmed.card.qq, "10086003");
  const ranged = model.setFilter(page, { filterStart: "14:00", filterEnd: "16:00" });
  const filled = model.openFromTimeline(ranged, "7060");
  assert.equal(filled.card.start, "14:00");
  assert.equal(filled.card.end, "16:00");
  const blocked = model.openFromTimeline(ranged, "7091");
  assert.equal(blocked.card, null);
  assert.equal(model.openBusy(model.setView(page, "filter"), "r1").detail.qq, "10086001");
});

test("card submit uses the required messages and keeps an adjacent booking", function () {
  const page = model.openFromTimeline(model.setFilter(state(), { filterStart: "14:00", filterEnd: "16:00" }), "7081");
  assert.equal(model.submitCard(model.setCard(page, { bookerName: "  " }), NOW).error, "请填写借用者");
  assert.equal(model.submitCard(model.setCard(page, { qq: "" }), NOW).error, "请填写QQ");
  assert.equal(model.submitCard(page, NOW).error, "请填写借用原因");
  const overlap = model.submitCard(
    model.setCard(model.openFromTimeline(state(), "7091"), { start: "15:00", end: "16:30", reason: "补课" }),
    NOW
  );
  assert.equal(overlap.error, "该时段已被占用");
  const illegal = model.submitCard(
    model.setCard(page, { start: "16:00", end: "14:00", reason: "补课" }),
    NOW
  );
  assert.equal(illegal.error, "时间不合法");
  const saved = model.submitCard(model.setCard(page, { start: "16:00", end: "17:00", reason: "补课" }), NOW);
  assert.equal(saved.error, "");
  assert.equal(saved.card, null);
  assert.equal(saved.bookings.length, state().bookings.length + 1);
  assert.equal(model.toggleHelp(state()).helpOpen, true);
  assert.equal(model.HELP, "当有更紧急的事项需要借用会议室时，可以联系原借用者进行沟通协商");
});

test("time wheel keeps an invalid pair out of the filter and headcount can be cleared", function () {
  const opened = model.openFilterSheet(model.setFilter(state(), { filterStart: "16:00" }), "end");
  const rejected = model.confirmFilterTime(opened, "14", "00");
  assert.equal(rejected.sheetError, "结束时间要晚于开始时间");
  assert.equal(rejected.filterEnd, "");
  const accepted = model.confirmFilterTime(opened, "18", "00");
  assert.equal(accepted.filterEnd, "18:00");
  assert.equal(accepted.sheet, "");
  const booked = model.openFromTimeline(model.setFilter(state(), { filterStart: "14:00", filterEnd: "16:00" }), "7060");
  const cardWheel = model.openCardTime(booked, "end");
  const moved = model.confirmFilterTime(cardWheel, "18", "00");
  assert.equal(moved.card.end, "18:00");
  assert.equal(moved.card.start, "14:00");
  assert.equal(moved.filterEnd, "16:00");
  assert.equal(moved.sheet, "");
  const picked = model.setFilter(state(), { band: "10", roomType: "作业教室" });
  assert.equal(model.setFilter(picked, { band: "" }).headcountText, "人数");
  assert.equal(model.setFilter(picked, { roomType: "全部" }).typeText, "类型");
});

test("room page markup follows the prototype copy and does not draw another tab bar", function () {
  const wxml = fs.readFileSync(path.join(__dirname, "../pages/rooms/rooms.wxml"), "utf8");
  const wxss = fs.readFileSync(path.join(__dirname, "../pages/rooms/rooms.wxss"), "utf8");
  ["开始时间", "结束时间", "10人以内", "30-40人", "70人以内", "点击色块，查看借用者详情", "data-side=\"start\"", "data-side=\"end\"", "借用者", "姓名、学号或工号", "借用原因", "请填写借用原因", "不限"].forEach(function (text) {
    assert.equal(wxml.indexOf(text) >= 0, true, text);
  });
  assert.equal(wxml.indexOf("mode=\"time\"") >= 0, false);
  ["清除", "确定", "class=\"win\"", "data-kind=\"band\"", "data-kind=\"type\""].forEach(function (text) {
    assert.equal(wxml.indexOf(text) >= 0, true, text);
  });
  assert.equal(wxml.indexOf("class=\"tool\"") < wxml.indexOf("class=\"hours\""), true);
  assert.equal(wxml.indexOf("blockText") >= 0, false);
  assert.equal(wxml.indexOf("门锁") >= 0, false);
  assert.equal(wxml.indexOf("签到码") >= 0, false);
  assert.equal(wxss.indexOf("#3e7c86") >= 0, true);
  assert.equal(wxss.indexOf("#005767") >= 0, true);
  assert.equal(wxss.indexOf(".filters") >= 0, true);
});
