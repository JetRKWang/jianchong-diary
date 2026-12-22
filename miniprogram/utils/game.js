// utils/game.js —— 游戏规则引擎（纯函数，不碰 UI、不碰存储）
const CONFIG = require('./config.js');
const util = require('./util.js');

/* ==================== 形态与等级 ==================== */

/** 根据等级取当前形态 */
function stageOf(level) {
  let cur = CONFIG.STAGES[0];
  for (let i = 0; i < CONFIG.STAGES.length; i++) {
    if (level >= CONFIG.STAGES[i].minLevel) cur = CONFIG.STAGES[i];
  }
  return cur;
}

/** 下一个形态；已是最终形态返回 null */
function nextStage(level) {
  for (let i = 0; i < CONFIG.STAGES.length; i++) {
    if (level < CONFIG.STAGES[i].minLevel) {
      return { stage: CONFIG.STAGES[i], needLevel: CONFIG.STAGES[i].minLevel };
    }
  }
  return null;
}

/** 从 level 升到 level+1 所需经验 */
function expNeed(level) {
  return 40 + (level - 1) * 25;
}

/** 形态进度：0-1，用于蛋的裂纹进度 */
function stageProgress(level) {
  if (level >= CONFIG.STAGES[CONFIG.STAGES.length - 1].minLevel) return 1;
  const ns = nextStage(level);
  if (!ns) return 1;
  const cur = stageOf(level);
  return util.clamp((level - cur.minLevel) / (ns.needLevel - cur.minLevel), 0, 1);
}

/**
 * 发放经验并处理连续升级
 * @returns {{levelUps:number[], stageChanged:boolean, prevStageKey:string, stageKey:string}}
 */
function grantExp(state, amount) {
  const pet = state.pet;
  pet.exp = (pet.exp || 0) + Math.max(0, Math.round(amount));
  const levelUps = [];
  let guard = 0;
  while (pet.exp >= expNeed(pet.level) && guard < 500) {
    pet.exp -= expNeed(pet.level);
    pet.level += 1;
    levelUps.push(pet.level);
    guard += 1;
  }
  const prevStageKey = pet.stageKey;
  pet.stageKey = stageOf(pet.level).key;
  if (levelUps.length) pet.mood = util.clamp(pet.mood + 5 * levelUps.length, 0, 100);
  return {
    levelUps: levelUps,
    stageChanged: prevStageKey !== pet.stageKey,
    prevStageKey: prevStageKey,
    stageKey: pet.stageKey
  };
}

/* ==================== 金币 ==================== */

/** 穿戴服饰带来的金币加成（取最高的一件，不叠加，防止通胀） */
function coinBonus(state) {
  const pet = state.pet;
  let best = 0;
  for (let i = 0; i < CONFIG.SLOTS.length; i++) {
    const id = pet[CONFIG.SLOTS[i].key];
    if (!id) continue;
    const item = findGear(id);
    if (item && item.coinBonus > best) best = item.coinBonus;
  }
  return best;
}

/** 服饰带来的心情加成 */
function moodBonus(state) {
  const pet = state.pet;
  let best = 0;
  for (let i = 0; i < CONFIG.SLOTS.length; i++) {
    const id = pet[CONFIG.SLOTS[i].key];
    if (!id) continue;
    const item = findGear(id);
    if (item && item.moodBonus > best) best = item.moodBonus;
  }
  return best;
}

/** 宠物是否处于「饿趴」状态（饱食度为 0） */
function isStarving(state) {
  return (state.pet.hunger || 0) <= 0;
}

/** 计算一次任务/运动结算的实际金币（含加成与惩罚） */
function calcCoin(state, baseCoin) {
  const bonus = coinBonus(state);
  let coin = baseCoin * (1 + bonus);
  if (isStarving(state)) coin = coin * CONFIG.REWARD.starvingCoinRate;
  return Math.max(1, Math.round(coin));
}

/* ==================== 离线衰减 ==================== */

/**
 * 按离线小时数衰减饱食度与心情（每 1 小时结算一次，余数保留到下次）
 * @returns {{hungerLost:number, moodLost:number}}
 */
