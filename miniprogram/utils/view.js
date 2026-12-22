// utils/view.js —— 把「存档数据」翻译成「页面展示模型」
// 页面只管渲染，所有格式化/判断都在这里完成
const CONFIG = require('./config.js');
const game = require('./game.js');
const util = require('./util.js');

/** 同步由等级推导出来的字段（形态、称号等） */
function refreshDerived(state) {
  if (!state || !state.pet) return state;
  state.pet.stageKey = game.stageOf(state.pet.level).key;
  return state;
}

/** 当前形态对象 */
function stageInfo(state) {
  return game.stageOf(state.pet.level);
}

/** 升级进度条数据 */
function levelInfo(state) {
  const pet = state.pet;
  const need = game.expNeed(pet.level);
  return {
    level: pet.level,
    exp: pet.exp,
    need: need,
    percent: util.percent(pet.exp, need),
    remain: Math.max(0, need - pet.exp)
  };
}

/** 下一个形态的解锁进度 */
function stageUnlock(state) {
  const ns = game.nextStage(state.pet.level);
  const cur = stageInfo(state);
  if (!ns) {
    return { max: true, name: cur.name, percent: 100, text: '已达成最终形态' };
  }
  return {
    max: false,
    name: ns.stage.name,
    needLevel: ns.needLevel,
    percent: Math.round(game.stageProgress(state.pet.level) * 100),
    text: '还差 ' + (ns.needLevel - state.pet.level) + ' 级进化为「' + ns.stage.name + '」'
  };
}

/** 宠物心情文案 */
function moodText(state) {
  const m = state.pet.mood;
  if (state.pet.hunger <= 0) return '它饿趴了，快喂点东西';
  if (m >= 85) return '状态超好，眼里有光';
  if (m >= 60) return '心情不错，愿意陪你练';
  if (m >= 35) return '有点蔫，需要你陪陪它';
  if (m >= 15) return '很不开心，摸摸它吧';
  return '它委屈得快哭了';
}

function hungerText(state) {
  const h = state.pet.hunger;
  if (h <= 0) return { text: '已饿趴', cls: 'danger' };
  if (h < 30) return { text: '很饿', cls: 'danger' };
  if (h < 60) return { text: '有点饿', cls: 'warn' };
  if (h < 90) return { text: '饱饱的', cls: 'ok' };
  return { text: '吃撑了', cls: 'ok' };
}

/** 今日任务概览 */
function todayInfo(state) {
  const t = state.today;
  const tasks = t.tasks || [];
  const done = tasks.filter(function (x) { return x.done; }).length;
  return {
    date: t.date,
    weekday: util.weekdayCN(t.date),
    dateLabel: Number(t.date.slice(5, 7)) + '月' + Number(t.date.slice(8, 10)) + '日',
    tasks: tasks.map(function (x) {
      const d = CONFIG.DIFFICULTY[x.difficulty] || CONFIG.DIFFICULTY.normal;
      return Object.assign({}, x, {
        diffLabel: d.label,
        diffCls: d.cls,
        rewardCoin: d.coin,
        rewardExp: d.exp
      });
    }),
    doneCount: done,
    totalCount: tasks.length,
    percent: util.percent(done, tasks.length),
    allDone: tasks.length > 0 && done === tasks.length,
    standalone: (t.standalone || []).map(function (w) {
      const d = CONFIG.DIFFICULTY[w.difficulty] || CONFIG.DIFFICULTY.normal;
      return Object.assign({}, w, { diffLabel: d.label, diffCls: d.cls });
    }),
    coinEarned: t.coinEarned,
    expEarned: t.expEarned,
    minutes: t.minutes
  };
}

/** 金币加成展示 */
function bonusInfo(state) {
  const rate = game.coinBonus(state);
  return {
    rate: rate,
    percent: Math.round(rate * 100),
    has: rate > 0,
    starving: game.isStarving(state)
  };
}

/** 首页顶部问候语 */
function greeting() {
  const h = new Date().getHours();
  if (h < 6) return '夜深了';
  if (h < 11) return '早上好';
  if (h < 14) return '中午好';
  if (h < 18) return '下午好';
  if (h < 22) return '晚上好';
  return '夜深了';
}

/** 今日轮换的小贴士（按日期稳定选取，不需要额外存状态） */
function dailyTip() {
  const digits = util.todayStr().replace(/-/g, '');
  const idx = Number(digits) % CONFIG.TIPS.length;
  return Object.assign({ id: idx + 1 }, CONFIG.TIPS[idx]);
}

