const AXIS_START = 8 * 60;
const AXIS_SPAN = 14 * 60;
const HOURS = [8, 10, 14, 16, 18, 20].map(function (hour) {
  return {
    label: hour + ":00",
    left: (((hour * 60 - AXIS_START) / AXIS_SPAN) * 100).toFixed(3) + "%",
    anchor: hour <= 10 ? "start" : "mid"
  };
});
const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];
const TYPES = ["全部", "会议室", "面试厅"];
const BANDS = [
  { id: "", label: "不限" },
  { id: "10", label: "10人以内" },
  { id: "30", label: "30-40人" },
  { id: "70", label: "70人以内" }
];
const WHEEL_HOURS = ["08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22"];
const WHEEL_MINUTES = ["00", "30"];

const PHOTOS = {
  "7091": "/images/rooms/7091.jpg",
  "7060": "/images/rooms/7060.jpg",
  "7081": "/images/rooms/7081.jpg",
  "7119": "/images/rooms/7119.jpg",
  "7052": "/images/rooms/7052.jpg",
  "面试厅": "/images/rooms/interview.jpg",
  "7117": "/images/rooms/7117.jpg"
};

const ROOMS = [
  { name: "7060", timelineLabel: "8人以内", filterLabel: "8人以内", roomType: "待确认", capacity: 8, bookable: true },
  { name: "7081", timelineLabel: "10人以内", filterLabel: "10人以内", roomType: "待确认", capacity: 10, bookable: true },
  { name: "7091", timelineLabel: "10人以内", filterLabel: "10人以内", roomType: "待确认", capacity: 10, bookable: true },
  { name: "7119", timelineLabel: "70人以内", filterLabel: "70人以内", roomType: "待确认", capacity: 70, bookable: true },
  { name: "7052", timelineLabel: "40人以内", filterLabel: "会议室 · 40人以内", roomType: "会议室", capacity: 40, bookable: true },
  { name: "7117", timelineLabel: "面试厅", filterLabel: "面试厅", roomType: "面试厅", capacity: null, bookable: false }
];

const DEMO_BOOKINGS = [
  { id: "r2", room: "7091", date: "2026-12-03", start: "08:30", end: "10:30", bookerName: "王同学", qq: "10086003", reason: "考研答疑", blockText: "考研答疑", busyText: "王同学 · 考研答疑" },
  { id: "r1", room: "7091", date: "2026-12-03", start: "14:00", end: "16:00", bookerName: "张老师", qq: "10086001", reason: "计科 2 班班会", blockText: "班会", busyText: "张老师 · 班会" },
  { id: "r3", room: "7091", date: "2026-12-03", start: "18:00", end: "19:30", bookerName: "张老师", qq: "10086001", reason: "年级组会", blockText: "年级组会", busyText: "张老师 · 年级组会" },
  { id: "r4", room: "7060", date: "2026-12-03", start: "10:00", end: "12:00", bookerName: "张老师", qq: "10086001", reason: "论文讨论", blockText: "论文讨论", busyText: "张老师 · 论文讨论" },
  { id: "r5", room: "7081", date: "2026-12-03", start: "08:00", end: "09:30", bookerName: "王同学", qq: "10086003", reason: "课程答疑", blockText: "课程答疑", busyText: "王同学 · 课程答疑" },
  { id: "r6", room: "7119", date: "2026-12-03", start: "09:00", end: "11:00", bookerName: "张老师", qq: "10086001", reason: "讲座试讲", blockText: "讲座试讲", busyText: "张老师 · 讲座试讲" },
  { id: "r7", room: "7052", date: "2026-12-03", start: "19:00", end: "21:00", bookerName: "王同学", qq: "10086003", reason: "作业辅导", blockText: "作业辅导", busyText: "王同学 · 作业辅导" },
  { id: "r8", room: "7091", date: "2026-12-04", start: "09:00", end: "11:00", bookerName: "张老师", qq: "10086001", reason: "补课", blockText: "补课", busyText: "张老师 · 补课" },
  { id: "r9", room: "7060", date: "2026-12-07", start: "09:00", end: "11:00", bookerName: "张老师", qq: "10086001", reason: "晨会", blockText: "晨会", busyText: "张老师 · 晨会" },
  { id: "r10", room: "7091", date: "2026-12-07", start: "14:00", end: "16:00", bookerName: "王同学", qq: "10086003", reason: "项目例会", blockText: "项目例会", busyText: "王同学 · 项目例会" },
  { id: "r11", room: "7119", date: "2026-12-07", start: "10:30", end: "12:00", bookerName: "王同学", qq: "10086003", reason: "班导师见面", blockText: "班导师见面", busyText: "王同学 · 班导师见面" },
  { id: "r12", room: "7052", date: "2026-12-07", start: "18:00", end: "20:00", bookerName: "张老师", qq: "10086001", reason: "晚自习", blockText: "晚自习", busyText: "张老师 · 晚自习" },
  { id: "r13", room: "7119", date: "2026-12-08", start: "15:00", end: "17:00", bookerName: "张老师", qq: "10086001", reason: "学术报告", blockText: "学术报告", busyText: "张老师 · 学术报告" },
  { id: "r14", room: "7052", date: "2026-12-10", start: "15:00", end: "17:00", bookerName: "王同学", qq: "10086003", reason: "课程设计", blockText: "课程设计", busyText: "王同学 · 课程设计" },
  { id: "r15", room: "7060", date: "2026-12-14", start: "08:30", end: "10:00", bookerName: "张老师", qq: "10086001", reason: "答辩预演", blockText: "答辩预演", busyText: "张老师 · 答辩预演" }
];

