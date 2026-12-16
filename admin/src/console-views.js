/* Chen Hongyu's views. The existing appeals/accounts views and handlers stay in index.html. */
"use strict";
function escapeAttr(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]; });
}
function loginView() {
  const err = state.error ? '<div class="error" role="alert">' + escapeAttr(state.error) + "</div>" : "";
  return '<div class="login"><div class="school-photo" role="img" aria-label="学校照片区域"></div><div class="login-pane"><form class="panel" id="login-form"><h1><span>计算机学院会议室空间预约</span><span>管理端</span></h1><label for="login-account">账号</label><input id="login-account" name="account" type="text" placeholder="请输入账号" autocomplete="username" value="A1001" required /><label for="login-password">密码</label><input id="login-password" name="password" type="password" placeholder="请输入密码" autocomplete="current-password" value="admin-pass" required /><button class="primary" type="submit">登录</button>' + err + "</form></div></div>";
}
function shell() {
  const labels = { reservations: '管理预约申请', rooms: '会议室管理', appeals: '申诉审核与处理', accounts: '用户权限管理' };
  const nav = ['reservations', 'rooms', 'appeals', 'accounts'].map(function (page) {
    return '<button type="button" data-page="' + page + '" class="' + (state.page === page ? 'on' : '') + '"' + (state.page === page ? ' aria-current="page"' : '') + '>' + labels[page] + '</button>';
  }).join('');
  return '<div class="shell"><aside class="side"><div class="side-brand">计算机学院<div class="side-caption">会议室空间预约</div></div><nav aria-label="管理导航">' + nav + '</nav></aside><main class="main"><div class="card">' + body() + '</div></main></div>';
}
function reservations() {
  const rows = state.rows[state.date] || [];
  const selected = rows.find(function (row) { return row.id === state.selectedId; });
  const table = rows.map(function (row) {
    const note = row.release ? '<div class="release-note">原因：' + escapeAttr(row.release.reason) + ' · ' + escapeAttr(row.release.operator) + ' · ' + escapeAttr(new Date(row.release.at).toLocaleString('zh-CN', {timeZone:'Asia/Shanghai'})) + '</div>' : '';
    return '<tr class="' + (row.id === state.selectedId ? 'selected' : '') + '"><td>' + escapeAttr(row.room) + '</td><td>' + escapeAttr(row.time) + '</td><td>' + escapeAttr(row.booker) + '</td><td><span class="status">' + escapeAttr(row.status) + '</span>' + (row.violation ? '<div class="release-note">已记 1 次违约</div>' : '') + note + '</td><td>' + (consoleModel.canRelease(row, state.date) ? '<button type="button" class="secondary" data-id="' + escapeAttr(row.id) + '">选择释放</button>' : '<span class="mark">不可释放</span>') + '</td></tr>';
  }).join('');
  let dialog = '';
  if (selected && consoleModel.canRelease(selected, state.date)) {
    const who = escapeAttr(selected.room) + ' · ' + escapeAttr(selected.time) + ' · ' + escapeAttr(selected.booker);
    const alert = state.error ? '<div class="error" role="alert">' + escapeAttr(state.error) + '</div>' : '';
    dialog = '<dialog class="modal-dialog" id="release-dialog" aria-labelledby="release-title"><form class="modal-form"><header class="drawer-header"><h2 id="release-title">强制释放</h2></header><div class="drawer-body"><p class="hint">' + who + '</p><div class="field"><label for="reason">释放原因</label><input id="reason" type="text" maxlength="500" placeholder="请填写释放原因" value="' + escapeAttr(state.releaseReason) + '" /></div><label class="check"><input id="mark" type="checkbox"' + (state.markViolation ? ' checked' : '') + ' />记 1 次违约</label>' + alert + '</div><footer class="drawer-footer"><button type="button" class="secondary" id="cancel-release">取消</button><button type="button" class="danger" id="release">强制释放</button></footer></form></dialog>';
  }
  return '<div class="section-head"><div><h1>管理预约申请</h1><p class="hint">查看预约记录，按需释放空间。</p></div></div><div class="reservation-tools"><label for="date">预约日期</label><input id="date" type="date" value="' + escapeAttr(state.date) + '" /><span class="hint">北京时间</span></div><div class="table-wrap"><table><thead><tr><th>空间</th><th>时间</th><th>借用者</th><th>状态</th><th>操作</th></tr></thead><tbody>' + (table || '<tr><td colspan="5" class="empty">当天暂无预约</td></tr>') + '</tbody></table></div>' + dialog;
}
function rooms() {
  const table = state.rooms.map(function (room) {
    return '<tr><td>' + escapeAttr(room.name) + '</td><td>' + escapeAttr(room.room_type) + '</td><td>' + escapeAttr(room.capacity_label) + '</td><td><span class="status">' + (room.bookable ? '可预约' : '不可预约') + '</span></td><td><img class="cover" src="' + escapeAttr(room.cover) + '" alt="' + escapeAttr(room.name) + '封面" /></td><td class="room-password">' + (escapeAttr(room.password) || '<span class="mark">未设置</span>') + '</td><td><button type="button" class="secondary" data-edit-room="' + escapeAttr(room.id) + '">编辑</button></td></tr>';
  }).join('');
  return '<div class="section-head"><div><h1>会议室管理</h1><p class="hint">维护空间信息与门锁密码。</p></div><button type="button" class="primary" id="new-room">新增空间</button></div><div class="notice" role="status">' + escapeAttr(state.roomNotice) + '</div><div class="table-wrap"><table><thead><tr><th>名称</th><th>类型</th><th>人数说明</th><th>是否可约</th><th>封面</th><th>门锁密码</th><th>操作</th></tr></thead><tbody>' + table + '</tbody></table></div><dialog class="drawer-dialog" id="room-drawer" aria-labelledby="drawer-title"></dialog>';
}
function saveOwnedState(next) {
  try { consoleModel.persist(next, window.localStorage); state = next; return true; }
  catch (_) { return false; }
}
function openRoomDrawer(id) {
  const room = id ? state.rooms.find(function (item) { return item.id === id; }) : null;
  roomDraft = Object.assign({ name: '', room_type: '待确认', capacity: '', capacity_label: '', bookable: true, cover: '', password: '' }, room);
  const fixed = id === '7117';
  const drawer = document.getElementById('room-drawer');
  const options = ['待确认', '会议室', '面试厅'].map(function (type) { return '<option' + (type === roomDraft.room_type ? ' selected' : '') + ((fixed ? type !== '面试厅' : type === '面试厅') ? ' disabled' : '') + '>' + type + '</option>'; }).join('');
  const coverPreview = roomDraft.cover
    ? '<img id="cover-preview" class="cover-preview" src="' + escapeAttr(roomDraft.cover) + '" alt="这间教室的封面" />'
    : '<div id="cover-preview" class="cover-preview is-empty">上传这间教室的照片</div>';
  drawer.innerHTML = '<form class="room-form" id="room-form"><header class="drawer-header"><h2 id="drawer-title">' + (room ? '编辑空间' : '新增空间') + '</h2><button type="button" class="drawer-close" id="close-drawer" aria-label="关闭抽屉">关闭</button></header><div class="drawer-body"><div class="field"><label for="room-name">名称</label><input id="room-name" name="name" maxlength="40" required value="' + escapeAttr(roomDraft.name) + '"' + (fixed ? ' disabled' : '') + ' /></div><div class="field"><label for="room-type">类型</label><select id="room-type" name="room_type">' + options + '</select></div><div class="field"><label for="room-capacity">人数（未知时留空）</label><input id="room-capacity" name="capacity" type="number" min="1" step="1" value="' + escapeAttr(roomDraft.capacity) + '"' + (fixed ? ' disabled' : '') + ' /></div><div class="field"><label for="room-label">人数说明</label><input id="room-label" name="capacity_label" maxlength="80" required value="' + escapeAttr(roomDraft.capacity_label) + '" /></div><div class="field"><label class="check"><input id="room-bookable" name="bookable" type="checkbox"' + (roomDraft.bookable ? ' checked' : '') + (fixed ? ' disabled' : '') + ' />开放预约</label></div><div class="field"><label for="cover-file">封面</label>' + coverPreview + '<input id="cover-file" type="file" accept="image/jpeg,image/png,image/webp" aria-label="更换这间教室的封面" /><p class="hint">最大 2 MB</p></div><div class="field"><label for="room-password">门锁密码</label><input id="room-password" name="password" type="text" maxlength="80" autocomplete="off" value="' + escapeAttr(roomDraft.password) + '" /></div><div class="error" role="alert" id="room-error"></div></div><footer class="drawer-footer"><button type="button" class="secondary" id="cancel-room">取消</button><button type="submit" class="primary" id="save-room">保存</button></footer></form>';
  function focusTrigger() {
    const trigger = id ? Array.from(app.querySelectorAll('[data-edit-room]')).find(function (button) { return button.dataset.editRoom === id; }) : document.getElementById('new-room');
    if (trigger) trigger.focus();
  }
  const close = function () { drawer.close(); roomDraft = null; focusTrigger(); };
  document.getElementById('close-drawer').onclick = close;
  document.getElementById('cancel-room').onclick = close;
  drawer.oncancel = function (event) { event.preventDefault(); close(); };
  document.getElementById('cover-file').onchange = async function (event) {
    const file = event.target.files[0];
    const error = document.getElementById('room-error');
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) { error.textContent = '请选择不超过 2 MB 的 JPG、PNG 或 WebP 图片'; event.target.value = ''; return; }
    const save = document.getElementById('save-room'); save.disabled = true;
    const currentDraft = roomDraft;
    try {
      const source = await new Promise(function (resolve, reject) { const reader = new FileReader(); reader.onload = function () { resolve(reader.result); }; reader.onerror = reject; reader.readAsDataURL(file); });
      await new Promise(function (resolve, reject) { const image = new Image(); image.onload = resolve; image.onerror = reject; image.src = source; });
      if (roomDraft !== currentDraft || !drawer.open) return;
      roomDraft.cover = source;
      const preview = document.getElementById('cover-preview');
      const image = document.createElement('img');
      image.id = 'cover-preview';
      image.className = 'cover-preview';
      image.alt = '这间教室的封面';
      image.src = source;
      preview.replaceWith(image);
      error.textContent = '';
    } catch (_) { if (roomDraft === currentDraft) error.textContent = '图片无法读取，请重新选择'; }
    finally { save.disabled = false; }
  };
  document.getElementById('room-form').onsubmit = function (event) {
    event.preventDefault();
    const data = new FormData(event.target);
    const values = { name: fixed ? '7117' : data.get('name'), room_type: data.get('room_type'), capacity: fixed ? null : data.get('capacity'), capacity_label: data.get('capacity_label'), bookable: !fixed && data.get('bookable') === 'on', password: data.get('password'), cover: roomDraft.cover };
    const result = consoleModel.saveRoom(state, id, values);
    if (result.error) { document.getElementById('room-error').textContent = result.error; return; }
    if (typeof window.saveRoomRemote === "function") {
      window.saveRoomRemote(id, values).then(function (remote) {
        if (!drawer.open) return;
        if (remote && remote.error) { document.getElementById("room-error").textContent = remote.error; return; }
        drawer.close(); roomDraft = null; draw(); focusTrigger();
      });
      return;
    }
    if (!saveOwnedState(result.state)) { document.getElementById('room-error').textContent = '保存失败，请检查浏览器存储空间后重试'; return; }
    drawer.close(); roomDraft = null; draw(); focusTrigger();
  };
  drawer.showModal();
}