/** 今日陪伴清单：动一动 + 喂一喂 + 摸摸它 */
function careInfo(state) {
  const t = state.today || {};
  const c = t.care || {};
  const checked = !!c.checkin ||
    (t.tasks || []).some(function (x) { return x.done; }) ||
    (t.standalone || []).length > 0;
  const doneMap = {
    checkin: checked,
    feed: (c.feed || 0) > 0,
    touch: (c.touch || 0) > 0
  };
  const items = CONFIG.CARE_ITEMS.map(function (item) {
    return Object.assign({}, item, { done: !!doneMap[item.key] });
  });
  const doneCount = items.filter(function (x) { return x.done; }).length;
  const allDone = doneCount === items.length;
  const claimed = !!c.giftClaimed;
  return {
    items: items,
    doneCount: doneCount,
    total: items.length,
    percent: util.percent(doneCount, items.length),
    allDone: allDone,
    claimed: claimed,
    coin: CONFIG.REWARD.dailyCareCoin,
    exp: CONFIG.REWARD.dailyCareExp,
    remaining: items.length - doneCount,
    buttonText: claimed ? '今日陪伴已达成' : (allDone ? '领取陪伴礼' : '再完成 ' + (items.length - doneCount) + ' 件小事')
  };
}

/** 成长手记：把自动记录与手写笔记统一成时间线展示模型 */
function journalList(state) {
  const moodMap = {};
  CONFIG.JOURNAL_MOODS.forEach(function (m) { moodMap[m.key] = m; });
  const list = Array.isArray(state.journal) ? state.journal.slice() : [];
  list.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
  return list.map(function (item) {
    const d = new Date(item.at || util.parseDate(item.date).getTime());
    const m = moodMap[item.moodKey] || null;
    return Object.assign({}, item, {
      dateLabel: (d.getMonth() + 1) + '月' + d.getDate() + '日',
      weekdayLabel: '周' + util.weekdayCN(util.dateStr(d)),
      timeLabel: util.pad(d.getHours()) + ':' + util.pad(d.getMinutes()),
      moodLabel: m ? m.label : '',
      moodColor: m ? m.color : '',
      moodBg: m ? m.bg : ''
    });
  });
}

/** 手记页顶部的小统计 */
function journalStats(state) {
  const all = Array.isArray(state.journal) ? state.journal : [];
  const created = util.dateStr(new Date(state.createdAt || Date.now()));
  return {
    entryCount: all.length,
    noteCount: all.filter(function (x) { return x.source === 'user'; }).length,
    autoCount: all.filter(function (x) { return x.source !== 'user'; }).length,
    daysTogether: Math.max(1, util.dayDiff(created, util.todayStr()) + 1)
  };
}

/** 社区时间：刚刚 / n 分钟前 / n 小时前 / 昨天 / 日期 */
function socialTime(ts) {
  const now = Date.now();
  const t = Number(ts) || now;
  const diff = Math.max(0, now - t);
  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return Math.floor(diff / 60000) + ' 分钟前';
  if (diff < 86400000) return Math.floor(diff / 3600000) + ' 小时前';
  if (diff < 172800000) return '昨天';
  if (diff < 604800000) return Math.floor(diff / 86400000) + ' 天前';
  const d = new Date(t);
  const nowD = new Date(now);
  return (d.getFullYear() === nowD.getFullYear() ? '' : d.getFullYear() + '年') +
    (d.getMonth() + 1) + '月' + d.getDate() + '日';
}

/** 给后端返回的帖子补上话题样式、作者头像与相对时间 */
function decoratePost(post) {
  const p = Object.assign({}, post || {});
  const topic = game.findTopic(p.topicId) || {
    id: p.topicId || 'today_done', name: '健宠日常', icon: '✨', category: 'fitness',
    color: '#4E5B54', bg: '#EEF2EC', desc: ''
  };
  const author = Object.assign({ nickName: '微信用户', avatar: 'bear', bio: '', goal: 'build_habit' }, p.author || {});
  const av = game.findAvatar(author.avatar);
  author.avatarMeta = av;
  return Object.assign(p, {
    topic: topic,
    author: author,
    timeLabel: socialTime(p.createdAt),
    images: Array.isArray(p.images) ? p.images : [],
    liked: !!p.liked,
    favorited: !!p.favorited,
    isFollowing: !!p.isFollowing,
    isMine: !!p.isMine
  });
}

