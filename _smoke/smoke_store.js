// 数据层冒烟测试：用内存 Map 模拟 wx.Storage，驱动 store.js 全链路
const path = require('path');
const mem = new Map();
global.wx = {
  getStorageSync(k) { return mem.has(k) ? JSON.parse(mem.get(k)) : ''; },
  setStorageSync(k, v) { mem.set(k, JSON.stringify(v)); },
  showToast() {},
  vibrateShort() {}
};

const MP = path.join(__dirname, '..', 'miniprogram');
const store = require(path.join(MP, 'utils/store.js'));
const view = require(path.join(MP, 'utils/view.js'));
const game = require(path.join(MP, 'utils/game.js'));
const CONFIG = require(path.join(MP, 'utils/config.js'));

let pass = 0, fail = 0;
function ok(cond, name) {
  if (cond) { pass++; console.log('  PASS', name); }
  else { fail++; console.log('  FAIL', name); }
}

console.log('== 1. 初始化 ==');
const st = store.init();
ok(st && st.pet && st.today, 'init 返回完整存档');
ok(st.today.tasks.length > 0, '首次 init 生成今日任务（' + st.today.tasks.length + ' 条）');
ok(st.today.tasks.every(t => !t.done), '新任务均为未完成');

console.log('== 2. 登录 ==');
const r1 = store.finishLogin({ petName: '阿黄', nickName: '小明' });
ok(store.state.user.logged === true, 'finishLogin 标记已登录');
ok(store.state.pet.name === '阿黄', '宠物改名生效');

console.log('== 3. 打卡结算 ==');
const uid = store.state.today.tasks[0].uid;
const before = store.state.wallet.coins;
const r2 = store.completeTask(uid);
ok(r2.ok === true, 'completeTask 成功');
ok(store.state.wallet.coins > before, '金币增加 ' + before + ' -> ' + store.state.wallet.coins);
ok(store.state.streak.current === 1, '连续天数 = 1');
ok(store.state.streak.lastDate.length === 10, 'lastDate 已登记');
const dup = store.completeTask(uid);
ok(dup.ok === false, '重复打卡被拒绝');
const undo = store.undoTask(uid);
ok(undo.ok === true && !store.state.today.tasks[0].done, '撤销打卡生效');

console.log('== 4. 添加任务 ==');
const add1 = store.addTask('walk6000');
ok(add1.ok === true, '从任务库添加 walk6000');
const add2 = store.addTask('walk6000');
ok(add2.ok === false, '同日重复添加被拒绝');
const add3 = store.addTask('no_such_id');
ok(add3.ok === false, '不存在的任务 id 被拒绝');

console.log('== 5. 自建动作 ==');
const c1 = store.addCustomTask({ name: '瑜伽 20 分钟', icon: '🧘', unit: '分钟', target: 20, difficulty: 'easy' });
ok(c1.ok === true, 'addCustomTask 成功');
ok(store.state.plan.customDefs.length === 1, 'customDefs 已记录');
const cUid = store.state.today.tasks[store.state.today.tasks.length - 1].uid;
const cDone = store.completeTask(cUid);
ok(cDone.ok === true, '自建动作可打卡');

console.log('== 6. 独立运动记录 ==');
const w1 = store.logWorkout({ name: '自由训练', difficulty: 'hard', minutes: 30 });
ok(w1.ok === true && store.state.today.standalone.length === 1, 'logWorkout 记录成功');

console.log('== 7. 喂食与抚摸 ==');
const f1 = store.feedPet('f_riceball');
ok(f1.ok === true, '喂食 f_riceball 成功');
ok(store.state.inventory.foods.f_riceball === 1, '食物扣减为 1');
const f2 = store.feedPet('f_protein');
ok(f2.ok === false, '背包没有的食物被拒绝');
const t1 = store.touchPet();
ok(t1.ok === true, '抚摸成功');

console.log('== 8. 商店 ==');
store.debugAddCoins(5000);
const b1 = store.buyItem('f_protein');
ok(b1.ok === true && (store.state.inventory.foods.f_protein || 0) === 1, '买蛋白粉成功');
const b2 = store.buyItem('c_band');
ok(b2.ok === true && store.state.pet.ownedClothes.includes('c_band'), '买头带成功');
const b3 = store.buyItem('c_band');
ok(b3.ok === false, '重复购买服饰被拒绝');
const e1 = store.equip('c_band');
ok(e1.ok === true && store.state.pet.hat === 'c_band', '穿戴头带生效');

console.log('== 9. 计划切换 ==');
const p1 = store.setPlan('fatburn');
ok(p1.ok === true && store.state.plan.templateId === 'fatburn', '切换燃脂计划成功');
const pp = game.planProgress(store.state);
ok(pp.total === 28 && pp.day === 1, '计划进度 1/28');

console.log('== 10. 视图模型 ==');
const vm = view.build(store.state);
ok(vm.greeting && vm.today && vm.pet, 'view.build 返回完整视图模型');
ok(vm.today.tasks.length === store.state.today.tasks.length, '今日任务视图与数据一致');
const cal = view.calendar(store.state, 12);
ok(cal.rows.length === 12 && cal.rows[0].length === 7, '热力图 12 列 x 7 行');
const r7 = view.recent7(store.state);
ok(r7.length === 7, '最近 7 天数据');
const wall = view.achievementWall(store.state);
ok(wall.length === CONFIG.ACHIEVEMENTS.length, '成就墙 ' + wall.length + ' 项');
const gal = view.stageGallery(store.state);
ok(gal.length === 6 && gal[0].unlocked, '形态图鉴 6 段，蛋已解锁');

console.log('== 11. 成就解锁 ==');
const evs = store.drainEvents();
ok(Array.isArray(evs), '事件队列可取出');

console.log('== 12. 跨天归档 ==');
const oldDate = store.state.today.date;
store.state.today.date = '2026-11-05'; // 模拟昨天
store.rollDate();
ok(store.state.history['2026-11-05'], '昨天已归档到 history');
ok(store.state.today.date !== '2026-11-05', 'today 已翻到新日期');
const rebuilt = store.state.today.tasks;
ok(rebuilt.length > 0 && rebuilt.every(t => !t.done), '新一天任务重建（' + rebuilt.length + ' 条）');

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
