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
        { id: "a1", text: "张老师，12 月 1 日 7091 超时未扫码", status: "待处理", closed: false }
      ],
      accounts: [
        { id: "T1001", name: "张老师", role: "教师", disabled: false, reset: false },
        { id: "S2001", name: "李同学", role: "学生", disabled: false, reset: false },
        { id: "S2002", name: "王同学", role: "学生管理员", disabled: false, reset: false }
      ],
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
        if (item.id !== id) {
          return item;
        }
        return Object.assign({}, item, { role: "学生管理员" });
      })
    });
  }

  function clearTerm(state) {
    return Object.assign({}, state, { notice: "已清零" });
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
    clearTerm: clearTerm,
    setRoomPassword: setRoomPassword,
    saveRoom: saveRoom
  };
});