function applyDecay(state, now) {
  const pet = state.pet;
  if (!pet.lastDecayAt) {
    pet.lastDecayAt = now;
    return { hungerLost: 0, moodLost: 0 };
  }
  const hours = (now - pet.lastDecayAt) / 3600000;
  const wholeHours = Math.floor(hours);
  if (wholeHours < 1) return { hungerLost: 0, moodLost: 0 };

  const hungerLost = Math.min(pet.hunger || 0, Math.round(wholeHours * 1.25));
  pet.hunger = util.clamp((pet.hunger || 0) - hungerLost, 0, 100);

  // 心情每 12 小时掉 2 点；饿着的时候掉得快一倍
  let moodLost = Math.floor(wholeHours / 12) * 2;
  if (pet.hunger <= 0) moodLost += Math.floor(wholeHours / 12) * 2;
  moodLost = Math.min(pet.mood || 0, moodLost);
  pet.mood = util.clamp((pet.mood || 0) - moodLost, 0, 100);

  pet.lastDecayAt = pet.lastDecayAt + wholeHours * 3600000;
  return { hungerLost: hungerLost, moodLost: moodLost };
}

/* ==================== 计划 ==================== */

function findTemplate(id) {
  for (let i = 0; i < CONFIG.PLAN_TEMPLATES.length; i++) {
    if (CONFIG.PLAN_TEMPLATES[i].id === id) return CONFIG.PLAN_TEMPLATES[i];
  }
  return null;
}

function findTaskDef(id) {
  for (let i = 0; i < CONFIG.TASK_LIBRARY.length; i++) {
    if (CONFIG.TASK_LIBRARY[i].id === id) return CONFIG.TASK_LIBRARY[i];
  }
  return null;
}

function findFood(id) {
  for (let i = 0; i < CONFIG.FOODS.length; i++) if (CONFIG.FOODS[i].id === id) return CONFIG.FOODS[i];
  return null;
}