/** 评论展示模型：作者头像与相对时间 */
function decorateComment(comment) {
  const c = Object.assign({}, comment || {});
  const author = Object.assign({ nickName: '微信用户', avatar: 'bear', bio: '', goal: 'build_habit' }, c.author || {});
  author.avatarMeta = game.findAvatar(author.avatar);
  return Object.assign(c, { author: author, timeLabel: socialTime(c.createdAt) });
}

/** 发帖时附带的奶酥龙快照（不需要上传用户隐私数据） */
function petSnapshot(state) {
  const pet = state.pet;
  const stage = game.stageOf(pet.level);
  return {
    name: pet.name,
    stageKey: pet.stageKey,
    stageName: stage.name,
    stageTitle: stage.title || '',
    level: pet.level,
    mood: pet.mood,
    eggId: pet.eggId || 'egg_classic',
    hat: pet.hat || '',
    coat: pet.coat || '',
    shoes: pet.shoes || '',
    accessory: pet.accessory || ''
  };
}

/** 发帖时附带的今日训练快照；今天没有完成训练时返回 null */
function workoutSnapshot(state) {
  const t = state.today || {};
  const done = (t.tasks || []).filter(function (x) { return x.done; });
  const standalone = t.standalone || [];
  if (!done.length && !standalone.length) return null;
  const items = [];
  done.slice(0, 3).forEach(function (x) { items.push(x.name); });
  standalone.slice(0, 2).forEach(function (x) { items.push(x.name + ' · ' + x.minutes + ' 分钟'); });
  return {
    title: '今日训练',
    doneCount: done.length + standalone.length,
    totalCount: (t.tasks || []).length + standalone.length,
    minutes: Math.round(t.minutes || 0),
    items: items.slice(0, 4),
    date: t.date || util.todayStr()
  };
}

/** 完整首页/通用视图模型 */
function build(state) {
  refreshDerived(state);
  const stage = stageInfo(state);
  return {
    greeting: greeting(),
    trainerName: state.user.nickName || '训练家',
    stage: stage,
    stageUnlock: stageUnlock(state),
    level: levelInfo(state),
    moodText: moodText(state),
    hunger: hungerText(state),
    today: todayInfo(state),
    bonus: bonusInfo(state),
    care: careInfo(state),
    dailyTip: dailyTip(),
    journal: journalStats(state),
    streak: {
      current: state.streak.current,
      best: state.streak.best,
      totalDays: state.streak.totalDays,
      checkedToday: state.streak.lastDate === util.todayStr()
    },
    coins: state.wallet.coins,
    pet: {
      name: state.pet.name,
      hunger: state.pet.hunger,
      mood: state.pet.mood,
      stageKey: state.pet.stageKey,
      eggId: state.pet.eggId || 'egg_classic',
      hat: state.pet.hat,
      coat: state.pet.coat,
      shoes: state.pet.shoes,
      accessory: state.pet.accessory,
      starving: game.isStarving(state)
    },
    plan: game.planProgress(state),
    unlockedAchievements: Object.keys(state.achievements).length,
    totalAchievements: CONFIG.ACHIEVEMENTS.length
  };
}

/** 背包（食物）列表 */
function inventoryFoods(state) {
  const foods = state.inventory.foods || {};
  return Object.keys(foods)
    .map(function (id) {
      const f = game.findFood(id);
      if (!f) return null;
      return Object.assign({}, f, { count: foods[id], rarityColor: (CONFIG.RARITY[f.rarity] || {}).color });
    })
    .filter(Boolean);
}

/** 某件服饰的展示模型 */
function gearView(item, owned, equipped) {
  const r = CONFIG.RARITY[item.rarity] || CONFIG.RARITY.N;
  return Object.assign({}, item, {
    rarityLabel: r.label,
    rarityColor: r.color,
    rarityBg: r.bg,
    coinBonusText: item.coinBonus > 0 ? '金币 +' + Math.round(item.coinBonus * 100) + '%' : '',
    moodBonusText: item.moodBonus > 0 ? '心情 +' + item.moodBonus : '',
    owned: !!owned,
    equipped: !!equipped
  });
}

