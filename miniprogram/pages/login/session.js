const QQ = {
  T1001: "10086001",
  S2001: "10086002",
  S2002: "10086003"
};

function sessionFrom(body) {
  return {
    token: body.token,
    account: body.account,
    name: body.name,
    role: body.role,
    is_student_admin: body.is_student_admin === true,
    qq: typeof body.qq === "string" ? body.qq : (QQ[body.account] || "")
  };
}

function canBook(session) {
  if (!session) {
    return false;
  }
  return session.role === "teacher" || session.is_student_admin === true;
}

function homePath(session) {
  return canBook(session) ? "/pages/rooms/rooms" : "/pages/reservations/reservations";
}

function applySession(globalData, session) {
  globalData.token = session.token;
  globalData.account = session.account;
  globalData.name = session.name;
  globalData.role = session.role;
  globalData.is_student_admin = session.is_student_admin;
  globalData.qq = session.qq;
}

function requireLogin() {
  const app = getApp();
  const stored = app && app.globalData;
  if (stored && stored.token) {
    return true;
  }
  wx.reLaunch({ url: "/pages/login/login" });
  return false;
}

function clearSession(globalData) {
  globalData.token = "";
  globalData.account = "";
  globalData.name = "";
  globalData.role = "";
  globalData.is_student_admin = false;
  globalData.qq = "";
}

function login(request, account, password) {
  return request({
    path: "/api/auth/login",
    method: "POST",
    data: { account: account, password: password }
  }).then(function (body) {
    return sessionFrom(body);
  }).catch(function (error) {
    return Promise.reject({ message: error && error.message ? error.message : "登录失败" });
  });
}

module.exports = {
  sessionFrom: sessionFrom,
  canBook: canBook,
  homePath: homePath,
  applySession: applySession,
  requireLogin: requireLogin,
  clearSession: clearSession,
  login: login
};
