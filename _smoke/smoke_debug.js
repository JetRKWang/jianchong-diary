// 冒烟测试：utils/debug.js 调试通道
const path = require('path');
const mp = path.join(__dirname, '..', 'miniprogram');

// —— wx 存根（与 smoke_store.js 同款）——
const mem = new Map();
global.wx = {
  getStorageSync: function (k) { return mem.has(k) ? JSON.parse(mem.get(k)) : ''; },
  setStorageSync: function (k, v) { mem.set(k, JSON.stringify(v)); },
  removeStorageSync: function (k) { mem.delete(k); },
  showToast: function () {},
  vibrateShort: function () {}
};

const store = require(path.join(mp, 'utils/store.js'));
const game = require(path.join(mp, 'utils/game.js'));
const CONFIG = require(path.join(mp, 'utils/config.js'));
const debug = require(path.join(mp, 'utils/debug.js'));

let pass = 0, fail = 0;
function ok(cond, name) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name); }
}

console.log('== debug.maxLevel ==');
const r1 = debug.maxLevel();
console.log('  返回: ' + r1);
ok(store.state.pet.level === 30, '等级 = 30');
ok(store.state.pet.stageKey === 'legend', '形态 = 传说体 legend');
ok(store.state.pet.hunger === 100 && store.state.pet.mood === 100, '饱食/心情拉满');
debug.maxLevel(5);
ok(store.state.pet.stageKey === 'baby', '降为 Lv.5 → 幼体 baby（可逆，成体门槛 Lv.6）');

console.log('== debug.coins ==');
const before = store.state.wallet.coins;
debug.coins(99999);
ok(store.state.wallet.coins === before + 99999, '金币 +99999');

console.log('== debug.ownAll ==');
debug.ownAll();
ok(store.state.pet.ownedClothes.length === game.allGear().length, '拥有全部 ' + game.allGear().length + ' 件服饰');
ok(store.state.inventory.foods.f_cake === 99, '生日蛋糕 99 个');

console.log('== debug.unlockAll ==');
debug.unlockAll();
ok(Object.keys(store.state.achievements).length === CONFIG.ACHIEVEMENTS.length, '解锁全部 ' + CONFIG.ACHIEVEMENTS.length + ' 个成就');

console.log('== debug.streak + fillHistory ==');
debug.streak(30);
ok(store.state.streak.current === 30 && store.state.streak.best >= 30, '连击 30 天');
debug.fillHistory(30);
const hm = game.buildHeatmap(store.state, 6);
const filled = hm.filter(function (c) { return c.level >= 4; }).length;
ok(filled >= 20, '近 6 周热力图满级格 ≥ 20（实际 ' + filled + '）');
const recent = require(path.join(mp, 'utils/view.js')).recent7(store.state);
ok(recent.filter(function (d) { return d.percent === 100; }).length >= 6, '首页近 7 天柱状图基本满格');

console.log('== debug.reset ==');
debug.reset();
ok(store.state.pet.level === 1 && store.state.pet.stageKey === 'egg', '重置后回到 Lv.1 蛋形态');

console.log('结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
