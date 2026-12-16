// utils/config.js —— 全局配置表（策划数值都收在这里，改数值不用动逻辑）

const APP_NAME = '健宠日记';
const SLOGAN = '每天练一练，把它养大';

/* ============ 宠物形态（6 段成长线）—— 奶酥龙 ============ */
/* c1 / c2 / tint 与 components/pet-view 的 CSS 变量保持一致，改这里要同步改组件 */
const STAGES = [
  {
    key: 'egg',
    name: '蛋',
    minLevel: 1,
    emoji: '🥚',
    c1: '#FFF0C9',
    c2: '#F0DCA6',
    tint: '#B98B2E',
    feature: '还在壳里，表面有斑点和一道细裂纹。连续打卡攒经验就能把它孵出来。'
  },
  {
    key: 'baby',
    name: '幼体',
    minLevel: 3,
    emoji: '🐣',
    c1: '#FFF0A8',
    c2: '#FFD24D',
    tint: '#C99A20',
    feature: '刚破壳，头特别大、身子特别小，犄角只有两个小芽，还不会飞。'
  },
  {
    key: 'adult',
    name: '成体',
    minLevel: 6,
    emoji: '🐲',
    c1: '#FFE28A',
    c2: '#FFCB4D',
    tint: '#C99A20',
    feature: '长出真正的犄角，翅膀开始成形，能自己举哑铃了。'
  },
  {
    key: 'advance',
    name: '进阶体',
    minLevel: 11,
    emoji: '🐉',
    c1: '#FFD97A',
    c2: '#FFC03D',
    tint: '#B87F14',
    feature: '翅膀完全张开，尾巴抽长，跑起来速度翻倍。'
  },
  {
    key: 'ultimate',
    name: '终极体',
    minLevel: 17,
    emoji: '✨',
    c1: '#FFCB52',
    c2: '#FFAE1F',
    tint: '#A66A00',
    feature: '能量光环常驻，四周有星光流转，运动气场全开。'
  },
  {
    key: 'legend',
    name: '传说体',
    minLevel: 26,
    emoji: '👑',
    c1: '#FFD98A',
    c2: '#FFB627',
    tint: '#8A5A00',
    feature: '通体鎏金，双层光环加身。只有最自律的人才养得出来。'
  }
];

/* ============ 难度与奖励 ============ */
const DIFFICULTY = {
  easy: { key: 'easy', label: '简单', coin: 10, exp: 10, cls: 'tag--easy' },
  normal: { key: 'normal', label: '普通', coin: 20, exp: 20, cls: 'tag--normal' },
  hard: { key: 'hard', label: '困难', coin: 40, exp: 40, cls: 'tag--hard' }
};
const DIFFICULTY_ORDER = ['easy', 'normal', 'hard'];

/* ============ 任务库（快速添加） ============ */
const TASK_LIBRARY = [
  { id: 'walk6000', name: '走满 6000 步', icon: '🚶', unit: '步', target: 6000, difficulty: 'easy' },
  { id: 'walk8000', name: '走满 8000 步', icon: '🚶', unit: '步', target: 8000, difficulty: 'normal' },
  { id: 'jump30', name: '开合跳 30 个', icon: '🤸', unit: '个', target: 30, difficulty: 'easy' },
  { id: 'squat20', name: '深蹲 20 个', icon: '🦵', unit: '个', target: 20, difficulty: 'easy' },
  { id: 'plank60', name: '平板支撑 60 秒', icon: '🧘', unit: '秒', target: 60, difficulty: 'easy' },
  { id: 'pushup15', name: '俯卧撑 15 个', icon: '💪', unit: '个', target: 15, difficulty: 'normal' },
  { id: 'run3k', name: '慢跑 3 公里', icon: '🏃', unit: '公里', target: 3, difficulty: 'normal' },
  { id: 'rope1000', name: '跳绳 1000 个', icon: '🪢', unit: '个', target: 1000, difficulty: 'normal' },
  { id: 'follow15', name: '跟练 15 分钟', icon: '📺', unit: '分钟', target: 15, difficulty: 'normal' },
  { id: 'stretch10', name: '拉伸 10 分钟', icon: '🧎', unit: '分钟', target: 10, difficulty: 'easy' },
  { id: 'rope2000', name: '跳绳 2000 个', icon: '🪢', unit: '个', target: 2000, difficulty: 'hard' },
  { id: 'run5k', name: '跑 5 公里', icon: '🏃', unit: '公里', target: 5, difficulty: 'hard' },
  { id: 'hiit20', name: 'HIIT 20 分钟', icon: '🔥', unit: '分钟', target: 20, difficulty: 'hard' },
  { id: 'swim30', name: '游泳 30 分钟', icon: '🏊', unit: '分钟', target: 30, difficulty: 'hard' },
  { id: 'climb', name: '爬楼梯 15 层', icon: '🪜', unit: '层', target: 15, difficulty: 'normal' }
];