const DEMO_USER = { account: "T1001", bookerName: "张老师", qq: "10086001" };
const ROSTER = [
  { account: "T1001", name: "张老师", qq: "10086001", opened: true, blacklist: false },
  { account: "S2001", name: "李同学", qq: "10086002", opened: true, blacklist: false },
  { account: "S2002", name: "王同学", qq: "10086003", opened: true, blacklist: false },
  { account: "S2003", name: "陈同学", qq: "10086004", opened: true, blacklist: true },
  { account: "S2004", name: "赵同学", qq: "", opened: false, blacklist: false }
];
const HELP = "当有更紧急的事项需要借用会议室时，可以联系原借用者进行沟通协商";

function pad(value) {
  return String(value).padStart(2, "0");
}

function todayIso(date) {
  return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
}

function shiftDate(iso, days) {
  const parts = iso.split("-");
  const utc = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) + days));
  return utc.getUTCFullYear() + "-" + pad(utc.getUTCMonth() + 1) + "-" + pad(utc.getUTCDate());
}

function dayNumber(iso) {
  return Number(iso.slice(8, 10));
}

function weekdayOf(iso) {
  const parts = iso.split("-");
  const utc = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  return WEEKDAYS[utc.getUTCDay()];
}

function monthDay(iso) {
  return Number(iso.slice(5, 7)) + "月" + Number(iso.slice(8, 10)) + "日";
}

function mondayOf(iso) {
  const index = WEEKDAYS.indexOf(weekdayOf(iso));
  const back = index === 0 ? 6 : index - 1;
  return shiftDate(iso, -back);
}

function photoOf(name) {
  return PHOTOS[name] || "";
}

function minutes(clock) {
  const parts = clock.split(":");
  return Number(parts[0]) * 60 + Number(parts[1]);
}

function eventBox(start, end) {
  const leftMin = Math.max(minutes(start), AXIS_START);
  const rightMin = Math.min(minutes(end), AXIS_START + AXIS_SPAN);
  if (rightMin <= leftMin) {
    return null;
  }
  return {
    left: (((leftMin - AXIS_START) / AXIS_SPAN) * 100).toFixed(3) + "%",
    width: (((rightMin - leftMin) / AXIS_SPAN) * 100).toFixed(3) + "%"
  };
}

function overlaps(start, end, otherStart, otherEnd) {
  return start < otherEnd && end > otherStart;
}

function clockOk(clock) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(clock);
}

function timeError(date, start, end, nowIso) {
  if (!clockOk(start) || !clockOk(end) || end <= start) {
    return "时间不合法";
  }
  if (minutes(start) < 8 * 60 || minutes(end) > 22 * 60 || minutes(end) - minutes(start) > 8 * 60) {
    return "时间不合法";
  }
  const nowDate = nowIso.slice(0, 10);
  const nowClock = nowIso.slice(11, 16);
  if (date < nowDate || (date === nowDate && start < nowClock)) {
    return "时间不合法";
  }
  if (date > shiftDate(nowDate, 14)) {
    return "时间不合法";
  }
  return "";
}

