const SCAN_ROOMS = ["7060", "7081", "7091", "7119", "7052", "7117"];
const DOOR_PASSWORD = "70911234#";
const PHOTOS = {
  "7091": "/images/rooms/7091.jpg",
  "7060": "/images/rooms/7060.jpg",
  "7081": "/images/rooms/7081.jpg",
  "7119": "/images/rooms/7119.jpg",
  "7052": "/images/rooms/7052.jpg",
  "面试厅": "/images/rooms/interview.jpg",
  "7117": "/images/rooms/7117.jpg"
};

function clockRange(item) {
  const month = Number(item.start.slice(5, 7));
  const day = Number(item.start.slice(8, 10));
  return month + "月" + day + "日 " + item.start.slice(11, 16) + "–" + item.end.slice(11, 16);
}

function mapMine(item) {
  return {
    id: item.id,
    room: item.room,
    reason: item.reason,
    status: item.status,
    rangeText: clockRange(item),
    photo: PHOTOS[item.room] || "",
    startText: item.start.slice(0, 16).replace("T", " "),
    endText: item.end.slice(0, 16).replace("T", " "),
    doorPassword: item.door_password || ""
  };
}

function emptyLocal() {
  return { removed: {}, status: {} };
}

function applyLocal(items, local) {
  return items.filter(function (item) {
    return !local.removed[item.id];
  }).map(function (item) {
    if (!local.status[item.id]) {
      return item;
    }
    return Object.assign({}, item, { status: local.status[item.id] });
  });
}

function loadMine(request) {
  return request({ path: "/api/reservations/mine", method: "GET" }).then(function (list) {
    return list.map(mapMine);
  }).catch(function (error) {
    return Promise.reject({ message: error && error.message ? error.message : "登录失败" });
  });
}

function cancel(local, id) {
  return {
    removed: Object.assign({}, local.removed, { [id]: true }),
    status: local.status
  };
}

function scan(local, item, room) {
  if (room !== item.room) {
    return { local: local, error: "空间不符", matched: false };
  }
  return {
    local: {
      removed: local.removed,
      status: Object.assign({}, local.status, { [item.id]: "使用中" })
    },
    error: "",
    matched: true
  };
}

module.exports = {
  SCAN_ROOMS: SCAN_ROOMS,
  DOOR_PASSWORD: DOOR_PASSWORD,
  mapMine: mapMine,
  emptyLocal: emptyLocal,
  applyLocal: applyLocal,
  loadMine: loadMine,
  cancel: cancel,
  scan: scan
};
