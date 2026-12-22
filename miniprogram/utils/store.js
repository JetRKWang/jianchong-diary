// utils/store.js —— 数据层
// 当前实现：wx.setStorageSync 本地存档（无需后端即可完整跑通）
// 迁移云开发：只需把 persist() / load() 换成 wx.cloud.callFunction('sync')，其余业务代码不用改
const CONFIG = require('./config.js');
const game = require('./game.js');
const util = require('./util.js');
const view = require('./view.js');

let state = null;
let ready = false;
let events = []; // 待展示的事件（升级、解锁成就等）

let subscribers = [];

/* ==================== 存档结构 ==================== */

function freshCare() {
  return { checkin: false, feed: 0, touch: 0, giftClaimed: false };
}

function defaultState() {
  const now = Date.now();
  const today = util.todayStr();
  return {
    version: CONFIG.SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,

    user: {
      logged: false,
      uid: '',
      nickName: '',
      avatarUrl: '',
      avatar: 'bear',
      bio: '',
      goal: 'build_habit',
      cloud: false,
      loginAt: 0
    },

    pet: {
      name: '小健',
      eggId: 'egg_classic',
      stageKey: 'egg',
      level: 1,
      exp: 0,
      hunger: CONFIG.INITIAL.hunger,
      mood: CONFIG.INITIAL.mood,
      bornAt: now,
      lastDecayAt: now,
      hat: '',
      coat: '',
      shoes: '',
      accessory: '',
      ownedClothes: [],
      wornOnce: {}
    },

    wallet: {
      coins: CONFIG.INITIAL.coins,
      totalEarned: CONFIG.INITIAL.coins,
      totalSpent: 0
    },

    inventory: {
      foods: util.clone(CONFIG.INITIAL.foods)
    },

    plan: {
      templateId: 'starter',
      startDate: today,
      overrides: {}, // { 'YYYY-MM-DD': ['walk8000', 'squat20'] }
      customDefs: [] // 用户自建动作
    },

    today: {
      date: today,
      tasks: [],
      standalone: [], // 打卡页单独记录的运动
      coinEarned: 0,
      expEarned: 0,
      minutes: 0,
      perfectRewarded: false,
      streakRewarded: [],
      care: freshCare()
    },

    history: {}, // { 'YYYY-MM-DD': { tasks, standalone, coin, exp, minutes } }

    streak: {
      current: 0,
      best: 0,
      totalDays: 0,
      lastDate: '',
      dates: []
    },

    achievements: {}, // { achievementId: unlockTimestamp }
    journal: [], // 成长手记：自动记录 + 用户手写，最多保留最近 240 条

    stats: {
      totalTasks: 0,
      totalMinutes: 0,
      feedCount: 0,
      touchCount: 0,
      shopCount: 0,
      careDays: 0
    },

    settings: {
      useCloud: false,
      cloudEnv: '',
      soundOn: true
    }
  };
}

/* ==================== 读写 ==================== */

function load() {
  try {
    const raw = wx.getStorageSync(CONFIG.STORAGE_KEY);
    if (raw && typeof raw === 'object' && raw.pet) {
      return migrate(raw);
    }
  } catch (e) {
    console.warn('[store] 读取存档失败，将新建存档', e);
  }
  return defaultState();
}

/** 老版本存档补齐缺失字段，避免升级后白屏 */
function migrate(old) {
  const base = defaultState();
  const merged = Object.assign({}, base, old);
  merged.user = Object.assign({}, base.user, old.user || {});
  merged.pet = Object.assign({}, base.pet, old.pet || {});
  merged.wallet = Object.assign({}, base.wallet, old.wallet || {});
  merged.plan = Object.assign({}, base.plan, old.plan || {});
  merged.today = Object.assign({}, base.today, old.today || {});
  merged.streak = Object.assign({}, base.streak, old.streak || {});
  merged.stats = Object.assign({}, base.stats, old.stats || {});
  merged.settings = Object.assign({}, base.settings, old.settings || {});
  merged.inventory = Object.assign({}, base.inventory, old.inventory || {});
  merged.today.care = Object.assign(freshCare(), (old.today && old.today.care) || {});
  merged.journal = Array.isArray(old.journal) ? old.journal.slice(-240) : [];
  if (!Array.isArray(merged.today.streakRewarded)) merged.today.streakRewarded = [];
  if (!Array.isArray(merged.today.tasks)) merged.today.tasks = [];
  if (!Array.isArray(merged.today.standalone)) merged.today.standalone = [];
  if (!merged.pet.ownedClothes) merged.pet.ownedClothes = [];
  if (!merged.pet.wornOnce) merged.pet.wornOnce = {};
  if (!merged.plan.overrides) merged.plan.overrides = {};
  if (!merged.plan.customDefs) merged.plan.customDefs = [];
  if (!merged.history) merged.history = {};
  merged.version = CONFIG.SCHEMA_VERSION;
  return merged;
}

