const model = require("./model.js");
const session = require("../login/session.js");
const request = require("../../utils/request.js").request;

Page({
  data: {
    mode: "list",
    items: [],
    currentId: "",
    error: "",
    askCancel: false,
    showPassword: false,
    scanRooms: model.SCAN_ROOMS,
    doorPassword: model.DOOR_PASSWORD,
    owner: "张老师",
    statusBarHeight: 20
  },

  onLoad() {
    this.local = model.emptyLocal();
    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    this.setData({ statusBarHeight: info.statusBarHeight || 20 });
  },

  onShow() {
    if (!session.requireLogin()) {
      return;
    }
    if (!this.local) {
      this.local = model.emptyLocal();
    }
    const stored = getApp().globalData || {};
    this.setData({ owner: stored.name || "张老师" });
    this.refresh();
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
      const visible = model.applyLocal(items, self.local);
      const stillThere = visible.some(function (item) {
        return item.id === self.data.currentId;
      });
      self.setData({
        items: visible,
        error: "",
        mode: stillThere ? self.data.mode : "list",
        currentId: stillThere ? self.data.currentId : ""
      });
    }).catch(function (error) {
      self.setData({ error: error.message || "登录失败" });
    });
  },

  openDetail(event) {
    this.setData({ mode: "detail", currentId: event.currentTarget.dataset.id, error: "", askCancel: false, showPassword: false });
  },

  backToList() {
    this.setData({ mode: "list", currentId: "", error: "", askCancel: false });
  },

  togglePassword() {
    this.setData({ showPassword: true });
  },

  askCancel() {
    this.setData({ askCancel: true });
  },

  dismissCancel() {
    this.setData({ askCancel: false });
  },

  confirmCancel() {
    this.local = model.cancel(this.local, this.data.currentId);
    this.setData({ askCancel: false, mode: "list", currentId: "" });
    this.refresh();
  },

  openScan() {
    this.setData({ mode: "scan", error: "" });
  },

  backToDetail() {
    this.setData({ mode: "detail", error: "" });
  },

  noop() {},

  pickRoom(event) {
    const item = this.current();
    if (!item) {
      return;
    }
    const result = model.scan(this.local, item, event.currentTarget.dataset.room);
    this.local = result.local;
    if (!result.matched) {
      this.setData({ error: result.error });
      return;
    }
    const items = model.applyLocal(this.data.items, this.local);
    this.setData({ items: items, mode: "detail", error: "" });
  }
});