/* ============ 计划模板 ============ */
/* days 的 key 为 1-7，对应周一至周日；value 是任务库 id 数组 */
const PLAN_TEMPLATES = [
  {
    id: 'starter',
    name: '新手塑形',
    icon: '🌱',
    weeks: 4,
    tag: '零基础',
    desc: '每周 3 练，动作简单，先把「动起来」这件事变成习惯。',
    days: {
      1: ['squat20', 'plank60', 'follow15'],
      2: ['walk6000'],
      3: ['jump30', 'pushup15', 'walk8000'],
      4: ['walk6000', 'stretch10'],
      5: ['squat20', 'rope1000', 'follow15'],
      6: ['walk8000'],
      7: ['stretch10']
    }
  },
  {
    id: 'fatburn',
    name: '燃脂减重',
    icon: '🔥',
    weeks: 4,
    tag: '有氧为主',
    desc: '每天保证步数底线，穿插 HIIT 与跳绳，制造热量缺口。',
    days: {
      1: ['walk8000', 'jump30', 'stretch10'],
      2: ['run3k', 'plank60'],
      3: ['walk8000', 'hiit20'],
      4: ['run3k', 'squat20'],
      5: ['walk8000', 'rope1000'],
      6: ['run5k'],
      7: ['walk6000', 'stretch10']
    }
  },
  {
    id: 'homebody',
    name: '居家徒手',
    icon: '🏠',
    weeks: 3,
    tag: '不出门',
    desc: '不用器械、不用出门，一块瑜伽垫就能完成。',
    days: {
      1: ['squat20', 'pushup15', 'plank60'],
      2: ['jump30', 'stretch10'],
      3: ['squat20', 'pushup15', 'plank60'],
      4: ['jump30', 'stretch10'],
      5: ['squat20', 'pushup15', 'plank60'],
      6: ['hiit20'],
      7: ['stretch10']
    }
  },
  {
    id: 'runner',
    name: '跑步进阶',
    icon: '🏃',
    weeks: 6,
    tag: '有基础',
    desc: '从 3 公里过渡到 5 公里，跑休结合，注意膝盖恢复。',
    days: {
      1: ['run3k', 'stretch10'],
      2: ['stretch10'],
      3: ['run3k', 'plank60'],
      4: ['walk8000'],
      5: ['run3k', 'squat20'],
      6: ['run5k', 'stretch10'],
      7: ['walk6000']
    }
  },
  {
    id: 'habit',
    name: '习惯养成',
    icon: '🎯',
    weeks: 2,
    tag: '极低门槛',
    desc: '每天只要求完成 1 件小事，先让宠物别饿着。',
    days: {
      1: ['walk6000'],
      2: ['stretch10'],
      3: ['walk6000'],
      4: ['stretch10'],
      5: ['walk6000'],
      6: ['jump30'],
      7: ['stretch10']
    }
  }
];

/* ============ 食物 ============ */
const FOODS = [
  { id: 'f_riceball', name: '饭团', icon: '🍙', price: 20, hunger: 15, mood: 0, rarity: 'N', desc: '最朴素的补给，管饱。' },
  { id: 'f_vegjuice', name: '蔬菜汁', icon: '🥤', price: 15, hunger: 10, mood: 2, rarity: 'N', desc: '绿油油的，宠物喝得很勉强。' },
  { id: 'f_energy', name: '能量胶', icon: '🍯', price: 25, hunger: 20, mood: 5, rarity: 'N', desc: '运动前来一条，状态好一点。' },
  { id: 'f_salad', name: '轻食沙拉', icon: '🥗', price: 30, hunger: 25, mood: 3, rarity: 'R', desc: '减脂期的体面吃法。' },
  { id: 'f_egg', name: '温泉蛋', icon: '🥚', price: 35, hunger: 30, mood: 6, rarity: 'R', desc: '听说吃了会变圆一点。' },
  { id: 'f_chicken', name: '鸡胸肉', icon: '🍗', price: 40, hunger: 35, mood: 5, rarity: 'R', desc: '健身人的硬通货。' },
  { id: 'f_bagel', name: '全麦贝果', icon: '🥯', price: 45, hunger: 40, mood: 8, rarity: 'R', desc: '碳水让人快乐。' },
  { id: 'f_protein', name: '蛋白粉', icon: '🥛', price: 60, hunger: 50, mood: 6, rarity: 'SR', desc: '一勺下去，肌肉在长。' },
  { id: 'f_seafood', name: '海鲜大餐', icon: '🦞', price: 120, hunger: 80, mood: 10, rarity: 'SR', desc: '它这辈子第一次吃到龙虾。' },
  { id: 'f_cake', name: '生日蛋糕', icon: '🎂', price: 200, hunger: 100, mood: 30, rarity: 'SSR', desc: '只有生日或大突破才值得开一次。' }
];