function persist() {
  if (!state) return;
  state.updatedAt = Date.now();
  try {
    wx.setStorageSync(CONFIG.STORAGE_KEY, state);
  } catch (e) {
    console.error('[store] 写入存档失败', e);
    util.toast('存档写入失败，请检查存储空间');
  }
}

/* ==================== 成长手记 ==================== */

/**
 * 往成长手记追加一条记录。自动记录与用户手写共用一条时间线。
 * source: 'auto'（打卡、喂养、进化等）| 'user'（用户亲手写下）
 */
function addJournal(s, entry) {
  if (!Array.isArray(s.journal)) s.journal = [];
  const now = Date.now();
  const record = Object.assign({
    id: util.uid('j'),
    at: now,
    date: util.dateStr(new Date(now)),
    source: 'auto',
    type: 'note',
    icon: '✨',
    title: '',
    text: '',
    moodKey: '',
    refUid: ''
  }, entry);
  s.journal.push(record);
  if (s.journal.length > 240) s.journal = s.journal.slice(-240);
  return record;
}

/* ==================== 生命周期 ==================== */

function init() {
  if (ready) return state;
  state = load();
  ready = true;
  const rolled = rollDate();
  // 全新存档 rollDate 不会触发（date 已是今天），这里兜底生成首日任务；
  // 若当天有 override 记录（含用户故意清空为 []），尊重用户操作不重建
  if (!rolled) {
    const hasOv = state.plan.overrides &&
      Object.prototype.hasOwnProperty.call(state.plan.overrides, state.today.date);
    if (!hasOv && (!state.today.tasks || !state.today.tasks.length)) {
      state.today.tasks = game.buildDailyTasks(state, state.today.date);
    }
  }
  view.refreshDerived(state);
  persist();
  return state;
}

function subscribe(fn) {
  subscribers.push(fn);
  return function () {
    subscribers = subscribers.filter(function (f) { return f !== fn; });
  };
}

function notify() {
  subscribers.forEach(function (fn) {
    try { fn(state); } catch (e) { console.warn(e); }
  });
}

/** 所有写操作统一走这里：改数据 -> 检查成就 -> 落盘 -> 广播 */
function commit(mutator) {
  if (!ready) init();
  mutator(state);
  const unlocked = game.checkAchievements(state);
  unlocked.forEach(function (a) { events.push({ type: 'achievement', data: a }); });
  const ctx = view.build(state);
  persist();
  notify();
  return { unlocked: unlocked, view: ctx };
}

/** 每次进入前台：结算离线衰减 + 检测断签 + 跨天 */
function tick() {
  if (!ready) { init(); return; }
  const now = Date.now();
  const decay = game.applyDecay(state, now);

  // 断签检测
  const today = util.todayStr();
  let brokeDays = 0;
  if (state.streak.lastDate && state.streak.current > 0) {
    const gap = util.dayDiff(state.streak.lastDate, today);
    if (gap > 1) {
      brokeDays = gap - 1;
      state.streak.current = 0;
      state.pet.mood = util.clamp(state.pet.mood + CONFIG.REWARD.brokeStreakMood, 0, 100);
      events.push({ type: 'streakBroken', data: { days: brokeDays } });
    }
  }

  rollDate();
  view.refreshDerived(state);
  persist();
  notify();
  return { decay: decay, brokeDays: brokeDays };
}

/** 跨天：归档昨天、生成新一天的任务 */
function rollDate() {
  const today = util.todayStr();
  if (state.today.date === today) return false;

  // 归档旧的一天
  const old = state.today;
  if (old && old.date) {
    const hasContent = (old.tasks && old.tasks.length) || (old.standalone && old.standalone.length);
    if (hasContent) {
      state.history[old.date] = {
        tasks: (old.tasks || []).map(function (t) {
          return { name: t.name, icon: t.icon, difficulty: t.difficulty, done: !!t.done };
        }),
        standalone: old.standalone || [],
        coin: old.coinEarned || 0,
        exp: old.expEarned || 0,
        minutes: old.minutes || 0
      };
    }
  }

  state.today = {
    date: today,
    tasks: game.buildDailyTasks(state, today),
    standalone: [],
    coinEarned: 0,
    expEarned: 0,
    minutes: 0,
    perfectRewarded: false,
    streakRewarded: [],
    care: freshCare()
  };
  return true;
}

