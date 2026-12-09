const BASE_URL = "http://127.0.0.1:8000";

function bearerHeader(token) {
  if (!token) {
    return {};
  }
  return { Authorization: "Bearer " + token };
}

function failureMessage(data) {
  if (data && typeof data.message === "string") {
    return data.message;
  }
  return "";
}

function request(options) {
  const token = getApp().globalData.token;
  const path = options.path || "";
  return new Promise(function (resolve, reject) {
    wx.request({
      url: BASE_URL + path,
      method: options.method || "GET",
      data: options.data,
      header: Object.assign(
        { "Content-Type": "application/json" },
        bearerHeader(token)
      ),
      success: function (res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
          return;
        }
        reject({ message: failureMessage(res.data) });
      },
      fail: function () {
        reject({ message: "" });
      }
    });
  });
}

module.exports = {
  BASE_URL: BASE_URL,
  bearerHeader: bearerHeader,
  failureMessage: failureMessage,
  request: request
};