function buildDays(today, selected) {
  const days = [];
  for (let offset = -2; offset <= 14; offset += 1) {
    const date = shiftDate(today, offset);
    days.push({
      date: date,
      weekday: offset === 0 ? "今天" : weekdayOf(date),
      dayNum: dayNumber(date),
      past: offset < 0,
      disabled: offset < 0 || offset > 14,
      selected: date === selected
    });
  }
  return days;
}

function roomsOf(state) {
  return state.roomList || ROOMS;
}

function roomByName(state, name) {
  const rooms = roomsOf(state);
  for (let i = 0; i < rooms.length; i += 1) {
    if (rooms[i].name === name) {
      return rooms[i];
    }
  }
  return null;
}

function cardUser(state) {
  if (state.user && state.user.bookerName) {
    return state.user;
  }
  return DEMO_USER;
}

function personTag(person) {
  if (person.blacklist) {
    return "黑名单";
  }
  if (!person.opened) {
    return "未开通";
  }
  return "";
}

function rosterOf(state) {
  return state && state.roster && state.roster.length ? state.roster : ROSTER;
}

function rosterBy(state, account) {
  const roster = rosterOf(state);
  for (let i = 0; i < roster.length; i += 1) {
    if (roster[i].account === account) {
      return roster[i];
    }
  }
  return null;
}

function selfOf(state) {
  const user = cardUser(state);
  const found = rosterBy(state, user.account);
  if (found) {
    return {
      account: found.account,
      name: found.name,
      qq: user.qq || found.qq || "",
      opened: found.opened,
      blacklist: found.blacklist
    };
  }
  return {
    account: user.account || DEMO_USER.account,
    name: user.bookerName,
    qq: user.qq || "",
    opened: true,
    blacklist: false
  };
}

function borrowersOf(state) {
  const query = String(state.borrowerQuery || "").trim().toLowerCase();
  const pick = state.borrowerPick || (state.card && state.card.bookerAccount) || "";
  return rosterOf(state).filter(function (person) {
    if (!query) {
      return true;
    }
    return person.name.toLowerCase().indexOf(query) >= 0 || person.account.toLowerCase().indexOf(query) >= 0;
  }).map(function (person) {
    const tag = personTag(person);
    return {
      account: person.account,
      name: person.name,
      initial: person.name.slice(0, 1),
      tag: tag,
      disabled: tag !== "",
      on: person.account === pick
    };
  });
}

function bookingOn(state, id) {
  for (let i = 0; i < state.bookings.length; i += 1) {
    if (state.bookings[i].id === id) {
      return state.bookings[i];
    }
  }
  return null;
}

function bothTimesOf(state) {
  if (!clockOk(state.filterStart) || !clockOk(state.filterEnd) || state.filterEnd <= state.filterStart) {
    return false;
  }
  return minutes(state.filterStart) >= 8 * 60 && minutes(state.filterEnd) <= 22 * 60;
}

function bandOk(room, band) {
  if (!band) {
    return true;
  }
  if (room.capacity === null) {
    return false;
  }
  if (band === "10") {
    return room.capacity <= 10;
  }
  if (band === "30") {
    return room.capacity >= 30 && room.capacity <= 40;
  }
  if (band === "70") {
    return room.capacity <= 70;
  }
  return true;
}

function bandLabel(band) {
  for (let i = 0; i < BANDS.length; i += 1) {
    if (BANDS[i].id === band) {
      return BANDS[i].label;
    }
  }
  return "人数";
}

function matchesRoom(state, room) {
  if (state.roomType !== "全部" && room.roomType !== state.roomType) {
    return false;
  }
  return bandOk(room, state.band);
}

function busyDuring(state, room) {
  let hit = false;
  state.bookings.forEach(function (booking) {
    if (hit || booking.room !== room.name || booking.date !== state.selected) {
      return;
    }
    if (overlaps(booking.start, booking.end, state.filterStart, state.filterEnd)) {
      hit = true;
    }
  });
  return hit;
}