/* ==================== 登录 ==================== */

/**
 * 完成登录（微信授权信息可选，未授权也能玩）
 */
function finishLogin(payload) {
  return commit(function (s) {
    s.user.logged = true;
    s.user.loginAt = Date.now();
    if (payload.uid) s.user.uid = payload.uid;
    s.user.cloud = !!payload.cloud;
    if (payload.nickName) s.user.nickName = payload.nickName;
    if (payload.avatarUrl) s.user.avatarUrl = payload.avatarUrl;
    if (payload.avatar) s.user.avatar = payload.avatar;
    if (typeof payload.bio === 'string') s.user.bio = payload.bio.slice(0, 60);
    if (payload.goal) s.user.goal = payload.goal;
    if (payload.petName) s.pet.name = String(payload.petName).slice(0, 8);
    if (payload.eggId) s.pet.eggId = payload.eggId;
    s.today.tasks = game.buildDailyTasks(s, s.today.date);
    s.pet.lastDecayAt = Date.now();
    if (!s.journal || !s.journal.length) {
      addJournal(s, {
        type: 'begin',
        icon: '🥚',
        title: '你好，我是' + s.pet.name,
        text: '从一颗蛋开始，我们的成长手记翻开了第一页。每天动一动，陪你慢慢长大。'
      });
    }
  });
}

function updateProfile(payload) {
  return commit(function (s) {
    if (payload.nickName) s.user.nickName = payload.nickName;
    if (payload.avatarUrl) s.user.avatarUrl = payload.avatarUrl;
    if (payload.avatar) s.user.avatar = payload.avatar;
    if (typeof payload.bio === 'string') s.user.bio = payload.bio.trim().slice(0, 60);
    if (payload.goal) s.user.goal = payload.goal;
    if (payload.uid) s.user.uid = payload.uid;
    if (payload.cloud != null) s.user.cloud = !!payload.cloud;
    if (payload.petName) s.pet.name = String(payload.petName).slice(0, 8);
  });
}

/** 退出账号：只清除登录态，本机宠物进度与手记仍保留，下次登录继续陪伴 */
function logout() {
  if (!ready) init();
  commit(function (s) {
    s.user.logged = false;
    s.user.loginAt = 0;
  });
  return { ok: true };
}

/* ==================== 任务 ==================== */

function findTask(uid) {
  for (let i = 0; i < state.today.tasks.length; i++) {
    if (state.today.tasks[i].uid === uid) return state.today.tasks[i];
  }
  return null;
}

/**
 * 某天第一次完成打卡：记录连续天数、发放连击奖励
 * @returns {{milestone:object|null}}
 */
function registerCheckin() {
  const today = util.todayStr();
  const st = state.streak;
  let milestone = null;

  if (st.lastDate === today) return { milestone: null }; // 今天已登记

  const gap = st.lastDate ? util.dayDiff(st.lastDate, today) : 999;
  if (gap === 1) st.current += 1;
  else st.current = 1;

  st.lastDate = today;
  st.totalDays += 1;
  if (st.current > st.best) st.best = st.current;
  if (st.dates.indexOf(today) === -1) {
    st.dates.push(today);
    if (st.dates.length > 400) st.dates = st.dates.slice(-400);
  }
  state.pet.mood = util.clamp(state.pet.mood + 8, 0, 100);
  state.pet.hunger = util.clamp(state.pet.hunger + 5, 0, 100);

  // 连续天数里程碑：7 天 / 30 天（每个周期给一次）
  const cycles = [
    { days: 7, coin: CONFIG.REWARD.streak7Coin, exp: CONFIG.REWARD.streak7Exp },
    { days: 30, coin: CONFIG.REWARD.streak30Coin, exp: CONFIG.REWARD.streak30Exp }
  ];
  for (let i = 0; i < cycles.length; i++) {
    const c = cycles[i];
    if (st.current > 0 && st.current % c.days === 0) {
      const key = c.days + '_' + Math.floor(st.current / c.days);
      if (state.today.streakRewarded.indexOf(key) === -1) {
        state.today.streakRewarded.push(key);
        grantCoins(c.coin, '连续 ' + c.days + ' 天奖励');
        const r = game.grantExp(state, c.exp);
        state.today.expEarned += c.exp;
        milestone = { days: c.days, coin: c.coin, exp: c.exp, levelUps: r.levelUps, stageChanged: r.stageChanged };
      }
    }
  }
  return { milestone: milestone };
}

