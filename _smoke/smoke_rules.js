// 深层规则测试：全勤奖励 / 连击里程碑 / 形态进化 / 断签惩罚 / 空override
const path = require('path');
const mem = new Map();
global.wx = {
  getStorageSync(k) { return mem.has(k) ? JSON.parse(mem.get(k)) : ''; },
  setStorageSync(k, v) { mem.set(k, JSON.stringify(v)); },
  showToast() {}, vibrateShort() {}
};
const MP = path.join(__dirname, '..', 'miniprogram');
const store = require(path.join(MP, 'utils/store.js'));
const util = require(path.join(MP, 'utils/util.js'));

let pass = 0, fail = 0;
function ok(c, n) { if (c) { pass++; console.log('  PASS', n); } else { fail++; console.log('  FAIL', n); } }

store.init();
store.finishLogin({ petName: '阿黄', nickName: '小明' });

console.log('== 全勤奖励 ==');
const tasks = store.state.today.tasks;
let last = null;
tasks.forEach(function (t) { last = store.completeTask(t.uid); });
ok(last && last.perfect, '完成全部任务触发全勤奖励');
ok(store.state.today.perfectRewarded === true, 'perfectRewarded 已标记');
const extra = store.completeTask; // noop
const again = store.state.today.tasks.map(t => t.done).every(Boolean);
ok(again, '所有任务 done');

console.log('== 连击里程碑（模拟连续 7 天）==');
// 直接把 streak 拨到昨天（第 6 天），今天打卡即第 7 天
const y1 = util.offsetDateStr(util.todayStr(), -1);
store.state.streak.current = 6;
store.state.streak.best = 6;
store.state.streak.lastDate = y1;
store.state.today.streakRewarded = []; // 今天还没领过
const m = store.logWorkout({ name: 'x', difficulty: 'easy', minutes: 10 });
ok(m.milestone && m.milestone.days === 7, '第 7 天触发里程碑');
ok(m.milestone && m.milestone.coin === 200 && m.milestone.exp === 100, '里程碑奖励 200 金币 / 100 经验');

console.log('== 形态进化（灌经验到 Lv.3 破壳）==');
// 反复记录运动直到升级
let evolved = null;
for (let i = 0; i < 30; i++) {
  const r = store.logWorkout({ name: '刷经验', difficulty: 'hard', minutes: 1 });
  if (r.stageChanged) { evolved = r; break; }
}
ok(evolved !== null, '触发形态进化');
ok(store.state.pet.level >= 3 && store.state.pet.stageKey !== 'egg', '已破壳（实际：' + store.state.pet.stageKey + ' Lv.' + store.state.pet.level + '）');

console.log('== 成就解锁 ==');
const ach = Object.keys(store.state.achievements);
ok(ach.includes('a_first'), '解锁「第一步」');
ok(ach.includes('a_hatch'), '解锁「破壳而出」');
ok(ach.includes('a_streak7'), '解锁「一周不辍」');
ok(ach.includes('a_perfect'), '解锁「全勤一天」');

console.log('== 断签惩罚 ==');
store.state.pet.mood = 80;
store.state.streak.current = 5;
store.state.streak.lastDate = util.offsetDateStr(util.todayStr(), -3); // 断 2 天
const t2 = store.tick();
ok(t2.brokeDays === 2, '检测到断签 2 天');
ok(store.state.streak.current === 0, '连击清零');
ok(store.state.pet.mood === 65, '心情 -15（实际 ' + store.state.pet.mood + '）');

console.log('== 空 override 语义 ==');
const d = store.state.today.date;
store.commit(function (s) { s.plan.overrides[d] = []; });
const rebuilt = store.state.today.tasks;
ok(Array.isArray(rebuilt), '空 override 不崩溃');
const bt = require(path.join(MP, 'utils/game.js')).buildDailyTasks(store.state, d);
ok(bt.length === 0, '空 override = 当天无任务（不回落模板）');

console.log('== 离线衰减 ==');
store.state.pet.hunger = 50;
store.state.pet.lastDecayAt = Date.now() - 5 * 3600000; // 5 小时前
const t3 = store.tick();
ok(t3.decay.hungerLost === Math.round(5 * 1.25), '5 小时衰减 ' + t3.decay.hungerLost + ' 点饱食');
ok(store.state.pet.hunger === 50 - Math.round(6.25), '饱食 50 -> ' + store.state.pet.hunger);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
