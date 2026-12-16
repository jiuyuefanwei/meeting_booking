const assert = require("node:assert/strict");
const test = require("node:test");
const api = require("../pages/rooms/api.js");
const model = require("../pages/rooms/model.js");

const TODAY = "2026-12-03";
const NOW = "2026-12-03T09:53";

const API_ROOMS = [
  { name: "7060", room_type: "待确认", capacity: 8, capacity_label: "8人以内", bookable: true },
  { name: "7081", room_type: "待确认", capacity: 10, capacity_label: "10人以内", bookable: true },
  { name: "7091", room_type: "待确认", capacity: 10, capacity_label: "10人以内", bookable: true, door_password: "709191" },
  { name: "7119", room_type: "待确认", capacity: 70, capacity_label: "70人以内", bookable: true },
  { name: "7052", room_type: "会议室", capacity: 40, capacity_label: "40人以内", bookable: true },
  { name: "7117", room_type: "面试厅", capacity: null, capacity_label: "面试厅", bookable: false }
];

const API_BOOKING = {
  id: "r1",
  room: "7091",
  start: "2026-12-03T14:00+08:00",
  end: "2026-12-03T16:00+08:00",
  booker_name: "张老师",
  qq: "10086001",
  reason: "计科 2 班班会"
};

function fakeRequest(calls, options) {
  calls.push(options);
  if (options.path === "/api/rooms") {
    return Promise.resolve(API_ROOMS);
  }
  if (options.method === "POST") {
    return Promise.resolve(Object.assign({ id: "r9" }, options.data));
  }
  if (options.data && options.data.room === "7091") {
    return Promise.resolve([API_BOOKING]);
  }
  return Promise.resolve([]);
}

test("room page asks each room for 08:00-22:00 and keeps the server fields", async function () {
  const calls = [];
  const loaded = await api.loadDay(function (options) {
    return fakeRequest(calls, options);
  }, model.initialState(TODAY));
  assert.equal(calls[0].path, "/api/rooms");
  assert.equal(calls[0].method, "GET");
  assert.equal(calls.filter(function (call) { return call.path === "/api/borrowers"; }).length, 1);
  const reservationCalls = calls.filter(function (call) { return call.path === "/api/reservations"; });
  assert.equal(reservationCalls.length, 6);
  reservationCalls.forEach(function (call) {
    assert.equal(call.data.from, "2026-12-03T08:00+08:00");
    assert.equal(call.data.to, "2026-12-03T22:00+08:00");
  });
  assert.deepEqual(loaded.timeline.map(function (room) {
    return room.name;
  }), ["7060", "7081", "7091", "7119", "7052", "7117"]);
  const room = loaded.timeline[2];
  assert.equal(room.timelineLabel, "10人以内");
  assert.equal(room.events.length, 1);
  assert.equal(room.events[0].blockText, "计科 2 班班会");
  assert.equal(room.events[0].left, "42.857%");
  assert.equal(Object.prototype.hasOwnProperty.call(loaded.roomList[2], "door_password"), false);
  assert.equal(loaded.roomList[4].filterLabel, "会议室 · 40人以内");
  assert.equal(loaded.roomList[5].timelineLabel, "面试厅");
  assert.equal(loaded.roomList[5].filterLabel, "面试厅");
  assert.equal(loaded.roomList[5].bookable, false);
  const detail = model.openEvent(loaded, "r1").detail;
  assert.equal(detail.qq, "10086001");
  assert.equal(detail.reason, "计科 2 班班会");
  const tomorrow = await api.loadDay(function (options) {
    return fakeRequest(calls, options);
  }, model.selectDay(loaded, "2026-12-04"));
  assert.equal(tomorrow.timeline[2].events.length, 0);
});

test("submit posts the card and shows the server message unchanged", async function () {
  const calls = [];
  const page = model.setCard(model.openFromTimeline(model.initialState(TODAY), "7081"), {
    start: "16:00",
    end: "17:00",
    reason: "补课"
  });
  const saved = await api.submitDay(function (options) {
    return fakeRequest(calls, options);
  }, page, NOW);
  const post = calls.filter(function (call) {
    return call.method === "POST";
  })[0];
  assert.deepEqual(post.data, {
    room: "7081",
    booker_account: "T1001",
    booker_name: "张老师",
    qq: "10086001",
    reason: "补课",
    start: "2026-12-03T16:00+08:00",
    end: "2026-12-03T17:00+08:00"
  });
  assert.equal(saved.created, true);
  assert.equal(saved.state.card, null);

  const empty = await api.submitDay(function () {
    throw new Error("should not request");
  }, model.openFromTimeline(model.initialState(TODAY), "7081"), NOW);
  assert.equal(empty.state.error, "请填写借用原因");
  assert.equal(empty.created, false);

  const occupied = await api.submitDay(function (options) {
    if (options.method === "POST") {
      return Promise.reject({ message: "该时段已被占用" });
    }
    return fakeRequest([], options);
  }, page, NOW);
  assert.equal(occupied.state.error, "该时段已被占用");
  assert.equal(occupied.state.card.room, "7081");
  assert.equal(occupied.created, false);
});

test("a missing token surfaces 登录失败 and does not ask for a past day", async function () {
  const failed = await api.loadDay(function () {
    return Promise.reject({ message: "登录失败" });
  }, model.initialState(TODAY));
  assert.equal(failed.error, "登录失败");
  let called = false;
  const past = await api.loadDay(function () {
    called = true;
    return Promise.resolve([]);
  }, Object.assign({}, model.initialState(TODAY), { today: "2026-12-04", selected: "2026-12-03" }));
  assert.equal(called, false);
  assert.equal(past.selected, "2026-12-03");
});