function grantCoins(amount, reason) {
  const n = Math.round(amount);
  state.wallet.coins += n;
  if (n > 0) state.wallet.totalEarned += n;
  return n;
}

/**
 * 完成一个任务
 * @returns {object} 结算结果，供 UI 播放动画
 */
function completeTask(uid) {
  if (!ready) init();
  const t = findTask(uid);
  if (!t) return { ok: false, msg: '任务不存在' };
  if (t.done) return { ok: false, msg: '这条已经打过卡啦' };

  const diff = CONFIG.DIFFICULTY[t.difficulty] || CONFIG.DIFFICULTY.normal;
  const starving = game.isStarving(state);
  const coin = game.calcCoin(state, diff.coin);
  const exp = diff.exp;

  let result = null;
  commit(function (s) {
    const task = findTask(uid);
    task.done = true;
    task.doneAt = Date.now();
    // 记录本次实际入账值：撤销时按原值退回，不能用「现在的服饰加成 / 饱食度」重算历史收益。
    task.coinEarned = coin;
    task.expEarned = exp;

    grantCoins(coin, '完成任务：' + task.name);
    const r = game.grantExp(s, exp);
    s.stats.totalTasks += 1;
    s.stats.totalMinutes += estimateMinutes(task);
    s.pet.hunger = util.clamp(s.pet.hunger - 3, 0, 100); // 运动消耗一点饱食度

    s.today.coinEarned += coin;
    s.today.expEarned += exp;
    s.today.minutes += estimateMinutes(task);

    const ci = registerCheckin();
    s.today.care = s.today.care || freshCare();
    s.today.care.checkin = true;
    addJournal(s, {
      type: 'checkin',
      icon: task.icon || '✅',
      title: '完成「' + task.name + '」',
      text: '为今天攒下 ' + coin + ' 金币和 ' + exp + ' 点经验，' + s.pet.name + '也为你骄傲。',
      refUid: task.uid
    });
    if (ci.milestone) {
      addJournal(s, {
        type: 'milestone',
        icon: '🔥',
        title: '连续打卡 ' + ci.milestone.days + ' 天',
        text: '坚持被认真记下了：额外收获 ' + ci.milestone.coin + ' 金币、' + ci.milestone.exp + ' 经验。'
      });
    }

    // 全勤奖励
    let perfect = null;
    const all = s.today.tasks;
    const allDone = all.length > 0 && all.every(function (x) { return x.done; });
    if (allDone && !s.today.perfectRewarded) {
      s.today.perfectRewarded = true;
      grantCoins(CONFIG.REWARD.perfectDayCoin, '今日全勤');
      const pr = game.grantExp(s, CONFIG.REWARD.perfectDayExp);
      s.today.coinEarned += CONFIG.REWARD.perfectDayCoin;
      s.today.expEarned += CONFIG.REWARD.perfectDayExp;
      perfect = {
        coin: CONFIG.REWARD.perfectDayCoin,
        exp: CONFIG.REWARD.perfectDayExp,
        levelUps: pr.levelUps,
        stageChanged: pr.stageChanged
      };
      if (r.levelUps.length === 0) {
        r.levelUps = pr.levelUps;
      }
      if (pr.stageChanged) r.stageChanged = true;
      addJournal(s, {
        type: 'milestone',
        icon: '🎯',
        title: '今日全勤',
        text: '今天的任务全部完成，额外收获 ' + CONFIG.REWARD.perfectDayCoin + ' 金币。'
      });
    }
    if (r.stageChanged) {
      const st = game.stageOf(s.pet.level);
      addJournal(s, {
        type: 'evolve',
        icon: '🌟',
        title: s.pet.name + '进化成了「' + st.name + '」',
        text: st.title + '。新的 2D 形态已经换好，去宠物屋看看它吧。'
      });
    }

    result = {
      ok: true,
      taskName: task.name,
      coin: coin,
      exp: exp,
      starving: starving,
      allDone: allDone,
      perfect: perfect,
      milestone: ci.milestone,
      levelUps: r.levelUps,
      stageChanged: r.stageChanged,
      stageKey: s.pet.stageKey
    };
  });

  return result;
}

