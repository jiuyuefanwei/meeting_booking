const test = require('node:test');
const assert = require('node:assert/strict');
const model = require('../src/console.js');
const demo = require('../src/demo.js');
const now = Date.parse('2026-12-10T12:00:00+08:00');
function state() {
  const state = model.initialState(demo.createState(), { getItem: () => null });
  state.operator = 'reviewer'; state.date = '2026-12-10';
  state.rows[state.date] = [{ id:'active', room:'7091', time:'14:00–16:00', status:'未签到', violation:false }];
  state.selectedId='active'; return state;
}
function values(patch) { return Object.assign({name:'7120',room_type:'待确认',capacity:12,capacity_label:'12人以内',bookable:true,cover:'images/rooms/7060.jpg',password:'test-lock'},patch); }
test('release requires a reason and leaves the original unchanged', () => {
  const original=state(); original.releaseReason='  ';
  const next=model.release(original,now);
  assert.equal(next.error,'请填写原因'); assert.equal(original.rows[original.date][0].status,'未签到');
});
test('release records operator/reason/time and defaults to no violation', () => {
  const original=state(); original.releaseReason=' 临时维护 ';
  const next=model.release(original,now); const row=next.rows[next.date][0];
  assert.equal(row.status,'已释放'); assert.equal(row.violation,false); assert.equal(row.release.reason,'临时维护');
  assert.equal(row.release.operator,'reviewer'); assert.equal(next.audit.length,1);
  assert.equal(original.rows[original.date][0].status,'未签到');
});
test('marked release records one violation and cannot repeat', () => {
  const original=state(); original.releaseReason='维护'; original.markViolation=true;
  const next=model.release(original,now); assert.equal(next.rows[next.date][0].violation,true);
  next.selectedId='active'; const repeat=model.release(next,now);
  assert.ok(repeat.error); assert.equal(repeat.audit.length,1);
});
test('past end, ended/cancelled/released status, and missing selection cannot release', () => {
  for(const status of ['已结束','已取消','已释放']) {
    const s=state(); s.rows[s.date][0].status=status; s.releaseReason='维护'; assert.ok(model.release(s,now).error);
  }
  const s=state(); s.releaseReason='维护'; assert.ok(model.release(s,Date.parse('2026-12-10T16:00+08:00')).error);
  s.selectedId='missing'; assert.ok(model.release(s,now).error);
  assert.equal(model.canRelease({status:'使用中',time:'14:00–16:00'},s.date,now),true);
});
test('create/edit preserves identifiers, renames local reservation references, never edits colleague state', () => {
  const s=state(); const created=model.saveRoom(s,null,values()); assert.equal(created.error,'');
  assert.equal(created.state.rooms.length,7); const room=created.state.rooms[6]; assert.ok(room.id);
  const edited=model.saveRoom(created.state,room.id,values({name:'7121'})); assert.equal(edited.state.rooms[6].id,room.id);
  assert.strictEqual(edited.state.accounts,s.accounts); assert.strictEqual(edited.state.appeals,s.appeals);
  const renamed=model.saveRoom(s,'7091',values({name:'7092'})); assert.equal(renamed.state.rows[s.date][0].room,'7092');
});
test('protects the single unbookable 7117 and validates duplicate/invalid input', () => {
  const s=state();
  for(const patch of [{name:'7091'},{room_type:'面试厅'},{name:'面试厅'},{name:'7117'},{capacity:-1},{capacity:1.5},{room_type:'其他'},{cover:'https://example.com/a.png'},{capacity_label:' '},{name:' '}]) assert.ok(model.saveRoom(s,null,values(patch)).error);
  for(const patch of [{name:'7118'},{room_type:'待确认'},{bookable:true}]) assert.ok(model.saveRoom(s,'7117',values({name:'7117',room_type:'面试厅',bookable:false,...patch})).error);
  assert.equal(model.saveRoom(s,'7117',values({name:'7117',room_type:'面试厅',capacity:null,bookable:false})).error,'');
});
test('owned data persists without authentication or colleague data and survives reload', () => {
  const s=state(); s.operator='reviewer'; s.authed=true;
  let saved; const store={setItem:(key,value)=>{assert.equal(key,model.STORAGE_KEY);saved=value;},getItem:()=>saved};
  model.persist(s,store); const parsed=JSON.parse(saved);
  for(const key of ['authed','operator','accounts','appeals','password']) assert.equal(Object.hasOwn(parsed,key),false);
  const loaded=model.initialState(demo.createState(),store); assert.deepEqual(loaded.rooms,s.rooms); assert.equal(loaded.authed,false);
  assert.throws(()=>model.persist(s,{setItem:()=>{throw Error('quota');}}));
  assert.equal(model.initialState(demo.createState(),{getItem:()=>'{broken'}).rooms.length,6);
  assert.equal(model.initialState(demo.createState(),{getItem:()=>{throw Error('blocked');}}).rooms.length,6);
});