/** 商品列表（含拥有/穿戴状态） */
function shopList(state, category) {
  let list = [];
  if (category === 'food') list = CONFIG.FOODS.slice();
  else if (category === 'gear') list = CONFIG.CLOTHES.slice();
  else if (category === 'limited') list = CONFIG.LIMITEDS.slice();
  else list = CONFIG.FOODS.concat(CONFIG.CLOTHES, CONFIG.LIMITEDS);

  const owned = state.pet.ownedClothes || [];
  return list.map(function (item) {
    if (item.hunger != null) {
      const r = CONFIG.RARITY[item.rarity] || CONFIG.RARITY.N;
      return Object.assign({}, item, {
        type: 'food',
        count: state.inventory.foods[item.id] || 0,
        rarityLabel: r.label,
        rarityColor: r.color,
        rarityBg: r.bg,
        effectText: '饱食 +' + item.hunger + (item.mood ? ' / 心情 +' + item.mood : ''),
        affordable: state.wallet.coins >= item.price
      });
    }
    const g = gearView(item, owned.indexOf(item.id) !== -1, state.pet[item.slot] === item.id);
    g.type = 'gear';
    g.affordable = state.wallet.coins >= item.price;
    return g;
  });
}

/** 图鉴：6 个形态的解锁状态 */
function stageGallery(state) {
  const level = state.pet.level;
  return CONFIG.STAGES.map(function (s) {
    const unlocked = level >= s.minLevel;
    return {
      key: s.key,
      name: s.name,
      title: s.title || '',
      trait: s.trait || '',
      emoji: s.emoji,
      minLevel: s.minLevel,
      feature: s.feature,
      c1: s.c1,
      c2: s.c2,
      tint: s.tint,
      art: s.key === 'egg' ? '/assets/pets/egg_classic_normal.png' : '/assets/pets/pet_' + s.key + '_normal.png',
      unlocked: unlocked,
      current: state.pet.stageKey === s.key,
      lockText: unlocked ? (state.pet.stageKey === s.key ? '当前形态' : '已解锁') : '需要 Lv.' + s.minLevel
    };
  });
}

/** 成就墙 */
function achievementWall(state) {
  return CONFIG.ACHIEVEMENTS.map(function (a) {
    const ts = state.achievements[a.id];
    return {
      id: a.id,
      name: a.name,
      icon: a.icon,
      desc: a.desc,
      unlocked: !!ts,
      unlockedAt: ts ? util.dateStr(new Date(ts)) : ''
    };
  });
}

/** 日历热力图（含星期表头与月份轴） */
function calendar(state, weeks) {
  const cells = game.buildHeatmap(state, weeks || 12);
  const rows = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));

  // 每个月出现的第一列打上月份标签
  const monthLabels = [];
  rows.forEach(function (row, idx) {
    const first = row[0];
    const m = Number(first.date.slice(5, 7));
    const prev = idx > 0 ? Number(rows[idx - 1][0].date.slice(5, 7)) : -1;
    monthLabels.push(m !== prev ? m + '月' : '');
  });

  return {
    rows: rows,
    monthLabels: monthLabels,
    years: [],
    checkedDays: cells.filter(function (c) { return c.checked; }).length
  };
}

/** 最近 7 天完成情况，用于首页小折线/柱状 */
function recent7(state) {
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = util.offsetDateStr(util.todayStr(), -i);
    let ratio = 0;
    if (d === state.today.date) {
      const t = state.today.tasks || [];
      ratio = t.length ? t.filter(function (x) { return x.done; }).length / t.length : 0;
    } else {
      const rec = state.history[d];
      if (rec && rec.tasks && rec.tasks.length) {
        ratio = rec.tasks.filter(function (x) { return x.done; }).length / rec.tasks.length;
      }
    }
    out.push({
      date: d,
      label: util.weekdayCN(d),
      percent: Math.round(ratio * 100),
      height: Math.max(8, Math.round(ratio * 100)),
      isToday: d === state.today.date
    });
  }
  return out;
}

module.exports = {
  refreshDerived: refreshDerived,
  stageInfo: stageInfo,
  levelInfo: levelInfo,
  stageUnlock: stageUnlock,
  moodText: moodText,
  hungerText: hungerText,
  todayInfo: todayInfo,
  bonusInfo: bonusInfo,
  greeting: greeting,
  dailyTip: dailyTip,
  careInfo: careInfo,
  journalList: journalList,
  journalStats: journalStats,
  socialTime: socialTime,
  decoratePost: decoratePost,
  decorateComment: decorateComment,
  petSnapshot: petSnapshot,
  workoutSnapshot: workoutSnapshot,
  build: build,
  inventoryFoods: inventoryFoods,
  gearView: gearView,
  shopList: shopList,
  stageGallery: stageGallery,
  achievementWall: achievementWall,
  calendar: calendar,
  recent7: recent7
};
