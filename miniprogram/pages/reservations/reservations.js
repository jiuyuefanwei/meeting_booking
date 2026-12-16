const model = require("./model.js");
const session = require("../login/session.js");
const request = require("../../utils/request.js").request;

Page({
  data: {
    mode: "list",
    items: [],
    currentId: "",
    error: "",
    current: null,
    askCancel: false,
    showPassword: false,
    owner: "",
    statusBarHeight: 20
  },

  applyView(patch) {
    const next = {
      mode: this.data.mode,
      items: this.data.items,
      currentId: this.data.currentId
    };
    Object.assign(next, patch);
    let current = null;
    for (let i = 0; i < next.items.length; i += 1) {
      if (next.items[i].id === next.currentId) {
        current = next.items[i];
      }
    }
    patch.current = current;
    this.setData(patch);
  },

  onLoad() {
    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    this.setData({ statusBarHeight: info.statusBarHeight || 20 });
  },

  showTab() {
    const bar = this.getTabBar && this.getTabBar();
    if (bar) {
      bar.refresh("/pages/reservations/reservations");
    }
  },

  onShow() {
    if (!session.requireLogin()) {
      return;
    }
    this.showTab();
    const stored = getApp().globalData || {};
    this.setData({ owner: stored.name || "" });
    this.refresh();
    const self = this;
    request({ path: "/api/me", method: "GET" }).then(function (body) {
      const app = getApp();
      if (app && app.globalData) {
        app.globalData.role = body.role;
        app.globalData.is_student_admin = body.is_student_admin === true;
        app.globalData.name = body.name;
      }
      self.setData({ owner: body.name || "" });
      self.showTab();
    }).catch(function () {});
  },

  current() {
    const id = this.data.currentId;
    for (let i = 0; i < this.data.items.length; i += 1) {
      if (this.data.items[i].id === id) {
        return this.data.items[i];
      }
    }
    return null;
  },

  refresh() {
    const self = this;
    model.loadMine(request).then(function (items) {
      const stillThere = items.some(function (item) {
        return item.id === self.data.currentId;
      });
      self.applyView({
        items: items,
        error: "",
        mode: stillThere ? self.data.mode : "list",
        currentId: stillThere ? self.data.currentId : ""
      });
    }).catch(function (error) {
      self.setData({ error: error.message || "登录失败" });
    });
  },

  openDetail(event) {
    this.applyView({ mode: "detail", currentId: event.currentTarget.dataset.id, error: "", askCancel: false, showPassword: false });
  },

  backToList() {
    this.applyView({ mode: "list", currentId: "", error: "", askCancel: false, showPassword: false });
  },

  togglePassword() {
    this.setData({ showPassword: !this.data.showPassword });
  },

  askCancel() {
    this.setData({ askCancel: true });
  },

  dismissCancel() {
    this.setData({ askCancel: false });
  },

  confirmCancel() {
    const self = this;
    const id = this.data.currentId;
    request({ path: "/api/reservations/cancel", method: "POST", data: { id: id } }).then(function () {
      self.applyView({ askCancel: false, mode: "list", currentId: "", showPassword: false });
      self.refresh();
    }).catch(function (error) {
      self.setData({ askCancel: false, error: error.message || "当前不能取消" });
    });
  },

  openScan() {
    this.setData({ mode: "scan", error: "" });
  },

  backToDetail() {
    this.setData({ mode: "detail", error: "" });
  },

  noop() {},

  scanAs(matched) {
    const item = this.current();
    if (!item) {
      return;
    }
    const self = this;
    request({
      path: "/api/reservations/checkin",
      method: "POST",
      data: { id: item.id, room: matched ? item.room : "其他空间" }
    }).then(function () {
      return model.loadMine(request);
    }).then(function (items) {
      self.applyView({ items: items, mode: "detail", currentId: item.id, error: "" });
    }).catch(function (error) {
      self.setData({ error: error.message || "当前不能签到" });
    });
  },

  scanMatch() {
    this.scanAs(true);
  },

  scanOther() {
    this.scanAs(false);
  }
});