/** 撤销打卡（点错了可以取消，收益也一起收回） */
function undoTask(uid) {
  if (!ready) init();
  const t = findTask(uid);
  if (!t) return { ok: false, msg: '任务不存在' };
  if (!t.done) return { ok: false, msg: '这条还没有打卡，无需撤销' };
  const diff = CONFIG.DIFFICULTY[t.difficulty] || CONFIG.DIFFICULTY.normal;
  // v3.0 修复 DD-01：优先退回打卡时记录的实际入账额；旧存档没有记录时才回退到当前规则估算。
  const coin = typeof t.coinEarned === 'number' ? t.coinEarned : game.calcCoin(state, diff.coin);
  const exp = typeof t.expEarned === 'number' ? t.expEarned : diff.exp;
  commit(function (s) {
    const task = findTask(uid);
    task.done = false;
    task.doneAt = 0;
    s.wallet.coins = Math.max(0, s.wallet.coins - coin);
    s.pet.exp = Math.max(0, s.pet.exp - exp);
    s.stats.totalTasks = Math.max(0, s.stats.totalTasks - 1);
    s.stats.totalMinutes = Math.max(0, s.stats.totalMinutes - estimateMinutes(task));
    s.today.coinEarned = Math.max(0, s.today.coinEarned - coin);
    s.today.expEarned = Math.max(0, s.today.expEarned - exp);
    s.today.minutes = Math.max(0, s.today.minutes - estimateMinutes(task));
    // 全勤奖励当天只发一次：撤销后保留幂等标记，重新完成不会重复领奖。
    // 撤销任务时，同步撤下这条自动生成的打卡手记；其他奖励仍按既有规则处理。
    s.journal = (s.journal || []).filter(function (x) {
      return !(x.source === 'auto' && x.refUid === uid && x.type === 'checkin');
    });
  });
  return { ok: true, coin: coin, exp: exp };
}

function estimateMinutes(task) {
  const map = { easy: 6, normal: 15, hard: 25 };
  return map[task.difficulty] || 10;
}

/** 从任务库添加一条任务到今天 */
function addTask(defId) {
  if (!ready) init();
  const t = game.instantiateTask(state, defId, false);
  if (!t) return { ok: false, msg: '任务不存在' };
  // 同名任务不重复添加
  const dup = state.today.tasks.some(function (x) { return x.defId === t.defId; });
  if (dup) return { ok: false, msg: '今天已经有这条任务了' };
  commit(function (s) {
    s.today.tasks.push(t);
    syncOverride(s);
  });
  return { ok: true, task: t };
}

/** 添加一条用户自建动作 */
function addCustomTask(payload) {
  if (!ready) init();
  const def = {
    id: util.uid('c'),
    name: payload.name || '自建动作',
    icon: payload.icon || '⭐',
    unit: payload.unit || '个',
    target: Number(payload.target) || 0,
    difficulty: payload.difficulty || 'normal'
  };
  commit(function (s) {
    s.plan.customDefs.push(def);
    s.today.tasks.push({
      uid: util.uid('t'),
      defId: def.id,
      name: def.name,
      icon: def.icon,
      unit: def.unit,
      target: def.target,
      difficulty: def.difficulty,
      done: false,
      doneAt: 0,
      source: 'custom'
    });
    syncOverride(s);
  });
  return { ok: true, def: def };
}

function removeTask(uid) {
  if (!ready) init();
  const t = findTask(uid);
  if (!t) return { ok: false };
  commit(function (s) {
    s.today.tasks = s.today.tasks.filter(function (x) { return x.uid !== uid; });
    if (t.done) {
      s.stats.totalTasks = Math.max(0, s.stats.totalTasks - 1);
    }
    syncOverride(s);
  });
  return { ok: true };
}

/** 把今天的任务列表写成 override，这样用户改动不会被跨天覆盖 */
function syncOverride(s) {
  s.plan.overrides[s.today.date] = s.today.tasks.map(function (t) { return t.defId; });
  // 只保留最近 60 天的 override，避免存档膨胀
  const keys = Object.keys(s.plan.overrides).sort();
  if (keys.length > 60) {
    keys.slice(0, keys.length - 60).forEach(function (k) { delete s.plan.overrides[k]; });
  }
}

/** 调整某条任务的难度 */
function changeTaskDifficulty(uid, difficulty) {
  if (!ready) init();
  if (!CONFIG.DIFFICULTY[difficulty]) return { ok: false };
  commit(function (s) {
    s.today.tasks.forEach(function (t) {
      if (t.uid === uid) t.difficulty = difficulty;
    });
  });
  return { ok: true };
}

/* ==================== 打卡页：直接记录一次运动 ==================== */

