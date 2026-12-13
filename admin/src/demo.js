(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.AdminDemo = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const ROOMS = ["7060", "7081", "7091", "7119", "7052", "7117"];

  function createState() {
    return {
      authed: false,
      page: "reservations",
      date: "2026-12-04",
      error: "",
      notice: "",
      selectedId: "",
      releaseReason: "",
      markViolation: false,
      rows: {
        "2026-12-01": [
          { id: "old", room: "7091", time: "超时未扫码", booker: "张老师", status: "已结束", violation: false }
        ],
        "2026-12-04": [
          { id: "r1", room: "7091", time: "14:00–16:00", booker: "张老师", status: "未签到", violation: false }
        ]
      },
      appeals: [
        {
          id: "a1",
          title: "门锁打不开",
          content: "昨天下午 7091 门口的锁转了几下都打不开",
          phone: "13800001111",
          images: 0,
          status: "待处理",
          closed: false
        },
        {
          id: "a2",
          title: "空调没有冷风",
          content: "7060 空调开着，风是热的",
          phone: "13800002222",
          images: 0,
          status: "待处理",
          closed: false
        }
      ],
      accounts: [
        { id: "T1001", name: "张老师", role: "教师", canBook: true, disabled: false, reset: false },
        { id: "S2001", name: "李同学", role: "学生", canBook: false, disabled: false, reset: false },
        { id: "S2002", name: "王同学", role: "学生", canBook: true, disabled: false, reset: false }
      ],
      termCount: 1,
      suspension: "已开始，清零后不缩短",
      rooms: ROOMS.map(function (name) {
        return { name: name, password: "", saved: false };
      })
    };
  }

  function login(state, account, password) {
    if (!String(account || "").trim() || !String(password || "").trim()) {
      return state;
    }
    return Object.assign({}, state, { authed: true, page: "reservations", error: "" });
  }

  function openPage(state, page) {
    return Object.assign({}, state, { page: page, error: "", selectedId: "" });
  }

  function selectDate(state, date) {
    return Object.assign({}, state, { date: date, selectedId: "", error: "", releaseReason: "", markViolation: false });
  }

  function selectRow(state, id) {
    return Object.assign({}, state, { selectedId: id, error: "", releaseReason: "", markViolation: false });
  }

  function setRelease(state, patch) {
    return Object.assign({}, state, patch, { error: "" });
  }

  function release(state) {
    if (!String(state.releaseReason || "").trim()) {
      return Object.assign({}, state, { error: "请填写原因" });
    }
    const current = state.rows[state.date] || [];
    const rows = current.map(function (row) {
      if (row.id !== state.selectedId) {
        return row;
      }
      return Object.assign({}, row, { status: "已释放", violation: state.markViolation === true });
    });
    const next = Object.assign({}, state.rows);
    next[state.date] = rows;
    return Object.assign({}, state, { rows: next, error: "", releaseReason: "" });
  }

  function decideAppeal(state, id, word) {
    return Object.assign({}, state, {
      appeals: state.appeals.map(function (item) {
        if (item.id !== id) {
          return item;
        }
        return Object.assign({}, item, { status: word, closed: true });
      })
    });
  }

  function disableAccount(state, id) {
    return Object.assign({}, state, {
      accounts: state.accounts.map(function (item) {
        if (item.id !== id) {
          return item;
        }
        return Object.assign({}, item, { disabled: true });
      })
    });
  }

  function resetPassword(state, id) {
    return Object.assign({}, state, {
      accounts: state.accounts.map(function (item) {
        if (item.id !== id) {
          return item;
        }
        return Object.assign({}, item, { reset: true });
      })
    });
  }

  function promote(state, id) {
    return Object.assign({}, state, {
      accounts: state.accounts.map(function (item) {
        if (item.id !== id || item.role !== "学生") {
          return item;
        }
        return Object.assign({}, item, { canBook: true });
      })
    });
  }

  function cancelPromote(state, id) {
    return Object.assign({}, state, {
      accounts: state.accounts.map(function (item) {
        if (item.id !== id || item.role !== "学生") {
          return item;
        }
        return Object.assign({}, item, { canBook: false });
      })
    });
  }

  function restoreAccount(state, id) {
    return Object.assign({}, state, {
      accounts: state.accounts.map(function (item) {
        if (item.id !== id) {
          return item;
        }
        return Object.assign({}, item, { disabled: false });
      })
    });
  }

  function clearTerm(state) {
    return Object.assign({}, state, { notice: "已清零", termCount: 0 });
  }

  function setRoomPassword(state, name, password) {
    return Object.assign({}, state, {
      rooms: state.rooms.map(function (room) {
        if (room.name !== name) {
          return room;
        }
        return Object.assign({}, room, { password: password });
      })
    });
  }

  function saveRoom(state, name) {
    return Object.assign({}, state, {
      rooms: state.rooms.map(function (room) {
        if (room.name !== name) {
          return room;
        }
        return Object.assign({}, room, { saved: true });
      })
    });
  }

  return {
    createState: createState,
    login: login,
    openPage: openPage,
    selectDate: selectDate,
    selectRow: selectRow,
    setRelease: setRelease,
    release: release,
    decideAppeal: decideAppeal,
    disableAccount: disableAccount,
    resetPassword: resetPassword,
    promote: promote,
    cancelPromote: cancelPromote,
    restoreAccount: restoreAccount,
    clearTerm: clearTerm,
    setRoomPassword: setRoomPassword,
    saveRoom: saveRoom
  };
});