function findGear(id) {
  const all = CONFIG.CLOTHES.concat(CONFIG.LIMITEDS);
  for (let i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
  return null;
}

function findTopic(id) {
  for (let i = 0; i < CONFIG.TOPICS.length; i++) if (CONFIG.TOPICS[i].id === id) return CONFIG.TOPICS[i];
  return null;
}

function findAvatar(key) {
  for (let i = 0; i < CONFIG.AVATARS.length; i++) if (CONFIG.AVATARS[i].key === key) return CONFIG.AVATARS[i];
  return CONFIG.AVATARS[0];
}

function allGear() {
  return CONFIG.CLOTHES.concat(CONFIG.LIMITEDS);
}

/** 在自定义动作库里查找（用户通过「自建动作」创建的定义） */
function findCustomDef(state, id) {
  const defs = (state && state.plan && state.plan.customDefs) || [];
  for (let i = 0; i < defs.length; i++) if (defs[i].id === id) return defs[i];
  return null;
}

/** 把任务定义转成一条日程任务（带唯一实例 id）；优先查任务库，再查自定义库 */
function instantiateTask(state, defId, custom) {
  const libDef = findTaskDef(defId);
  const def = libDef || findCustomDef(state, defId);
  if (!def) return null;
  const isCustom = !!custom || !libDef;
  return {
    uid: util.uid('t'),
    defId: def.id,
    name: def.name,
    icon: def.icon,
    unit: def.unit,
    target: def.target,
    difficulty: def.difficulty,
    done: false,
    doneAt: 0,
    source: isCustom ? 'custom' : 'plan'
  };
}

/**
 * 根据「今天」生成当日任务列表
 * 优先级：用户当日调整（override）> 计划模板
 * @param {object} state
 * @param {string} dateStr YYYY-MM-DD
 */
function buildDailyTasks(state, dateStr) {
  // 1) 用户当天手动增删过任务：按 override 里保存的 defId 列表重建
  //    注意：key 存在即生效，空数组表示用户当天主动清空，不要再退回模板
  const ov = state.plan && state.plan.overrides && state.plan.overrides[dateStr];
  if (ov) {
    const tasks = [];
    for (let i = 0; i < ov.length; i++) {
      const t = instantiateTask(state, ov[i], false);
      if (t) tasks.push(t);
    }
    return tasks;
  }

  // 2) 按计划模板生成（days 的 key 为 1-7，对应周一至周日）
  const wd = util.weekdayIndex(dateStr); // 0=周日
  const planKey = String(wd === 0 ? 7 : wd);
  const tasks = [];
  const tpl = findTemplate(state.plan.templateId);
  if (!tpl) return tasks;
  const ids = tpl.days[planKey] || [];
  for (let i = 0; i < ids.length; i++) {
    const t = instantiateTask(state, ids[i], false);
    if (t) tasks.push(t);
  }
  return tasks;
}

/** 计划整体进度：已进行天数 / 总天数 */
function planProgress(state) {
  const tpl = findTemplate(state.plan.templateId);
  if (!tpl) return { day: 0, total: 0, percent: 0, name: '未选择计划', icon: '➕' };
  const start = state.plan.startDate || util.todayStr();
  const passed = Math.max(0, util.dayDiff(start, util.todayStr())) + 1;
  const total = tpl.weeks * 7;
  const day = Math.min(passed, total);
  return {
    day: day,
    total: total,
    percent: util.percent(day, total),
    name: tpl.name,
    icon: tpl.icon,
    tag: tpl.tag,
    desc: tpl.desc,
    weeks: tpl.weeks,
    finished: passed > total
  };
}

/* ==================== 成就 ==================== */

function perfectDays(state) {
  let n = 0;
  const hist = state.history || {};
  Object.keys(hist).forEach(function (d) {
    const rec = hist[d];
    if (rec && rec.tasks && rec.tasks.length && rec.tasks.every(function (t) { return t.done; })) n += 1;
  });
  if (state.today && state.today.tasks && state.today.tasks.length &&
      state.today.tasks.every(function (t) { return t.done; })) {
    n += 1;
  }
  return n;
}

function buildAchievementContext(state) {
  return {
    level: state.pet.level,
    bestStreak: state.streak.best,
    currentStreak: state.streak.current,
    totalTasks: state.stats.totalTasks,
    totalMinutes: state.stats.totalMinutes,
    feedCount: state.stats.feedCount,
    touchCount: state.stats.touchCount,
    clothesCount: (state.pet.ownedClothes || []).length,
    totalEarned: state.wallet.totalEarned,
    perfectDays: perfectDays(state),
    noteCount: (state.journal || []).filter(function (x) { return x.source === 'user'; }).length,
    careDays: state.stats.careDays || 0
  };
}

/** 返回本次新解锁的成就列表 */
function checkAchievements(state) {
  const ctx = buildAchievementContext(state);
  const unlocked = [];
  for (let i = 0; i < CONFIG.ACHIEVEMENTS.length; i++) {
    const a = CONFIG.ACHIEVEMENTS[i];
    if (state.achievements[a.id]) continue;
    let ok = false;
    try {
      ok = !!a.cond(ctx);
    } catch (e) {
      ok = false;
    }
    if (ok) {
      state.achievements[a.id] = Date.now();
      unlocked.push(a);
    }
  }
  return unlocked;
}

/* ==================== 日历热力图 ==================== */

/**
 * 生成最近 N 周的打卡热力图数据
 * @returns {Array<{date:string, weekday:number, level:number, isToday:boolean, future:boolean}>}
 */
function buildHeatmap(state, weeks) {
  const w = weeks || 12;
  const today = util.todayStr();
  // 让最后一列是本周，且行 = 周一~周日
  const todayWd = util.weekdayIndex(today); // 0=周日
  const offsetToMonday = todayWd === 0 ? -6 : 1 - todayWd;
  const start = util.offsetDateStr(today, offsetToMonday - (w - 1) * 7);

  const cells = [];
  for (let i = 0; i < w * 7; i++) {
    const d = util.offsetDateStr(start, i);
    const rec = state.history[d];
    let level = 0;
    if (rec && rec.tasks && rec.tasks.length) {
      const done = rec.tasks.filter(function (t) { return t.done; }).length;
      const ratio = done / rec.tasks.length;
      // 一条都没完成不算「已打卡」：ratio = 0 保持 0 档，避免热力图虚增打卡天数（DD-05②）。
      level = ratio === 0 ? 0 : ratio >= 1 ? 4 : ratio >= 0.66 ? 3 : ratio >= 0.34 ? 2 : 1;
    } else if (rec && rec.standalone && rec.standalone.length) {
      level = 2;
    }
    cells.push({
      date: d,
      day: Number(d.slice(8, 10)),
      weekday: util.weekdayIndex(d),
      level: level,
      checked: level > 0,
      isToday: d === today,
      future: util.dayDiff(today, d) > 0
    });
  }
  return cells;
}

module.exports = {
  stageOf: stageOf,
  nextStage: nextStage,
  expNeed: expNeed,
  stageProgress: stageProgress,
  grantExp: grantExp,
  coinBonus: coinBonus,
  moodBonus: moodBonus,
  isStarving: isStarving,
  calcCoin: calcCoin,
  applyDecay: applyDecay,
  findTemplate: findTemplate,
  findTaskDef: findTaskDef,
  findFood: findFood,
  findGear: findGear,
  allGear: allGear,
  findTopic: findTopic,
  findAvatar: findAvatar,
  instantiateTask: instantiateTask,
  buildDailyTasks: buildDailyTasks,
  planProgress: planProgress,
  perfectDays: perfectDays,
  buildAchievementContext: buildAchievementContext,
  checkAchievements: checkAchievements,
  buildHeatmap: buildHeatmap
};
