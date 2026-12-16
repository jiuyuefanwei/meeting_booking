const model = require("./model.js");
const session = require("../login/session.js");
const request = require("../../utils/request.js").request;

Page({
  data: {
    mode: "home",
    statusBarHeight: 20,
    name: "",
    qq: "",
    violations: 0,
    blacklist: "未停约",
    account: "",
    explainOpen: false,
    qqOpen: false,
    qqDraft: "",
    qqOk: false,
    noteFirst: model.VIOLATION_NOTE_FIRST,
    noteSecond: model.VIOLATION_NOTE_SECOND,
    feedbacks: [],
    draft: { title: "", content: "", phone: "" },
    images: [],
    formError: ""
  },

  onLoad() {
    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    this.setData({ statusBarHeight: info.statusBarHeight || 20 });
  },

  onShow() {
    if (!session.requireLogin()) {
      return;
    }
    const bar = this.getTabBar && this.getTabBar();
    if (bar) {
      bar.refresh("/pages/me/me");
    }
    this.loadProfile();
  },

  loadProfile() {
    const self = this;
    request({ path: "/api/me", method: "GET" }).then(function (body) {
      const app = getApp();
      if (app && app.globalData) {
        app.globalData.name = body.name;
        app.globalData.qq = body.qq;
        app.globalData.account = body.account;
        app.globalData.role = body.role;
        app.globalData.is_student_admin = body.is_student_admin === true;
        app.globalData.violations = body.violations;
        app.globalData.blacklist = body.blacklist;
      }
      self.setData(model.profile(body));
      const nextBar = self.getTabBar && self.getTabBar();
      if (nextBar) {
        nextBar.refresh("/pages/me/me");
      }
    }).catch(function () {
      self.setData(model.profile(getApp().globalData || {}));
    });
    request({ path: "/api/feedback", method: "GET" }).then(function (list) {
      self.setData({ feedbacks: list });
    }).catch(function () {
      self.setData({ feedbacks: [] });
    });
  },

  toggleExplain() {
    this.setData({ explainOpen: !this.data.explainOpen });
  },

  closeExplain() {
    this.setData({ explainOpen: false });
  },

  openQq() {
    const qq = this.data.qq || "";
    this.setData({
      explainOpen: false,
      qqOpen: true,
      qqDraft: qq,
      qqOk: model.validQq(qq)
    });
  },

  closeQq() {
    this.setData({ qqOpen: false });
  },

  onQqDraft(event) {
    const raw = String(event.detail.value || "").replace(/\D/g, "").slice(0, 11);
    this.setData({ qqDraft: raw, qqOk: model.validQq(raw) });
  },

  saveQq() {
    const raw = String(this.data.qqDraft || "");
    if (!model.validQq(raw)) {
      return;
    }
    const self = this;
    request({ path: "/api/me/qq", method: "POST", data: { qq: raw } }).then(function (body) {
      const app = getApp();
      if (app && app.globalData) {
        app.globalData.qq = body.qq;
      }
      self.setData({ qq: body.qq, qqOpen: false });
    }).catch(function () {
      self.setData({ qqOpen: false });
    });
  },

  noop() {},

  openFeedback() {
    this.setData({ mode: "feedback" });
    this.loadProfile();
  },

  backHome() {
    this.setData({ mode: "home" });
  },

  openNew() {
    this.setData({
      mode: "new",
      draft: { title: "", content: "", phone: "" },
      images: [],
      formError: ""
    });
  },

  backList() {
    this.setData({ mode: "feedback" });
  },

  onTitle(event) {
    this.setData({ "draft.title": event.detail.value, formError: "" });
  },

  onContent(event) {
    this.setData({ "draft.content": event.detail.value, formError: "" });
  },

  onPhone(event) {
    this.setData({ "draft.phone": event.detail.value, formError: "" });
  },

  pickImages() {
    const rest = 4 - this.data.images.length;
    if (rest <= 0) {
      return;
    }
    const self = this;
    wx.chooseMedia({
      count: rest,
      mediaType: ["image"],
      sourceType: ["album", "camera"],
      success(res) {
        const files = res.tempFiles || [];
        const added = files.map(function (file, index) {
          return { id: Date.now() + "-" + index, path: file.tempFilePath };
        });
        self.setData({ images: self.data.images.concat(added) });
      }
    });
  },

  removeImage(event) {
    const index = Number(event.currentTarget.dataset.index);
    const next = this.data.images.slice();
    next.splice(index, 1);
    this.setData({ images: next });
  },

  submitFeedback() {
    const draft = this.data.draft || {};
    const title = (draft.title || "").trim();
    const content = (draft.content || "").trim();
    if (!title) {
      this.setData({ formError: "请填写标题" });
      return;
    }
    if (!content) {
      this.setData({ formError: "请填写反馈内容" });
      return;
    }
    const self = this;
    request({
      path: "/api/feedback",
      method: "POST",
      data: {
        title: title,
        content: content,
        phone: (draft.phone || "").trim(),
        image_count: this.data.images.length
      }
    }).then(function () {
      self.setData({ mode: "feedback", formError: "" });
      self.loadProfile();
    }).catch(function (error) {
      self.setData({ formError: error.message || "请填写反馈内容" });
    });
  },

  logout() {
    const app = getApp();
    function leave() {
      session.clearSession(app.globalData);
      wx.reLaunch({ url: "/pages/login/login" });
    }
    request({ path: "/api/auth/logout", method: "POST" }).then(leave, leave);
  }
});