function logWorkout(payload) {
  if (!ready) init();
  const diff = CONFIG.DIFFICULTY[payload.difficulty] || CONFIG.DIFFICULTY.normal;
  const starving = game.isStarving(state);
  const coin = game.calcCoin(state, diff.coin);
  const exp = diff.exp;
  const minutes = Math.max(1, Math.round(payload.minutes || 0));
  let result = null;

  commit(function (s) {
    const record = {
      uid: util.uid('w'),
      name: payload.name || '自由训练',
      icon: payload.icon || '💪',
      minutes: minutes,
      difficulty: payload.difficulty || 'normal',
      coin: coin,
      exp: exp,
      at: Date.now()
    };
    s.today.standalone.push(record);
    grantCoins(coin, '运动记录');
    const r = game.grantExp(s, exp);
    s.stats.totalMinutes += minutes;
    s.stats.totalTasks += 1;
    s.pet.hunger = util.clamp(s.pet.hunger - 5, 0, 100);
    s.today.coinEarned += coin;
    s.today.expEarned += exp;
    s.today.minutes += minutes;

    const ci = registerCheckin();
    s.today.care = s.today.care || freshCare();
    s.today.care.checkin = true;
    addJournal(s, {
      type: 'workout',
      icon: record.icon,
      title: '自由训练 · ' + record.name,
      text: '认认真真动了 ' + minutes + ' 分钟，收获 ' + coin + ' 金币和 ' + exp + ' 点经验。'
    });
    if (ci.milestone) {
      addJournal(s, {
        type: 'milestone',
        icon: '🔥',
        title: '连续打卡 ' + ci.milestone.days + ' 天',
        text: '坚持被认真记下了：额外收获 ' + ci.milestone.coin + ' 金币、' + ci.milestone.exp + ' 经验。'
      });
    }
    if (r.stageChanged) {
      const st = game.stageOf(s.pet.level);
      addJournal(s, {
        type: 'evolve',
        icon: '🌟',
        title: s.pet.name + '进化成了「' + st.name + '」',
        text: st.title + '。新的 2D 形态已经换好，去宠物屋看看它吧。'
      });
    }
    result = {
      ok: true,
      coin: coin,
      exp: exp,
      minutes: minutes,
      starving: starving,
      milestone: ci.milestone,
      levelUps: r.levelUps,
      stageChanged: r.stageChanged,
      stageKey: s.pet.stageKey
    };
  });
  return result;
}

/* ==================== 宠物互动 ==================== */

function feedPet(foodId) {
  if (!ready) init();
  const food = game.findFood(foodId);
  if (!food) return { ok: false, msg: '食物不存在' };
  const have = state.inventory.foods[foodId] || 0;
  if (have <= 0) return { ok: false, msg: '背包里没有这个了', needShop: true };

  let result = null;
  commit(function (s) {
    s.inventory.foods[foodId] = have - 1;
    if (s.inventory.foods[foodId] <= 0) delete s.inventory.foods[foodId];
    const before = s.pet.hunger;
    s.pet.hunger = util.clamp(s.pet.hunger + food.hunger, 0, 100);
    s.pet.mood = util.clamp(s.pet.mood + food.mood + CONFIG.REWARD.feedMoodGain, 0, 100);
    s.stats.feedCount += 1;
    s.today.care = s.today.care || freshCare();
    const firstFeedToday = !s.today.care.feed;
    s.today.care.feed = (s.today.care.feed || 0) + 1;
    if (firstFeedToday) {
      addJournal(s, {
        type: 'feed',
        icon: food.icon || '🍙',
        title: '投喂了「' + food.name + '」',
        text: '吃饱饱，才有力气继续探索世界。今天的' + s.pet.name + '看起来更圆了一点点。'
      });
    }
    result = {
      ok: true,
      food: food,
      hungerGain: s.pet.hunger - before,
      hunger: s.pet.hunger,
      mood: s.pet.mood
    };
  });
  return result;
}

function touchPet() {
  if (!ready) init();
  const now = Date.now();
  if (state.pet.__lastTouch && now - state.pet.__lastTouch < CONFIG.REWARD.touchCooldown) {
    return { ok: false, msg: '让它歇一会儿' };
  }
  let result = null;
  commit(function (s) {
    s.pet.__lastTouch = now;
    const lines = ['它眯起眼睛蹭了蹭你的手', '它原地转了一圈', '它好像有点开心', '它举起小爪子碰了碰你'];
    const line = lines[Math.floor(Math.random() * lines.length)];
    s.today.care = s.today.care || freshCare();
    const firstTouchToday = !s.today.care.touch;
    s.today.care.touch = (s.today.care.touch || 0) + 1;
    if (firstTouchToday) {
      addJournal(s, {
        type: 'touch',
        icon: '🫶',
        title: '收到一个暖暖的蹭蹭',
        text: line + '。' + s.pet.name + '把今天份的想念交给你啦。'
      });
    }
    result = {
      ok: true,
      mood: (s.pet.mood = util.clamp(s.pet.mood + CONFIG.REWARD.touchMoodGain, 0, 100)),
      line: line
    };
    s.stats.touchCount += 1;
  });
  return result;
}

