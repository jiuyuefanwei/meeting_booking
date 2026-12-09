const model = require("./model.js");
const session = require("../login/session.js");

Page({
  data: {
    mode: "home",
    name: "张老师",
    qq: "10086001",
    violations: 1,
    blacklist: "未停约",
    account: "T1001",
    appeal: model.APPEAL,
    note: "",
    doneText: "",
    initial: "张",
    statusBarHeight: 20
  },

  onLoad() {
    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    this.setData({ statusBarHeight: info.statusBarHeight || 20 });
  },

  onShow() {
    if (!session.requireLogin()) {
      return;
    }
    const stored = getApp().globalData || {};
    const next = model.profile(stored);
    this.setData(Object.assign({ initial: (next.name || "张").slice(0, 1) }, next));
  },

  openAppeal() {
    this.setData({ mode: "appeal" });
  },

  closeAppeal() {
    this.setData({ mode: "home", doneText: "", note: "" });
  },

  onNote(event) {
    this.setData({ note: event.detail.value });
  },

  submitAppeal() {
    const result = model.submitAppeal();
    this.setData({ doneText: result.text });
  },

  logout() {
    session.clearSession(getApp().globalData);
    wx.reLaunch({ url: "/pages/login/login" });
  }
});
