const model = require("./model.js");
const session = require("../login/session.js");

Page({
  data: {
    mode: "home",
    statusBarHeight: 20,
    name: "张老师",
    qq: "10086001",
    violations: 1,
    blacklist: "未停约",
    account: "T1001",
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
    const stored = getApp().globalData || {};
    this.setData(Object.assign({}, model.profile(stored), { feedbacks: model.loadFeedback() }));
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
    const app = getApp();
    if (app && app.globalData) {
      app.globalData.qq = raw;
    }
    this.setData({ qq: raw, qqOpen: false });
  },

  noop() {},

  openFeedback() {
    this.setData({ mode: "feedback", feedbacks: model.loadFeedback() });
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
    const next = model.addFeedback({
      title: title,
      content: content,
      phone: (draft.phone || "").trim(),
      images: this.data.images.map(function (item) { return item.path; }),
      createdAt: Date.now()
    });
    this.setData({ mode: "feedback", feedbacks: next, formError: "" });
  },

  logout() {
    session.clearSession(getApp().globalData);
    wx.reLaunch({ url: "/pages/login/login" });
  }
});