/* ==================== 今日陪伴礼 ==================== */

function claimCareGift() {
  if (!ready) init();
  const today = state.today || {};
  const care = today.care || freshCare();
  const checked = !!(care.checkin ||
    (today.tasks || []).some(function (x) { return x.done; }) ||
    (today.standalone || []).length);
  if (care.giftClaimed) return { ok: false, msg: '今天的陪伴礼已经领过啦' };
  if (!(checked && care.feed > 0 && care.touch > 0)) {
    return { ok: false, msg: '还有陪伴小事没完成哦' };
  }

  let result = null;
  commit(function (s) {
    s.today.care = s.today.care || freshCare();
    s.today.care.checkin = true;
    s.today.care.giftClaimed = true;
    const coin = CONFIG.REWARD.dailyCareCoin;
    const exp = CONFIG.REWARD.dailyCareExp;
    grantCoins(coin, '今日陪伴礼');
    const r = game.grantExp(s, exp);
    s.today.coinEarned = (s.today.coinEarned || 0) + coin;
    s.today.expEarned = (s.today.expEarned || 0) + exp;
    s.stats.careDays = (s.stats.careDays || 0) + 1;
    addJournal(s, {
      type: 'care',
      icon: '🎁',
      title: '今天的陪伴，满分',
      text: '动一动、喂一喂、摸摸它全部完成，' + s.pet.name + '送你 ' + coin + ' 金币和 ' + exp + ' 点经验。'
    });
    if (r.stageChanged) {
      const st = game.stageOf(s.pet.level);
      addJournal(s, {
        type: 'evolve',
        icon: '🌟',
        title: s.pet.name + '进化成了「' + st.name + '」',
        text: st.title + '。新的 2D 形态已经换好，去宠物屋看看它吧。'
      });
    }
    result = {
      ok: true,
      coin: coin,
      exp: exp,
      levelUps: r.levelUps,
      stageChanged: r.stageChanged,
      stageKey: s.pet.stageKey
    };
  });
  return result;
}

/* ==================== 手写成长手记 ==================== */

function addJournalNote(payload) {
  if (!ready) init();
  const text = String((payload && payload.text) || '').trim().slice(0, 120);
  if (!text) return { ok: false, msg: '先写下一两句今天的心情吧' };
  let mood = CONFIG.JOURNAL_MOODS[1];
  for (let i = 0; i < CONFIG.JOURNAL_MOODS.length; i++) {
    if (CONFIG.JOURNAL_MOODS[i].key === (payload && payload.moodKey)) mood = CONFIG.JOURNAL_MOODS[i];
  }
  let saved = null;
  commit(function (s) {
    saved = addJournal(s, {
      source: 'user',
      type: 'note',
      icon: mood.icon,
      title: '手记 · ' + mood.label,
      text: text,
      moodKey: mood.key
    });
  });
  return { ok: true, record: saved };
}

function deleteJournalNote(id) {
  if (!ready) init();
  const found = (state.journal || []).filter(function (x) { return x.id === id; })[0];
  if (!found) return { ok: false, msg: '这篇手记已经不见啦' };
  if (found.source !== 'user') return { ok: false, msg: '自动成长记录会好好保留' };
  commit(function (s) {
    s.journal = (s.journal || []).filter(function (x) { return x.id !== id; });
  });
  return { ok: true };
}

/* ==================== 商店 ==================== */

function buyItem(itemId) {
  if (!ready) init();
  const food = game.findFood(itemId);
  const gear = game.findGear(itemId);
  const item = food || gear;
  if (!item) return { ok: false, msg: '商品不存在' };

  const isFood = !!food;
  if (!isFood && state.pet.ownedClothes.indexOf(itemId) !== -1) {
    return { ok: false, msg: '已经拥有这件了' };
  }
  if (state.wallet.coins < item.price) {
    return { ok: false, msg: '金币不够，去打个卡吧', short: item.price - state.wallet.coins };
  }

  let result = null;
  commit(function (s) {
    s.wallet.coins -= item.price;
    s.wallet.totalSpent += item.price;
    s.stats.shopCount += 1;
    if (isFood) {
      s.inventory.foods[itemId] = (s.inventory.foods[itemId] || 0) + 1;
    } else {
      s.pet.ownedClothes.push(itemId);
    }
    result = { ok: true, item: item, isFood: isFood, coins: s.wallet.coins };
  });
  return result;
}

