// utils/debug.js —— 开发调试通道（仅开发者工具控制台使用，正式版不会暴露入口）
// 用法：微信开发者工具 → 调试器 Console：
//   getApp().debug.maxLevel()      宠物直升满级（默认 Lv.30，传说体 👑）
//   getApp().debug.coins(99999)    加金币
//   getApp().debug.ownAll()        拥有全部服饰 + 食物各 99 个
//   getApp().debug.unlockAll()     解锁全部成就
//   getApp().debug.streak(30)      连续打卡 30 天（会同步热力图/统计）
//   getApp().debug.fillHistory()   回填近 30 天打卡记录（热力图满格效果）
//   getApp().debug.reset()         清空存档重来
// 执行后切换到任意 tab 或下拉刷新即可看到效果（页面在 onShow 时重建视图）。

const store = require('./store.js');
const view = require('./view.js');
const game = require('./game.js');
const util = require('./util.js');
const CONFIG = require('./config.js');

/** 修改后统一落盘 + 刷新派生数据；返回宠物摘要方便控制台确认 */
function apply() {
  const s = store.state;
  view.refreshDerived(s);
  store.persist();
  return 'Lv.' + s.pet.level + ' ' + game.stageOf(s.pet.level).name +
    ' | 金币 ' + s.wallet.coins + ' | 饱食 ' + s.pet.hunger + ' | 心情 ' + s.pet.mood;
}

/** 宠物直升满级 */
function maxLevel(target) {
  const s = store.state;
  const lv = Math.max(2, Math.min(99, target || 30)); // 传说体门槛 Lv.26
  s.pet.level = lv;
  s.pet.exp = 0;
  s.pet.stageKey = game.stageOf(lv).key;
  s.pet.hunger = 100;
  s.pet.mood = 100;
  return apply();
}

/** 加金币 */
function coins(n) {
  store.debugAddCoins(n || 99999);
  return apply();
}

/** 拥有全部服饰 + 每种食物 99 个 */
function ownAll() {
  const s = store.state;
  const all = game.allGear().map(function (g) { return g.id; });
  s.pet.ownedClothes = all;
  CONFIG.FOODS.forEach(function (f) { s.inventory.foods[f.id] = 99; });
  return apply();
}

/** 解锁全部成就 */
function unlockAll() {
  const s = store.state;
  const now = Date.now();
  CONFIG.ACHIEVEMENTS.forEach(function (a) { s.achievements[a.id] = now; });
  return apply();
}

/** 设置连续打卡天数（同步 best / totalDays / 连击记录） */
function streak(days) {
  const s = store.state;
  const d = Math.max(0, days || 30);
  const today = util.todayStr();
  const dates = [];
  for (let i = d - 1; i >= 0; i--) dates.push(util.offsetDateStr(today, -i));
  s.streak.current = d;
  s.streak.best = Math.max(s.streak.best, d);
  s.streak.totalDays = Math.max(s.streak.totalDays, d);
  s.streak.lastDate = today;
  s.streak.dates = dates;
  return apply();
}

/** 回填近 N 天打卡历史（热力图满格、统计页有数据） */
function fillHistory(n) {
  const s = store.state;
  const days = Math.max(1, Math.min(60, n || 30));
  const today = util.todayStr();
  for (let i = 1; i <= days; i++) {
    const d = util.offsetDateStr(today, -i);
    if (!s.history[d]) {
      // 与 rollDate 归档格式一致：3 条已完成任务 → 热力图满级（深绿）
      s.history[d] = {
        tasks: [{ done: true }, { done: true }, { done: true }],
        standalone: [],
        coin: 60,
        exp: 40,
        minutes: 20
      };
    }
  }
  s.stats.totalTasks += days * 3;
  s.stats.totalMinutes += days * 20;
  s.wallet.totalEarned += days * 60;
  return apply();
}

/** 清空存档重来 */
function reset() {
  store.resetAll();
  return '已重置，回到登录页重新开始';
}

module.exports = {
  maxLevel: maxLevel,
  coins: coins,
  ownAll: ownAll,
  unlockAll: unlockAll,
  streak: streak,
  fillHistory: fillHistory,
  reset: reset
};
