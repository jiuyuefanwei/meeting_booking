const session = require("./session.js");
const request = require("../../utils/request.js").request;

Page({
  data: {
    account: "",
    password: "",
    error: "",
    statusBarHeight: 20
  },

  onLoad() {
    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    this.setData({ statusBarHeight: info.statusBarHeight || 20 });
  },

  onAccount(event) {
    this.setData({ account: event.detail.value, error: "" });
  },

  onPassword(event) {
    this.setData({ password: event.detail.value, error: "" });
  },

  submit() {
    const self = this;
    session.login(request, this.data.account, this.data.password).then(function (next) {
      session.applySession(getApp().globalData, next);
      wx.switchTab({ url: "/pages/rooms/rooms" });
    }).catch(function (error) {
      self.setData({ error: error.message || "登录失败" });
    });
  }
});