function equip(clothesId) {
  if (!ready) init();
  if (state.pet.ownedClothes.indexOf(clothesId) === -1) {
    return { ok: false, msg: '还没拥有这件衣服' };
  }
  const item = game.findGear(clothesId);
  if (!item) return { ok: false, msg: '服饰不存在' };
  let result = null;
  commit(function (s) {
    const firstTime = !s.pet.wornOnce[clothesId];
    s.pet[item.slot] = clothesId;
    s.pet.wornOnce[clothesId] = true;
    if (firstTime) {
      s.pet.mood = util.clamp(s.pet.mood + Math.round(item.moodBonus / 2), 0, 100);
    }
    result = { ok: true, item: item, firstTime: firstTime, mood: s.pet.mood };
  });
  return result;
}

function unequip(slot) {
  if (!ready) init();
  commit(function (s) {
    if (slot) s.pet[slot] = '';
  });
  return { ok: true };
}

/* ==================== 计划 ==================== */

function setPlan(templateId) {
  if (!ready) init();
  const tpl = game.findTemplate(templateId);
  if (!tpl) return { ok: false, msg: '计划不存在' };
  commit(function (s) {
    s.plan.templateId = templateId;
    s.plan.startDate = util.todayStr();
    delete s.plan.overrides[s.today.date];
    s.today.tasks = carryDoneTasks(s.today.tasks, game.buildDailyTasks(s, s.today.date));
  });
  return { ok: true, template: tpl };
}

/** 用某个计划模板重置今天 */
function applyTodayFromPlan(templateId) {
  if (!ready) init();
  commit(function (s) {
    s.plan.templateId = templateId || s.plan.templateId;
    delete s.plan.overrides[s.today.date];
    s.today.tasks = carryDoneTasks(s.today.tasks, game.buildDailyTasks(s, s.today.date));
  });
  return { ok: true };
}

/** 换计划只重建任务清单：同 defId 的任务保留完成状态、完成时间与实际入账记录（DD-05①）。 */
function carryDoneTasks(prevTasks, nextTasks) {
  const doneByDef = {};
  (prevTasks || []).forEach(function (t) {
    if (t && t.done && t.defId) doneByDef[t.defId] = t;
  });
  (nextTasks || []).forEach(function (t) {
    const old = t.defId && doneByDef[t.defId];
    if (!old) return;
    t.done = true;
    t.doneAt = old.doneAt || Date.now();
    if (typeof old.coinEarned === 'number') t.coinEarned = old.coinEarned;
    if (typeof old.expEarned === 'number') t.expEarned = old.expEarned;
  });
  return nextTasks;
}

/* ==================== 设置与调试 ==================== */

function updateSettings(patch) {
  return commit(function (s) {
    s.settings = Object.assign({}, s.settings, patch);
  });
}

function resetAll() {
  state = defaultState();
  ready = true;
  state.today.tasks = game.buildDailyTasks(state, state.today.date);
  view.refreshDerived(state);
  persist();
  notify();
  return state;
}

/** 调试用：直接加金币 */
function debugAddCoins(n) {
  return commit(function (s) { grantCoins(n, 'debug'); });
}

/* ==================== 事件队列 ==================== */

function drainEvents() {
  const list = events.slice();
  events = [];
  return list;
}

module.exports = {
  init: init,
  get ready() { return ready; },
  get state() { return ready ? state : init(); },
  subscribe: subscribe,
  persist: persist,
  tick: tick,
  rollDate: rollDate,
  commit: commit,

  finishLogin: finishLogin,
  updateProfile: updateProfile,
  logout: logout,

  completeTask: completeTask,
  undoTask: undoTask,
  addTask: addTask,
  addCustomTask: addCustomTask,
  removeTask: removeTask,
  changeTaskDifficulty: changeTaskDifficulty,

  logWorkout: logWorkout,

  feedPet: feedPet,
  touchPet: touchPet,
  claimCareGift: claimCareGift,
  addJournalNote: addJournalNote,
  deleteJournalNote: deleteJournalNote,

  buyItem: buyItem,
  equip: equip,
  unequip: unequip,

  setPlan: setPlan,
  applyTodayFromPlan: applyTodayFromPlan,

  updateSettings: updateSettings,
  resetAll: resetAll,
  debugAddCoins: debugAddCoins,

  drainEvents: drainEvents
};
