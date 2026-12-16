const model = require("./model.js");

function filterLabel(item) {
  if (!item.bookable) {
    return item.room_type === "待确认" ? item.capacity_label : item.room_type;
  }
  if (item.room_type !== "待确认") {
    return item.room_type + " · " + item.capacity_label;
  }
  return item.capacity_label;
}

function mapRoom(item) {
  return {
    name: item.name,
    roomType: item.room_type,
    capacity: item.capacity === undefined ? null : item.capacity,
    bookable: item.bookable === true,
    timelineLabel: item.bookable ? item.capacity_label : (item.room_type === "待确认" ? "暂不开放" : item.room_type),
    filterLabel: filterLabel(item)
  };
}

function mapBooking(item) {
  return {
    id: item.id,
    room: item.room,
    date: item.start.slice(0, 10),
    start: item.start.slice(11, 16),
    end: item.end.slice(11, 16),
    bookerName: item.booker_name,
    qq: item.qq,
    reason: item.reason,
    blockText: item.reason,
    busyText: item.booker_name + " · " + item.reason
  };
}

function dayWindow(date) {
  return {
    from: date + "T08:00+08:00",
    to: date + "T22:00+08:00"
  };
}

function loadDay(request, state) {
  if (state.selected < state.today) {
    return Promise.resolve(state);
  }
  const window = dayWindow(state.selected);
  return Promise.all([
    request({ path: "/api/rooms", method: "GET" }),
    request({ path: "/api/borrowers", method: "GET" })
  ]).then(function (pair) {
    const rooms = pair[0];
    const withRoster = model.setRoster(state, pair[1]);
    return Promise.all(rooms.map(function (room) {
      return request({
        path: "/api/reservations",
        method: "GET",
        data: { room: room.name, from: window.from, to: window.to }
      });
    })).then(function (lists) {
      const bookings = [];
      lists.forEach(function (list) {
        list.forEach(function (item) {
          bookings.push(mapBooking(item));
        });
      });
      return model.applyRemote(withRoster, rooms.map(mapRoom), bookings);
    });
  }).catch(function (error) {
    return model.showError(state, error && error.message ? error.message : "");
  });
}

function submitDay(request, state, nowIso) {
  const prepared = model.prepareSubmit(state, nowIso);
  if (!prepared.body) {
    return Promise.resolve({ state: model.showError(state, prepared.error), created: false });
  }
  return request({ path: "/api/reservations", method: "POST", data: prepared.body }).then(function () {
    return loadDay(request, model.closeCard(state)).then(function (next) {
      return { state: next, created: next.error === "" };
    });
  }).catch(function (error) {
    return { state: model.showError(state, error && error.message ? error.message : ""), created: false };
  });
}

module.exports = {
  mapRoom: mapRoom,
  mapBooking: mapBooking,
  dayWindow: dayWindow,
  loadDay: loadDay,
  submitDay: submitDay
};
