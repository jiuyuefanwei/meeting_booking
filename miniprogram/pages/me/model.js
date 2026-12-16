const VIOLATION_NOTE_FIRST = "超时15分钟未扫码时，违约次数加 1。";
const VIOLATION_NOTE_SECOND = "当违约次数累计7次，加入黑名单7天。每学期初次数重置。";
const STATUS_PENDING = "待处理";
const FEEDBACK_KEY = "me_feedback";

function validQq(value) {
  return /^\d{1,11}$/.test(String(value || ""));
}

function profile(session) {
  const stored = session || {};
  return {
    name: stored.name || "",
    qq: stored.qq || "",
    violations: Number(stored.violations || 0),
    blacklist: stored.blacklist || "未停约",
    account: stored.account || ""
  };
}

function loadFeedback() {
  try {
    const list = wx.getStorageSync(FEEDBACK_KEY);
    return Array.isArray(list) ? list : [];
  } catch (error) {
    return [];
  }
}

function addFeedback(item) {
  const list = loadFeedback();
  const entry = {
    id: "f" + Date.now(),
    title: item.title,
    content: item.content,
    phone: item.phone,
    images: item.images || [],
    status: STATUS_PENDING,
    createdAt: item.createdAt || 0
  };
  const next = [entry].concat(list);
  try {
    wx.setStorageSync(FEEDBACK_KEY, next);
  } catch (error) {
    return list;
  }
  return next;
}

module.exports = {
  VIOLATION_NOTE_FIRST: VIOLATION_NOTE_FIRST,
  VIOLATION_NOTE_SECOND: VIOLATION_NOTE_SECOND,
  STATUS_PENDING: STATUS_PENDING,
  validQq: validQq,
  profile: profile,
  loadFeedback: loadFeedback,
  addFeedback: addFeedback
};
