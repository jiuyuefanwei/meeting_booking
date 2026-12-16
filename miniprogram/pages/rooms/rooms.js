const model = require("./model.js");
const api = require("./api.js");
const session = require("../login/session.js");
const request = require("../../utils/request.js").request;

Page({
  data: Object.assign({ statusBarHeight: 20 }, model.initialState(model.todayIso(new Date()))),

  onLoad() {
    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    this.setData({ statusBarHeight: info.statusBarHeight || 20 });
  },

  apply(state) {
    this.setData(state);
  },

  sessionState(state) {
    const app = getApp();
    const stored = app && app.globalData ? app.globalData : {};
    if (!stored.name) {
      return state;
    }
    return model.setUser(state, { account: stored.account, bookerName: stored.name, qq: stored.qq || "" });
  },

  load(state) {
    const next = this.sessionState(state);
    this._ticket = (this._ticket || 0) + 1;
    const ticket = this._ticket;
    const self = this;
    api.loadDay(request, next).then(function (loaded) {
      if (ticket === self._ticket) {
        self.apply(loaded);
      }
    });
  },

  onShow() {
    if (!session.requireLogin()) {
      return;
    }
    const stored = getApp().globalData || {};
    if (!session.canBook(stored)) {
      wx.switchTab({ url: "/pages/reservations/reservations" });
      return;
    }
    const bar = this.getTabBar && this.getTabBar();
    if (bar) {
      bar.refresh("/pages/rooms/rooms");
    }
    this.load(this.data);
  },

  shiftWeek(event) {
    const previous = this.data.selected;
    const next = model.shiftWeek(this.data, event.currentTarget.dataset.dir);
    this.apply(next);
    if (next.selected !== previous) {
      this.load(next);
    }
  },

  pickDay(event) {
    const previous = this.data.selected;
    const next = model.selectDay(this.data, event.currentTarget.dataset.date);
    this.apply(next);
    if (next.selected !== previous) {
      this.load(next);
    }
  },

  switchView(event) {
    this.apply(model.setView(this.data, event.currentTarget.dataset.view));
  },

  toggleHelp() {
    this.apply(model.toggleHelp(this.data));
  },

  tapBlank() {
    if (this.data.helpOpen) {
      this.apply(model.closeHelp(this.data));
    }
  },

  tapRow(event) {
    this.apply(model.openFromTimeline(this.data, event.currentTarget.dataset.name));
  },

  tapEvent(event) {
    this.apply(model.openEvent(this.data, event.currentTarget.dataset.id));
  },

  tapBook(event) {
    this.apply(model.openFromFilter(this.data, event.currentTarget.dataset.name));
  },

  tapBusy(event) {
    this.apply(model.openBusy(this.data, event.currentTarget.dataset.id));
  },

  closeDetail() {
    this.apply(model.closeDetail(this.data));
  },

  openSheet(event) {
    const next = model.openFilterSheet(this.data, event.currentTarget.dataset.sheet);
    this._pickHour = next.pickHour;
    this._pickMinute = next.pickMinute;
    this.apply(next);
  },

  closeSheet() {
    this.apply(model.setFilter(this.data, { sheet: "", sheetError: "" }));
  },

  scrollHour(event) {
    const hours = this.data.wheelHours;
    const index = Math.max(0, Math.min(hours.length - 1, Math.round(event.detail.scrollTop / 44)));
    this._pickHour = hours[index];
  },

  scrollMinute(event) {
    const minutes = this.data.wheelMinutes;
    const index = Math.max(0, Math.min(minutes.length - 1, Math.round(event.detail.scrollTop / 44)));
    this._pickMinute = minutes[index];
  },

  confirmTime() {
    this.apply(model.confirmFilterTime(this.data, this._pickHour || this.data.pickHour, this._pickMinute || this.data.pickMinute));
  },

  clearOne() {
    this.apply(model.clearFilterSide(this.data));
  },

  clearPick(event) {
    if (event.currentTarget.dataset.kind === "band") {
      this.apply(model.setFilter(this.data, { band: "", sheet: "" }));
      return;
    }
    this.apply(model.setFilter(this.data, { roomType: "全部", sheet: "" }));
  },

  pickBand(event) {
    const id = event.currentTarget.dataset.id;
    this.apply(model.setFilter(this.data, { band: !id || id === "none" ? "" : id, sheet: "" }));
  },

  pickType(event) {
    this.apply(model.setFilter(this.data, { roomType: event.currentTarget.dataset.type, sheet: "" }));
  },

  clearTime() {
    this.apply(model.setFilter(this.data, { filterStart: "", filterEnd: "", sheet: "" }));
  },

  openCardTime(event) {
    const next = model.openCardTime(this.data, event.currentTarget.dataset.side);
    this._pickHour = next.pickHour;
    this._pickMinute = next.pickMinute;
    this.apply(next);
  },

  openBorrower() {
    this.apply(model.openBorrower(this.data));
  },

  searchBorrower(event) {
    this.apply(model.setBorrowerQuery(this.data, event.detail.value));
  },

  pickBorrower(event) {
    this.apply(model.pickBorrower(this.data, event.currentTarget.dataset.account));
  },

  confirmBorrower() {
    this.apply(model.confirmBorrower(this.data));
  },

  changeQq(event) {
    this.apply(model.setCard(this.data, { qq: event.detail.value }));
  },

  changeReason(event) {
    this.rememberCard({ reason: event.detail.value });
  },

  rememberCard(patch) {
    const next = model.setCard(this.data, patch);
    this.data.card = next.card;
    if (this.data.error) {
      this.setData({ error: "" });
    }
  },

  closeCard() {
    this.apply(model.closeCard(this.data));
  },

  submitCard() {
    const now = new Date();
    const nowIso = model.todayIso(now) + "T" + String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
    const self = this;
    api.submitDay(request, this.data, nowIso).then(function (result) {
      self.apply(result.state);
      if (result.created) {
        wx.switchTab({ url: "/pages/reservations/reservations" });
      }
    });
  },

  noop() {}
});
