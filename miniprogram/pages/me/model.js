const APPEAL = "12 月 1 日 7091 超时未扫码";
const APPEAL_DONE = "已提交，待处理";

function profile(session) {
  const stored = session || {};
  return {
    name: stored.name || "张老师",
    qq: stored.qq || "10086001",
    violations: 1,
    blacklist: "未停约",
    account: stored.account || "T1001",
    appeal: APPEAL
  };
}

function submitAppeal() {
  return { done: true, text: APPEAL_DONE };
}

module.exports = {
  APPEAL: APPEAL,
  APPEAL_DONE: APPEAL_DONE,
  profile: profile,
  submitAppeal: submitAppeal
};
