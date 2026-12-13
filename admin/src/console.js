/* Chen Hongyu: reservations and rooms only. Appeals/accounts remain in demo.js. */
(function (root) {
  "use strict";
  const STORAGE_KEY = "meeting-booking:admin-console:v1";
  const TYPES = ["待确认", "作业教室", "面试厅"];
  function dateInBeijing(now) {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit" }).format(now || new Date());
  }
  function seedRooms() {
    return [["7060", "待确认", 8], ["7081", "待确认", 10], ["7091", "待确认", 10], ["7119", "待确认", 70], ["7052", "作业教室", 40], ["7117", "面试厅", null]].map(function (item) {
      return { id: item[0], name: item[0], room_type: item[1], capacity: item[2], capacity_label: item[2] === null ? "面试厅" : item[2] + "人以内", bookable: item[0] !== "7117", cover: "images/rooms/" + item[0] + ".jpg", password: "" };
    });
  }
  function initialState(base, storage) {
    const tomorrow = dateInBeijing(new Date(Date.now() + 86400000));
    const rows = Object.assign({}, base.rows);
    rows[tomorrow] = [
      { id: "demo-next-1", room: "7091", time: "14:00–16:00", booker: "张老师", qq: "10086001", reason: "班级讨论", status: "未签到", violation: false },
      { id: "demo-next-2", room: "7081", time: "18:00–20:00", booker: "王同学", qq: "10086003", reason: "小组交流", status: "未签到", violation: false }
    ];
    let state = Object.assign({}, base, { date: tomorrow, rows: rows, rooms: seedRooms(), audit: [], operator: "", roomNotice: "" });
    try {
      const saved = JSON.parse(storage.getItem(STORAGE_KEY));
      if (saved && saved.version === 1 && Array.isArray(saved.rooms) && saved.rows && Array.isArray(saved.audit)) {
        if (validateRooms(saved.rooms)) state = Object.assign({}, state, { rooms: saved.rooms, rows: saved.rows, audit: saved.audit });
      }
    } catch (_) { /* A blocked store or invalid old data must not prevent login. */ }
    return state;
  }
  function validateRooms(rooms) {
    const fixed = rooms.find(function (room) { return room.id === "7117"; });
    return !!fixed && fixed.name === "7117" && fixed.room_type === "面试厅" && fixed.bookable === false &&
      rooms.filter(function (room) { return room.room_type === "面试厅" || room.name === "面试厅"; }).length === 1 &&
      new Set(rooms.map(function (room) { return room.id; })).size === rooms.length &&
      new Set(rooms.map(function (room) { return room.name; })).size === rooms.length &&
      rooms.every(function (room) { return typeof room.id === "string" && typeof room.name === "string" && TYPES.includes(room.room_type) && typeof room.capacity_label === "string" && typeof room.bookable === "boolean" && typeof room.password === "string" && validCover(room.cover); });
  }
  function persist(state, storage) {
    // Store only Chen's modules. Never persist login credentials or colleagues' state.
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, rooms: state.rooms, rows: state.rows, audit: state.audit }));
  }
  function canRelease(row, date, now) {
    if (!row || !["未签到", "使用中"].includes(row.status)) return false;
    const match = String(row.time).match(/(\d{2}:\d{2})\s*[–—-]\s*(\d{2}:\d{2})/);
    const end = row.end || (match ? date + "T" + match[2] + ":00+08:00" : "");
    return Number.isFinite(Date.parse(end)) && Date.parse(end) > (now === undefined ? Date.now() : now);
  }
  function release(state, now) {
    const row = (state.rows[state.date] || []).find(function (item) { return item.id === state.selectedId; });
    if (!canRelease(row, state.date, now)) return Object.assign({}, state, { error: "该预约已结束或已释放，不能强制释放" });
    if (!String(state.releaseReason || "").trim()) return Object.assign({}, state, { error: "请填写原因" });
    const at = new Date(now === undefined ? Date.now() : now).toISOString();
    const details = { reason: state.releaseReason.trim(), operator: state.operator, at: at, violation: state.markViolation === true };
    const rows = Object.assign({}, state.rows);
    rows[state.date] = rows[state.date].map(function (item) {
      return item.id === row.id ? Object.assign({}, item, { status: "已释放", violation: details.violation, release: details }) : item;
    });
    return Object.assign({}, state, { rows: rows, audit: state.audit.concat([{ action: "release", reservationId: row.id, date: state.date, ...details }]), error: "", selectedId: "", releaseReason: "", markViolation: false });
  }
  function validCover(value) {
    return typeof value === "string" && (/^images\/rooms\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(value) || /^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(value));
  }
  function saveRoom(state, originalId, values) {
    const original = originalId ? state.rooms.find(function (room) { return room.id === originalId; }) : null;
    const name = String(values.name || "").trim();
    const type = values.room_type;
    const label = String(values.capacity_label || "").trim();
    const capacity = values.capacity === "" || values.capacity === null ? null : Number(values.capacity);
    let error = "";
    if (originalId && !original) error = "空间不存在，请重新打开";
    else if (!name || !label) error = "请填写空间名称和人数说明";
    else if (state.rooms.some(function (room) { return room.id !== originalId && room.name === name; })) error = "空间名称已存在";
    else if (!TYPES.includes(type)) error = "请选择有效的空间类型";
    else if ((originalId === "7117" && (name !== "7117" || type !== "面试厅" || values.bookable)) || (originalId !== "7117" && (type === "面试厅" || name === "面试厅" || name === "7117"))) error = "7117 是唯一的面试厅，且不可预约";
    else if (capacity !== null && (!Number.isInteger(capacity) || capacity <= 0)) error = "人数请填写正整数，未知时留空";
    else if (!validCover(values.cover)) error = "请选择本地封面图片";
    if (error) return { state: state, error: error };
    const id = original ? original.id : "room-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
    const room = { id: id, name: name, room_type: type, capacity: originalId === "7117" ? null : capacity, capacity_label: label, bookable: originalId === "7117" ? false : values.bookable === true, cover: values.cover, password: String(values.password || "") };
    const rows = Object.assign({}, state.rows);
    if (original && original.name !== name) Object.keys(rows).forEach(function (date) {
      rows[date] = rows[date].map(function (row) { return row.room === original.name ? Object.assign({}, row, { room: name }) : row; });
    });
    const rooms = original ? state.rooms.map(function (item) { return item.id === id ? room : item; }) : state.rooms.concat([room]);
    const audit = state.audit.concat([{ action: original ? "edit-room" : "create-room", roomId: id, operator: state.operator, at: new Date().toISOString() }]);
    return { state: Object.assign({}, state, { rooms: rooms, rows: rows, audit: audit, roomNotice: original ? "空间已更新" : "空间已新增" }), error: "" };
  }
  root.AdminConsole = { STORAGE_KEY: STORAGE_KEY, initialState: initialState, persist: persist, canRelease: canRelease, release: release, saveRoom: saveRoom, seedRooms: seedRooms };
  if (typeof module === "object" && module.exports) module.exports = root.AdminConsole;
})(typeof globalThis !== "undefined" ? globalThis : this);