function decorate(state) {
  const bothTimes = bothTimesOf(state);
  const rooms = roomsOf(state);
  const timeline = rooms.filter(function (room) {
    if (!matchesRoom(state, room)) {
      return false;
    }
    if (!bothTimes) {
      return true;
    }
    return room.bookable && !busyDuring(state, room);
  }).map(function (room) {
    const events = [];
    state.bookings.forEach(function (booking) {
      if (booking.room !== room.name || booking.date !== state.selected) {
        return;
      }
      const box = eventBox(booking.start, booking.end);
      if (!box) {
        return;
      }
      events.push({
        id: booking.id,
        blockText: booking.blockText,
        left: box.left,
        width: box.width
      });
    });
    return {
      name: room.name,
      timelineLabel: room.timelineLabel,
      photo: photoOf(room.name),
      bookable: room.bookable,
      events: events
    };
  });
  const rows = rooms.filter(function (room) {
    return matchesRoom(state, room);
  }).map(function (room) {
    let occupied = null;
    if (bothTimes) {
      state.bookings.forEach(function (booking) {
        if (occupied || booking.room !== room.name || booking.date !== state.selected) {
          return;
        }
        if (overlaps(booking.start, booking.end, state.filterStart, state.filterEnd)) {
          occupied = booking;
        }
      });
    }
    return {
      name: room.name,
      filterLabel: room.filterLabel,
      photo: photoOf(room.name),
      bookable: room.bookable,
      occupied: occupied !== null,
      bookingId: occupied ? occupied.id : "",
      busyText: occupied ? occupied.busyText : "",
      canBook: room.bookable && occupied === null && bothTimes
    };
  });
  const start = state.weekStart || mondayOf(state.selected);
  const last = shiftDate(state.today, 14);
  const week = [];
  for (let i = 0; i < 7; i += 1) {
    const date = shiftDate(start, i);
    const disabled = date < state.today || date > last;
    week.push({
      date: date,
      weekday: weekdayOf(date),
      dayNum: dayNumber(date),
      past: disabled,
      disabled: disabled,
      selected: date === state.selected
    });
  }
  return Object.assign({}, state, {
    hours: HOURS,
    help: HELP,
    days: buildDays(state.today, state.selected),
    weekStart: start,
    week: week,
    weekLabel: monthDay(start) + " – " + monthDay(shiftDate(start, 6)),
    dateLine: monthDay(state.selected) + " 周" + weekdayOf(state.selected),
    canPrev: shiftDate(start, -1) >= state.today,
    canNext: shiftDate(start, 7) <= last,
    timeline: timeline,
    rows: rows,
    filterTimeText: bothTimes ? state.filterStart + "–" + state.filterEnd : "时间不限",
    filterError: state.filterStart !== "" && state.filterEnd !== "" && !bothTimes ? "结束时间要晚于开始时间" : "",
    headcountText: state.band ? bandLabel(state.band) : "人数",
    typeText: state.roomType === "全部" ? "类型" : state.roomType,
    types: TYPES,
    bands: BANDS,
    wheelHours: WHEEL_HOURS,
    wheelMinutes: WHEEL_MINUTES,
    borrowers: borrowersOf(state),
    sheetError: state.sheet === "start" || state.sheet === "end" || state.sheet === "cardStart" || state.sheet === "cardEnd" ? state.sheetError || "" : ""
  });
}

function initialState(today) {
  return decorate({
    today: today,
    selected: today,
    view: "timeline",
    filterStart: "",
    filterEnd: "",
    band: "",
    roomType: "全部",
    sheet: "",
    sheetError: "",
    pickHour: "08",
    pickMinute: "00",
    hourTop: 0,
    minuteTop: 0,
    helpOpen: false,
    detail: null,
    card: null,
    borrowerQuery: "",
    borrowerPick: "",
    error: "",
    bookings: DEMO_BOOKINGS.map(function (item) { return Object.assign({}, item); })
  });
}

function selectDay(state, date) {
  const days = buildDays(state.today, state.selected);
  let allowed = false;
  days.forEach(function (day) {
    if (day.date === date && !day.disabled) {
      allowed = true;
    }
  });
  if (!allowed) {
    return state;
  }
  return decorate(Object.assign({}, state, { selected: date, detail: null, helpOpen: false }));
}

