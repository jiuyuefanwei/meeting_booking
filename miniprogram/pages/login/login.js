const session = require("./session.js");
const request = require("../../utils/request.js").request;

Page({
  data: {
    account: "",
    password: "",
    error: "",
    photoHeight: 240,
    photoFailed: false
  },

  onLoad() {
    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    const height = (info.windowHeight || 640) * 0.36;
    this.setData({ photoHeight: Math.round(height) });
  },

  onPhotoError() {
    this.setData({ photoFailed: true });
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
      wx.switchTab({ url: session.homePath(next) });
    }).catch(function (error) {
      self.setData({ error: error.message || "登录失败" });
    });
  }
});