/* ============ 服饰（纯外观 + 少量属性） ============ */
const SLOTS = [
  { key: 'hat', name: '帽子', icon: '🎩' },
  { key: 'coat', name: '上装', icon: '👕' },
  { key: 'shoes', name: '鞋子', icon: '👟' },
  { key: 'accessory', name: '配饰', icon: '🎧' }
];

const CLOTHES = [
  { id: 'c_band', name: '运动头带', icon: '🎗️', slot: 'hat', price: 80, rarity: 'N', coinBonus: 0, moodBonus: 5, desc: '防止汗水流进眼睛。' },
  { id: 'c_tee', name: '纯白 T 恤', icon: '👕', slot: 'coat', price: 120, rarity: 'N', coinBonus: 0, moodBonus: 5, desc: '衣柜里的万能款。' },
  { id: 'c_shorts', name: '速干短裤', icon: '🩳', slot: 'coat', price: 180, rarity: 'N', coinBonus: 0.02, moodBonus: 5, desc: '风一吹就干。' },
  { id: 'c_cap', name: '棒球帽', icon: '🧢', slot: 'hat', price: 220, rarity: 'R', coinBonus: 0, moodBonus: 8, desc: '出门跑步的仪式感。' },
  { id: 'c_socks', name: '潮袜', icon: '🧦', slot: 'shoes', price: 160, rarity: 'R', coinBonus: 0, moodBonus: 8, desc: '细节决定气质。' },
  { id: 'c_sneaker', name: '缓震跑鞋', icon: '👟', slot: 'shoes', price: 260, rarity: 'R', coinBonus: 0.05, moodBonus: 10, desc: '落地轻一点，膝盖谢谢你。' },
  { id: 'c_jacket', name: '运动外套', icon: '🧥', slot: 'coat', price: 320, rarity: 'R', coinBonus: 0.05, moodBonus: 10, desc: '夜跑防风。' },
  { id: 'c_headphone', name: '降噪耳机', icon: '🎧', slot: 'accessory', price: 480, rarity: 'SR', coinBonus: 0.1, moodBonus: 15, desc: '一戴上，全世界只剩呼吸声。' },
  { id: 'c_sunglass', name: '运动墨镜', icon: '🕶️', slot: 'accessory', price: 520, rarity: 'SR', coinBonus: 0.1, moodBonus: 15, desc: '跑在路上，谁都不认识你。' },
  { id: 'c_watch', name: '运动手表', icon: '⌚', slot: 'accessory', price: 660, rarity: 'SR', coinBonus: 0.12, moodBonus: 15, desc: '心率一超标就开始震。' },
  { id: 'c_belt', name: '冠军腰带', icon: '🏅', slot: 'accessory', price: 1200, rarity: 'SSR', coinBonus: 0.15, moodBonus: 25, desc: '给坚持满一个季度的人。' },
  { id: 'c_space', name: '太空训练服', icon: '🚀', slot: 'coat', price: 1500, rarity: 'SSR', coinBonus: 0.15, moodBonus: 30, desc: '它说想去月球跑一次。' }
];

/* 每月上新的限定款（示例，按自然月轮换） */
const LIMITEDS = [
  { id: 'l_newyear', name: '限定·新春斗篷', icon: '🧧', slot: 'coat', price: 888, rarity: 'SSR', coinBonus: 0.15, moodBonus: 30, limited: true, desc: '新春限定，红色显白。' },
  { id: 'l_summer', name: '限定·夏日草帽', icon: '👒', slot: 'hat', price: 888, rarity: 'SSR', coinBonus: 0.15, moodBonus: 30, limited: true, desc: '夏日限定，带上就去海边。' },
  { id: 'l_crown', name: '限定·王者皇冠', icon: '👑', slot: 'hat', price: 1888, rarity: 'SSR', coinBonus: 0.15, moodBonus: 40, limited: true, desc: '只有连续打卡 30 天的人配得上。' }
];

const RARITY = {
  N: { label: '普通', color: '#8F959E', bg: '#F2F3F5' },
  R: { label: '稀有', color: '#17A79A', bg: '#E8FBF8' },
  SR: { label: '史诗', color: '#6242E8', bg: '#F1EEFF' },
  SSR: { label: '传说', color: '#D08800', bg: '#FFF6E2' }
};