function shiftWeek(state, dir) {
  const step = Number(dir) < 0 ? -1 : 1;
  if (step < 0 && !state.canPrev) {
    return state;
  }
  if (step > 0 && !state.canNext) {
    return state;
  }
  const weekStart = shiftDate(state.weekStart, step * 7);
  const last = shiftDate(state.today, 14);
  let selected = state.selected;
  if (selected < weekStart || selected > shiftDate(weekStart, 6) || selected < state.today || selected > last) {
    for (let i = 0; i < 7; i += 1) {
      const date = shiftDate(weekStart, i);
      if (date >= state.today && date <= last) {
        selected = date;
        break;
      }
    }
  }
  return decorate(Object.assign({}, state, { weekStart: weekStart, selected: selected, detail: null, helpOpen: false }));
}

function setView(state, view) {
  if (view !== "timeline" && view !== "filter") {
    return state;
  }
  return decorate(Object.assign({}, state, { view: view, detail: null, helpOpen: false, sheet: "" }));
}

function setFilter(state, patch) {
  return decorate(Object.assign({}, state, patch, { detail: null }));
}

function openFilterSheet(state, name) {
  if (state.sheet === name) {
    return setFilter(state, { sheet: "", sheetError: "" });
  }
  const patch = { sheet: name, sheetError: "" };
  if (name === "start" || name === "end") {
    const current = name === "end" ? state.filterEnd : state.filterStart;
    const hour = current ? current.slice(0, 2) : "08";
    const minute = current ? current.slice(3, 5) : "00";
    let hourIndex = WHEEL_HOURS.indexOf(hour);
    let minuteIndex = WHEEL_MINUTES.indexOf(minute);
    if (hourIndex < 0) {
      hourIndex = 0;
    }
    if (minuteIndex < 0) {
      minuteIndex = 0;
    }
    patch.pickHour = WHEEL_HOURS[hourIndex];
    patch.pickMinute = WHEEL_MINUTES[minuteIndex];
    patch.hourTop = hourIndex * 44;
    patch.minuteTop = minuteIndex * 44;
  }
  return setFilter(state, patch);
}

function wheelSeed(current) {
  const hour = current ? current.slice(0, 2) : "08";
  const minute = current ? current.slice(3, 5) : "00";
  let hourIndex = WHEEL_HOURS.indexOf(hour);
  let minuteIndex = WHEEL_MINUTES.indexOf(minute);
  if (hourIndex < 0) {
    hourIndex = 0;
  }
  if (minuteIndex < 0) {
    minuteIndex = 0;
  }
  return {
    pickHour: WHEEL_HOURS[hourIndex],
    pickMinute: WHEEL_MINUTES[minuteIndex],
    hourTop: hourIndex * 44,
    minuteTop: minuteIndex * 44
  };
}

function openCardTime(state, side) {
  if (!state.card) {
    return state;
  }
  const name = side === "end" ? "cardEnd" : "cardStart";
  if (state.sheet === name) {
    return setFilter(state, { sheet: "", sheetError: "" });
  }
  const current = side === "end" ? state.card.end : state.card.start;
  return setFilter(state, Object.assign({ sheet: name, sheetError: "" }, wheelSeed(current)));
}

function confirmFilterTime(state, hour, minute) {
  const next = String(hour) + ":" + String(minute);
  const picked = { pickHour: String(hour), pickMinute: String(minute) };
  const cardSheet = state.sheet === "cardStart" || state.sheet === "cardEnd";
  if (next > "22:00") {
    return setFilter(state, Object.assign({ sheetError: "最晚到 22:00" }, picked));
  }
  const start = cardSheet
    ? (state.sheet === "cardStart" ? next : state.card.start)
    : (state.sheet === "start" ? next : state.filterStart);
  const end = cardSheet
    ? (state.sheet === "cardEnd" ? next : state.card.end)
    : (state.sheet === "end" ? next : state.filterEnd);
  if (start && end && end <= start) {
    return setFilter(state, Object.assign({ sheetError: "结束时间要晚于开始时间" }, picked));
  }
  if ((start && (start < "08:00" || start > "22:00")) || (end && (end < "08:00" || end > "22:00"))) {
    return setFilter(state, Object.assign({ sheetError: "请选 08:00 到 22:00" }, picked));
  }
  if (cardSheet) {
    return decorate(Object.assign({}, state, {
      card: Object.assign({}, state.card, { start: start, end: end }),
      sheet: "",
      sheetError: "",
      error: ""
    }, picked));
  }
  return setFilter(state, Object.assign({
    filterStart: start,
    filterEnd: end,
    sheet: "",
    sheetError: ""
  }, picked));
}

