const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.join(__dirname, "..");
const request = require("../utils/request");

test("app.json registers login and the three tabs", function () {
  const app = JSON.parse(fs.readFileSync(path.join(root, "app.json"), "utf8"));
  assert.deepEqual(app.pages, [
    "pages/login/login",
    "pages/rooms/rooms",
    "pages/reservations/reservations",
    "pages/me/me"
  ]);
  assert.equal(app.tabBar.color, "#8A8A8A");
  assert.equal(app.tabBar.selectedColor, "#005767");
  assert.equal(app.tabBar.backgroundColor, "#FFFFFF");
  assert.deepEqual(
    app.tabBar.list.map(function (item) {
      return item.text;
    }),
    ["空间预约", "预约记录", "我的"]
  );
  assert.equal(
    app.tabBar.list.some(function (item) {
      return item.pagePath === "pages/login/login";
    }),
    false
  );
  app.pages.forEach(function (page) {
    ["js", "json", "wxml", "wxss"].forEach(function (ext) {
      assert.equal(fs.existsSync(path.join(root, page + "." + ext)), true, page);
    });
  });
});

test("shared stylesheet keeps the locked colors and class names", function () {
  const css = fs.readFileSync(path.join(root, "app.wxss"), "utf8");
  ["#F4F7F7", "#FFFFFF", "#005767", "#1A1A1A", "#667085", "#E6E6E6", "#B42318", "#D6E6E8", "#3E7C86", "#8A8A8A"].forEach(
    function (color) {
      assert.equal(css.indexOf(color) >= 0, true, color);
    }
  );
  [".page", ".card", ".primary", ".muted", ".error", ".slot-busy", ".disabled", ".btn-primary", ".btn-secondary", ".input", ".title", ".hint"].forEach(
    function (name) {
      assert.equal(css.indexOf(name) >= 0, true, name);
    }
  );
});

test("request uses the fixed base, bearer token, and the server message unchanged", async function () {
  assert.equal(request.BASE_URL, "http://127.0.0.1:8000");
  assert.deepEqual(request.bearerHeader(""), {});
  assert.deepEqual(request.bearerHeader("abc"), { Authorization: "Bearer abc" });
  assert.equal(request.failureMessage({ message: "还没有预约权限" }), "还没有预约权限");
  assert.equal(request.failureMessage({ detail: "其他字段" }), "");

  const calls = [];
  global.getApp = function () {
    return { globalData: { token: "demo-token" } };
  };
  global.wx = {
    request: function (options) {
      calls.push(options);
      options.success({ statusCode: 400, data: { message: "该时段已被占用" } });
    }
  };

  await assert.rejects(request.request({ path: "/api/reservations", method: "POST", data: { room: "7091" } }), function (error) {
    assert.equal(error.message, "该时段已被占用");
    return true;
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "http://127.0.0.1:8000/api/reservations");
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].header.Authorization, "Bearer demo-token");
  assert.deepEqual(calls[0].data, { room: "7091" });
});