/* ============ 成就 ============ */
/* cond(ctx) 返回 true 即解锁；ctx 见 game.buildAchievementContext */
const ACHIEVEMENTS = [
  { id: 'a_first', name: '第一步', icon: '👟', desc: '完成第一次健身打卡', cond: function (c) { return c.totalTasks >= 1; } },
  { id: 'a_hatch', name: '破壳而出', icon: '🐣', desc: '把宠物孵化出来（达到 Lv.3）', cond: function (c) { return c.level >= 3; } },
  { id: 'a_streak3', name: '三日之约', icon: '🔥', desc: '连续打卡 3 天', cond: function (c) { return c.bestStreak >= 3; } },
  { id: 'a_streak7', name: '一周不辍', icon: '⚡', desc: '连续打卡 7 天', cond: function (c) { return c.bestStreak >= 7; } },
  { id: 'a_streak30', name: '铁人一月', icon: '🏆', desc: '连续打卡 30 天', cond: function (c) { return c.bestStreak >= 30; } },
  { id: 'a_task10', name: '十次打卡', icon: '📌', desc: '累计完成 10 个健身任务', cond: function (c) { return c.totalTasks >= 10; } },
  { id: 'a_task50', name: '半百达成', icon: '🎖️', desc: '累计完成 50 个健身任务', cond: function (c) { return c.totalTasks >= 50; } },
  { id: 'a_task100', name: '百次磨炼', icon: '💯', desc: '累计完成 100 个健身任务', cond: function (c) { return c.totalTasks >= 100; } },
  { id: 'a_min500', name: '五百分钟', icon: '⏱️', desc: '累计运动时长达到 500 分钟', cond: function (c) { return c.totalMinutes >= 500; } },
  { id: 'a_feed20', name: '饲养员', icon: '🍚', desc: '累计喂食 20 次', cond: function (c) { return c.feedCount >= 20; } },
  { id: 'a_wardrobe5', name: '衣柜初成', icon: '👗', desc: '拥有 5 件服饰', cond: function (c) { return c.clothesCount >= 5; } },
  { id: 'a_wardrobe12', name: '穿搭达人', icon: '💃', desc: '集齐 12 件服饰', cond: function (c) { return c.clothesCount >= 12; } },
  { id: 'a_lv10', name: '十级健宠', icon: '🌟', desc: '宠物达到 Lv.10', cond: function (c) { return c.level >= 10; } },
  { id: 'a_lv26', name: '传说降临', icon: '🐉', desc: '把宠物养到传说体（Lv.26）', cond: function (c) { return c.level >= 26; } },
  { id: 'a_rich', name: '小有积蓄', icon: '💰', desc: '累计赚取 2000 金币', cond: function (c) { return c.totalEarned >= 2000; } },
  { id: 'a_perfect', name: '全勤一天', icon: '✅', desc: '同一天完成全部健身任务', cond: function (c) { return c.perfectDays >= 1; } },
  { id: 'a_perfect7', name: '全勤七次', icon: '📅', desc: '累计 7 天完成全部任务', cond: function (c) { return c.perfectDays >= 7; } }
];

/* ============ 每次打卡结算的附加奖励 ============ */
const REWARD = {
  perfectDayCoin: 20, // 当日任务全勤
  perfectDayExp: 20,
  streak7Coin: 200, // 连续 7 天
  streak7Exp: 100,
  streak30Coin: 1000, // 连续 30 天
  streak30Exp: 500,
  brokeStreakMood: -15, // 断签心情惩罚
  feedMoodGain: 3, // 每次喂食心情
  touchMoodGain: 1, // 抚摸心情
  touchCooldown: 3000, // 抚摸冷却（毫秒）
  starvingCoinRate: 0.5 // 饱食度为 0 时金币减半
};

/* ============ 初始存档 ============ */
const INITIAL = {
  coins: 120,
  hunger: 70,
  mood: 70,
  foods: { f_riceball: 2, f_vegjuice: 1 }
};

const STORAGE_KEY = 'jianchong_diary_state_v1';
const SCHEMA_VERSION = 1;

module.exports = {
  APP_NAME,
  SLOGAN,
  STAGES,
  DIFFICULTY,
  DIFFICULTY_ORDER,
  TASK_LIBRARY,
  PLAN_TEMPLATES,
  FOODS,
  CLOTHES,
  LIMITEDS,
  SLOTS,
  RARITY,
  ACHIEVEMENTS,
  REWARD,
  INITIAL,
  STORAGE_KEY,
  SCHEMA_VERSION
};