function clearFilterSide(state) {
  if (state.sheet === "cardStart" || state.sheet === "cardEnd") {
    const card = Object.assign({}, state.card);
    if (state.sheet === "cardStart") {
      card.start = "";
    } else {
      card.end = "";
    }
    return decorate(Object.assign({}, state, { card: card, sheet: "", sheetError: "", error: "" }));
  }
  const patch = { sheet: "", sheetError: "" };
  if (state.sheet === "start") {
    patch.filterStart = "";
  } else if (state.sheet === "end") {
    patch.filterEnd = "";
  }
  return setFilter(state, patch);
}

function detailOf(booking) {
  return {
    timeText: monthDay(booking.date) + " " + booking.start + "–" + booking.end,
    bookerName: booking.bookerName,
    qq: booking.qq,
    reason: booking.reason
  };
}

function openEvent(state, id) {
  const booking = bookingOn(state, id);
  if (!booking) {
    return state;
  }
  return decorate(Object.assign({}, state, { detail: detailOf(booking), card: null, helpOpen: false }));
}

function openFromTimeline(state, name) {
  const room = roomByName(state, name);
  if (!room || !room.bookable) {
    return state;
  }
  const bothTimes = bothTimesOf(state);
  if (bothTimes && busyDuring(state, room)) {
    return state;
  }
  return decorate(Object.assign({}, state, {
    detail: null,
    helpOpen: false,
    error: "",
    card: {
      room: room.name,
      start: bothTimes ? state.filterStart : "",
      end: bothTimes ? state.filterEnd : "",
      bookerName: selfOf(state).name,
      bookerAccount: selfOf(state).account,
      qq: selfOf(state).qq || "",
      reason: ""
    }
  }));
}

function openFromFilter(state, name) {
  const row = state.rows.filter(function (item) {
    return item.name === name;
  })[0];
  if (!row || !row.canBook) {
    return state;
  }
  return decorate(Object.assign({}, state, {
    detail: null,
    error: "",
    card: {
      room: row.name,
      start: state.filterStart,
      end: state.filterEnd,
      bookerName: selfOf(state).name,
      bookerAccount: selfOf(state).account,
      qq: selfOf(state).qq || "",
      reason: ""
    }
  }));
}

function openBorrower(state) {
  if (!state.card) {
    return state;
  }
  if (state.sheet === "borrower") {
    return decorate(Object.assign({}, state, { sheet: "", borrowerQuery: "" }));
  }
  return decorate(Object.assign({}, state, {
    sheet: "borrower",
    borrowerQuery: "",
    borrowerPick: state.card.bookerAccount || ""
  }));
}

function setBorrowerQuery(state, query) {
  return decorate(Object.assign({}, state, { borrowerQuery: query }));
}

function pickBorrower(state, account) {
  const person = rosterBy(state, account);
  if (!person || personTag(person)) {
    return state;
  }
  return decorate(Object.assign({}, state, { borrowerPick: person.account }));
}

function confirmBorrower(state) {
  const person = rosterBy(state, state.borrowerPick);
  if (!state.card || !person || personTag(person)) {
    return decorate(Object.assign({}, state, { sheet: "", borrowerQuery: "" }));
  }
  const same = state.card.bookerAccount === person.account;
  const user = cardUser(state);
  const nextQq = person.account === user.account && user.qq ? user.qq : (person.qq || "");
  return decorate(Object.assign({}, state, {
    card: Object.assign({}, state.card, {
      bookerName: person.name,
      bookerAccount: person.account,
      qq: same ? state.card.qq : nextQq
    }),
    sheet: "",
    borrowerQuery: "",
    error: ""
  }));
}

function openBusy(state, id) {
  return openEvent(state, id);
}

function closeDetail(state) {
  return decorate(Object.assign({}, state, { detail: null }));
}

function toggleHelp(state) {
  return decorate(Object.assign({}, state, { helpOpen: !state.helpOpen, detail: null }));
}

function closeHelp(state) {
  return decorate(Object.assign({}, state, { helpOpen: false }));
}

