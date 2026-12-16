const session = require("../pages/login/session.js");

const ALL = [
  { pagePath: "/pages/rooms/rooms", text: "空间预约" },
  { pagePath: "/pages/reservations/reservations", text: "预约记录" },
  { pagePath: "/pages/me/me", text: "我的" }
];

Component({
  data: {
    selected: 0,
    color: "#8A8A8A",
    selectedColor: "#005767",
    list: ALL
  },

  methods: {
    refresh(path) {
      const stored = getApp().globalData || {};
      const list = session.canBook(stored) ? ALL : ALL.slice(1);
      let selected = 0;
      for (let i = 0; i < list.length; i += 1) {
        if (list[i].pagePath === path) {
          selected = i;
        }
      }
      this.setData({ list: list, selected: selected });
    },

    switchTab(event) {
      const url = event.currentTarget.dataset.path;
      wx.switchTab({ url: url });
    }
  }
});