function setCard(state, patch) {
  if (!state.card) {
    return state;
  }
  return decorate(Object.assign({}, state, { card: Object.assign({}, state.card, patch), error: "" }));
}

function closeCard(state) {
  return decorate(Object.assign({}, state, { card: null, error: "" }));
}

function reject(state, message) {
  return decorate(Object.assign({}, state, { error: message }));
}

function showError(state, message) {
  return reject(state, message);
}

function setRoster(state, people) {
  const roster = (people || []).map(function (person) {
    return {
      account: person.account,
      name: person.name,
      qq: person.qq || "",
      opened: true,
      blacklist: person.blacklist === true
    };
  });
  return decorate(Object.assign({}, state, { roster: roster }));
}

function setUser(state, user) {
  return decorate(Object.assign({}, state, { user: user }));
}

function applyRemote(state, roomList, bookings) {
  return decorate(Object.assign({}, state, {
    roomList: roomList,
    bookings: bookings,
    error: ""
  }));
}

function prepareSubmit(state, nowIso) {
  const card = state.card;
  if (!card) {
    return { error: "" };
  }
  const bookerName = card.bookerName.trim();
  const qq = card.qq.trim();
  const reason = card.reason.trim();
  if (!bookerName) {
    return { error: "请填写借用者" };
  }
  if (!qq) {
    return { error: "请填写QQ" };
  }
  if (!reason) {
    return { error: "请填写借用原因" };
  }
  const illegal = timeError(state.selected, card.start, card.end, nowIso);
  if (illegal) {
    return { error: illegal };
  }
  return {
    body: {
      room: card.room,
      booker_account: card.bookerAccount || "",
      booker_name: bookerName,
      qq: qq,
      reason: reason,
      start: state.selected + "T" + card.start + "+08:00",
      end: state.selected + "T" + card.end + "+08:00"
    }
  };
}

function submitCard(state, nowIso) {
  const card = state.card;
  if (!card) {
    return state;
  }
  const bookerName = card.bookerName.trim();
  const qq = card.qq.trim();
  const reason = card.reason.trim();
  if (!bookerName) {
    return reject(state, "请填写借用者");
  }
  if (!qq) {
    return reject(state, "请填写QQ");
  }
  if (!reason) {
    return reject(state, "请填写借用原因");
  }
  const illegal = timeError(state.selected, card.start, card.end, nowIso);
  if (illegal) {
    return reject(state, illegal);
  }
  let clash = false;
  state.bookings.forEach(function (booking) {
    if (booking.room === card.room && booking.date === state.selected && overlaps(booking.start, booking.end, card.start, card.end)) {
      clash = true;
    }
  });
  if (clash) {
    return reject(state, "该时段已被占用");
  }
  const created = {
    id: "local-" + String(state.bookings.length + 1),
    room: card.room,
    date: state.selected,
    start: card.start,
    end: card.end,
    bookerName: bookerName,
    qq: qq,
    reason: reason,
    blockText: reason,
    busyText: bookerName + " · " + reason
  };
  return decorate(Object.assign({}, state, {
    bookings: state.bookings.concat([created]),
    card: null,
    error: "",
    view: "timeline"
  }));
}

module.exports = {
  HOURS: HOURS,
  ROOMS: ROOMS,
  HELP: HELP,
  todayIso: todayIso,
  eventBox: eventBox,
  initialState: initialState,
  selectDay: selectDay,
  shiftWeek: shiftWeek,
  setView: setView,
  setFilter: setFilter,
  openFilterSheet: openFilterSheet,
  openCardTime: openCardTime,
  openBorrower: openBorrower,
  setBorrowerQuery: setBorrowerQuery,
  pickBorrower: pickBorrower,
  confirmBorrower: confirmBorrower,
  confirmFilterTime: confirmFilterTime,
  clearFilterSide: clearFilterSide,
  openEvent: openEvent,
  openFromTimeline: openFromTimeline,
  openFromFilter: openFromFilter,
  openBusy: openBusy,
  closeDetail: closeDetail,
  toggleHelp: toggleHelp,
  closeHelp: closeHelp,
  setCard: setCard,
  closeCard: closeCard,
  submitCard: submitCard,
  showError: showError,
  setUser: setUser,
  setRoster: setRoster,
  applyRemote: applyRemote,
  prepareSubmit: prepareSubmit
};
