// utils/config.js —— 全局配置表（策划数值都收在这里，改数值不用动逻辑）

const APP_NAME = '健宠日记';
const SLOGAN = '带上奶酥龙，一起动起来';

/* ============ 宠物形态（6 段成长线）—— 奶酥龙 ============ */
/* c1 / c2 / tint 与 components/pet-view 的 CSS 变量保持一致，改这里要同步改组件 */
const STAGES = [
  {
    key: 'egg',
    name: '蛋',
    title: '梦里的第一声哈欠',
    trait: '等待破壳',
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
    title: '奶香味的初次见面',
    trait: '好奇心 +100',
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
    title: '会举哑铃的小龙',
    trait: '你最可靠的运动搭子',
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
    title: '迎风张开翅膀',
    trait: '能量满格',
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
    title: '闪闪发光的自律家',
    trait: '能量光环常驻',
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
    title: '传说，是每天练出来的',
    trait: '鎏金守护',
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
  { id: 'climb', name: '爬楼梯 15 层', icon: '🪜', unit: '层', target: 15, difficulty: 'normal' },
  { id: 'wallstand10', name: '靠墙站立 10 分钟', icon: '🧍', unit: '分钟', target: 10, difficulty: 'easy' },
  { id: 'neck8', name: '肩颈舒展 8 分钟', icon: '💆', unit: '分钟', target: 8, difficulty: 'easy' },
  { id: 'glute15', name: '臀桥 15 个', icon: '🦵', unit: '个', target: 15, difficulty: 'easy' },
  { id: 'highknee30', name: '高抬腿 30 秒', icon: '🏃', unit: '秒', target: 30, difficulty: 'easy' },
  { id: 'wallpush12', name: '靠墙俯卧撑 12 个', icon: '🙌', unit: '个', target: 12, difficulty: 'easy' },
  { id: 'baduanjin12', name: '八段锦 12 分钟', icon: '🍃', unit: '分钟', target: 12, difficulty: 'easy' },
  { id: 'dance15', name: '有氧舞蹈 15 分钟', icon: '💃', unit: '分钟', target: 15, difficulty: 'easy' },
  { id: 'walk20', name: '快走 20 分钟', icon: '🚶‍♀️', unit: '分钟', target: 20, difficulty: 'normal' },
  { id: 'cycle20', name: '骑行 20 分钟', icon: '🚴', unit: '分钟', target: 20, difficulty: 'normal' },
  { id: 'yoga20', name: '舒缓瑜伽 20 分钟', icon: '🧘‍♀️', unit: '分钟', target: 20, difficulty: 'normal' },
  { id: 'stairs10', name: '登阶 10 分钟', icon: '🪜', unit: '分钟', target: 10, difficulty: 'normal' },
  { id: 'badminton30', name: '羽毛球 30 分钟', icon: '🏸', unit: '分钟', target: 30, difficulty: 'normal' },
  { id: 'plank120', name: '平板支撑 120 秒', icon: '🧘', unit: '秒', target: 120, difficulty: 'hard' },
  { id: 'longwalk90', name: '周末长距离徒步 90 分钟', icon: '🥾', unit: '分钟', target: 90, difficulty: 'hard' }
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
  },
  {
    id: 'desk',
    name: '办公室舒展',
    icon: '🪴',
    weeks: 3,
    tag: '久坐友好',
    desc: '每天 8–15 分钟，松开肩颈和髋部，给久坐的身体喘口气。',
    days: {
      1: ['neck8', 'wallstand10', 'stretch10'],
      2: ['walk6000', 'baduanjin12'],
      3: ['glute15', 'neck8', 'plank60'],
      4: ['wallstand10', 'stretch10'],
      5: ['wallpush12', 'highknee30', 'baduanjin12'],
      6: ['walk8000', 'yoga20'],
      7: ['stretch10', 'neck8']
    }
  },
  {
    id: 'weekend',
    name: '周末活力派',
    icon: '🏕️',
    weeks: 4,
    tag: '周末加量',
    desc: '工作日轻量活动，周末去户外撒欢；会休息，也会尽兴。',
    days: {
      1: ['walk6000', 'neck8'],
      2: ['stretch10'],
      3: ['walk8000', 'plank60'],
      4: ['cycle20'],
      5: ['walk6000', 'baduanjin12'],
      6: ['badminton30', 'stretch10'],
      7: ['longwalk90', 'yoga20']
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
  { id: 'f_cake', name: '生日蛋糕', icon: '🎂', price: 200, hunger: 100, mood: 30, rarity: 'SSR', desc: '只有生日或大突破才值得开一次。' },
  { id: 'f_banana', name: '元气香蕉', icon: '🍌', price: 18, hunger: 14, mood: 3, rarity: 'N', desc: '运动前的小补给，剥开就能吃。' },
  { id: 'f_oat', name: '燕麦酸奶杯', icon: '🥣', price: 26, hunger: 18, mood: 4, rarity: 'N', desc: '燕麦、酸奶和一点莓果，清爽又顶饱。' },
  { id: 'f_nuts', name: '每日坚果', icon: '🥜', price: 32, hunger: 22, mood: 4, rarity: 'N', desc: '一小把优质脂肪，香得它直眨眼。' },
  { id: 'f_milk', name: '暖呼呼牛奶', icon: '🍼', price: 28, hunger: 18, mood: 8, rarity: 'R', desc: '训练后来一杯，暖胃又安神。' },
  { id: 'f_berries', name: '莓果酸奶', icon: '🍓', price: 38, hunger: 20, mood: 12, rarity: 'R', desc: '酸酸甜甜，是它最爱的下午茶。' },
  { id: 'f_bento', name: '元气便当', icon: '🍱', price: 55, hunger: 42, mood: 9, rarity: 'R', desc: '有菜有肉有主食，好好吃饭才有力气练。' },
  { id: 'f_noodle', name: '番茄牛肉面', icon: '🍜', price: 65, hunger: 48, mood: 12, rarity: 'R', desc: '热腾腾的一大碗，疲惫都被治愈了。' },
  { id: 'f_salmon', name: '香煎三文鱼', icon: '🐟', price: 70, hunger: 45, mood: 10, rarity: 'SR', desc: '外酥里嫩，补充蛋白质和好心情。' }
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
  { id: 'c_space', name: '太空训练服', icon: '🚀', slot: 'coat', price: 1500, rarity: 'SSR', coinBonus: 0.15, moodBonus: 30, desc: '它说想去月球跑一次。' },
  { id: 'c_beanie', name: '云朵针织帽', icon: '🧶', slot: 'hat', price: 160, rarity: 'N', coinBonus: 0, moodBonus: 6, desc: '软乎乎的云朵针织帽，冬天晨练也不怕风。' },
  { id: 'c_scarf', name: '元气围巾', icon: '🧣', slot: 'accessory', price: 200, rarity: 'N', coinBonus: 0, moodBonus: 8, desc: '把暖意围在脖子上，出门更有精神。' },
  { id: 'c_boots', name: '小雨靴', icon: '🥾', slot: 'shoes', price: 240, rarity: 'N', coinBonus: 0.03, moodBonus: 9, desc: '踩水坑专用，防滑又亮眼。' },
  { id: 'c_glasses', name: '圆框眼镜', icon: '👓', slot: 'accessory', price: 280, rarity: 'R', coinBonus: 0.04, moodBonus: 10, desc: '斯文一点，也更像认真训练的小教练。' },
  { id: 'c_beret', name: '奶油贝雷帽', icon: '🎨', slot: 'hat', price: 320, rarity: 'R', coinBonus: 0.04, moodBonus: 10, desc: '奶油色画家帽，随手一戴就有艺术气息。' },
  { id: 'c_hoodie', name: '晨跑连帽卫衣', icon: '🧥', slot: 'coat', price: 380, rarity: 'R', coinBonus: 0.06, moodBonus: 12, desc: '宽松落肩设计，晨跑热身刚刚好。' },
  { id: 'c_raincoat', name: '薄荷雨衣', icon: '🌂', slot: 'coat', price: 420, rarity: 'R', coinBonus: 0.07, moodBonus: 12, desc: '忽然下雨也不怕，轻薄透气的小雨衣。' },
  { id: 'c_backpack', name: '补水小背包', icon: '🎒', slot: 'accessory', price: 460, rarity: 'SR', coinBonus: 0.1, moodBonus: 14, desc: '斜挎小水壶，运动时别忘了及时补水。' }
];

/* 每月上新的限定款（示例，按自然月轮换） */
const LIMITEDS = [
  { id: 'l_newyear', name: '限定·新春斗篷', icon: '🧧', slot: 'coat', price: 888, rarity: 'SSR', coinBonus: 0.15, moodBonus: 30, limited: true, desc: '新春限定，红色显白。' },
  { id: 'l_summer', name: '限定·夏日草帽', icon: '👒', slot: 'hat', price: 888, rarity: 'SSR', coinBonus: 0.15, moodBonus: 30, limited: true, desc: '夏日限定，带上就去海边。' },
  { id: 'l_crown', name: '限定·王者皇冠', icon: '👑', slot: 'hat', price: 1888, rarity: 'SSR', coinBonus: 0.15, moodBonus: 40, limited: true, desc: '只有连续打卡 30 天的人配得上。' },
  { id: 'l_autumn', name: '限定·枫叶小披肩', icon: '🍁', slot: 'coat', price: 988, rarity: 'SSR', coinBonus: 0.15, moodBonus: 30, limited: true, desc: '秋日限定，把整片枫林披在肩上。' },
  { id: 'l_cloud', name: '限定·云端睡衣', icon: '☁️', slot: 'coat', price: 788, rarity: 'SSR', coinBonus: 0.12, moodBonus: 25, limited: true, desc: '把软绵绵的云朵穿在身上，梦里也在长高。' }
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
  { id: 'a_wardrobe12', name: '穿搭达人', icon: '💃', desc: '拥有 12 件服饰', cond: function (c) { return c.clothesCount >= 12; } },
  { id: 'a_lv10', name: '十级健宠', icon: '🌟', desc: '宠物达到 Lv.10', cond: function (c) { return c.level >= 10; } },
  { id: 'a_lv26', name: '传说降临', icon: '🐉', desc: '把宠物养到传说体（Lv.26）', cond: function (c) { return c.level >= 26; } },
  { id: 'a_rich', name: '小有积蓄', icon: '💰', desc: '累计赚取 2000 金币', cond: function (c) { return c.totalEarned >= 2000; } },
  { id: 'a_perfect', name: '全勤一天', icon: '✅', desc: '同一天完成全部健身任务', cond: function (c) { return c.perfectDays >= 1; } },
  { id: 'a_perfect7', name: '全勤七次', icon: '📅', desc: '累计 7 天完成全部任务', cond: function (c) { return c.perfectDays >= 7; } },
  { id: 'a_streak14', name: '半月之约', icon: '🌙', desc: '连续打卡 14 天', cond: function (c) { return c.bestStreak >= 14; } },
  { id: 'a_task200', name: '两百次坚持', icon: '🧗', desc: '累计完成 200 个健身任务', cond: function (c) { return c.totalTasks >= 200; } },
  { id: 'a_min1000', name: '千分钟旅程', icon: '🧭', desc: '累计运动时长达到 1000 分钟', cond: function (c) { return c.totalMinutes >= 1000; } },
  { id: 'a_feed50', name: '金牌饲养员', icon: '🥣', desc: '累计喂食 50 次', cond: function (c) { return c.feedCount >= 50; } },
  { id: 'a_touch100', name: '最佳拍档', icon: '💞', desc: '累计抚摸宠物 100 次', cond: function (c) { return (c.touchCount || 0) >= 100; } },
  { id: 'a_wardrobe20', name: '百变衣橱', icon: '🎀', desc: '拥有 20 件服饰', cond: function (c) { return c.clothesCount >= 20; } },
  { id: 'a_journal1', name: '落笔成篇', icon: '✍️', desc: '写下第一篇自己的成长手记', cond: function (c) { return (c.noteCount || 0) >= 1; } },
  { id: 'a_journal10', name: '手记珍藏', icon: '📖', desc: '写下 10 篇自己的成长手记', cond: function (c) { return (c.noteCount || 0) >= 10; } },
  { id: 'a_care7', name: '七日陪伴', icon: '🏡', desc: '累计 7 天完成今日陪伴清单', cond: function (c) { return (c.careDays || 0) >= 7; } }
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
  starvingCoinRate: 0.5, // 饱食度为 0 时金币减半
  dailyCareCoin: 15, // 今日陪伴清单全部完成
  dailyCareExp: 20
};

/* ============ 今日陪伴清单（只记录当天的温柔小事） ============ */
const CARE_ITEMS = [
  { key: 'checkin', icon: '🏃', title: '动一动', hint: '完成 1 次训练' },
  { key: 'feed', icon: '🍙', title: '喂一喂', hint: '喂食 1 次' },
  { key: 'touch', icon: '🤚', title: '摸摸它', hint: '和它互动 1 次' }
];

/* ============ 每日养宠 / 运动小贴士（按日期轮换） ============ */
const TIPS = [
  { tag: '热身', icon: '🌤️', title: '先热身再开练', text: '花 5 分钟活动肩、髋和脚踝，让身体慢慢进入状态，再开始正式训练。' },
  { tag: '补水', icon: '💧', title: '别等口渴才喝水', text: '运动前、中、后都可以小口喝水；出汗多时，记得少量多次补充。' },
  { tag: '久坐', icon: '🪑', title: '给身体一个起身信号', text: '每坐 40–60 分钟就站起来走两分钟，伸个懒腰，肩颈会轻松很多。' },
  { tag: '恢复', icon: '🌿', title: '练完也值得被认真对待', text: '用 8–10 分钟做轻柔拉伸，呼吸放慢。今天的恢复，是明天的状态。' },
  { tag: '睡眠', icon: '🌙', title: '睡好也是在训练', text: '尽量固定入睡时间，睡前一小时少刷手机。休息好了，奶酥龙也会更有精神。' },
  { tag: '喂养', icon: '🍚', title: '饱食度别长期见底', text: '当奶酥龙饱食度低于 30，它会变得蔫蔫的。记得常备一点饭团或酸奶杯。' },
  { tag: '心态', icon: '🫶', title: '断签不是失败', text: '连击会停，但等级和金币都在。回来完成一个小任务，你和它的故事就还在继续。' },
  { tag: '力量', icon: '💪', title: '同一肌群隔天练', text: '力量训练后给肌肉 24–48 小时恢复。今天练腿，明天可以换成散步或上肢。' },
  { tag: '体态', icon: '🧍', title: '走路时抬头松肩', text: '想象头顶有一根轻轻的线把你向上提，肩膀放松，步子自然就会轻快。' },
  { tag: '新手', icon: '🌱', title: '从「简单」开始不丢人', text: '先选能轻松完成的难度，让身体习惯运动节奏，再一点点加量。' },
  { tag: '安全', icon: '🚿', title: '大汗后先缓一缓', text: '高强度运动后先慢走、拉伸，等呼吸和心率平稳，再用温水洗澡。' },
  { tag: '陪伴', icon: '🐾', title: '摸摸它，也是在照顾自己', text: '每天摸摸奶酥龙、写一句手记，给忙碌的一天留一个柔软的句点。' },
  { tag: '计划', icon: '🗓️', title: '计划可以随时换', text: '计划页有 7 套模板。今天状态一般，就换成低压力的「习惯养成」也没关系。' },
  { tag: '户外', icon: '🏕️', title: '周末去有风的地方', text: '快走、骑行或羽毛球都可以。把运动变成想做的事，比逼自己更容易坚持。' },
  { tag: '饮食', icon: '🥗', title: '每餐都加一点蛋白质', text: '鸡蛋、牛奶、鱼、豆制品轮换着吃。好好吃饭，才有力气把日子过得闪闪发光。' },
  { tag: '心情', icon: '✨', title: '别用运动惩罚自己', text: '运动是给身体的礼物，不是吃多了的惩罚。今天动 5 分钟，也值得被肯定。' }
];

/* ============ 成长手记：心情与每日提问 ============ */
const JOURNAL_MOODS = [
  { key: 'sunny', label: '元气满满', icon: '☀️', color: '#D58A15', bg: '#FFF4D7' },
  { key: 'calm', label: '平静松弛', icon: '🍃', color: '#188E82', bg: '#E8FAF6' },
  { key: 'miss', label: '有点想它', icon: '💌', color: '#D85A4C', bg: '#FFF0EC' },
  { key: 'tired', label: '今天有点累', icon: '🌙', color: '#6657B8', bg: '#F0EDFF' }
];

const JOURNAL_PROMPTS = [
  '今天完成了哪件让自己骄傲的小事？',
  '今天有没有一个瞬间，让你觉得「动起来真好」？',
  '奶酥龙今天做了什么，让你忍不住笑出来？',
  '如果给今天的自己一个拥抱，你想说什么？',
  '明天想和奶酥龙一起完成什么？',
  '用三个词形容今天的状态吧。'
];

/* ============ 3.0 账号资料选项 ============ */
const AVATARS = [
  { key: 'bear', emoji: '🐻', name: '能量小熊', bg: '#FFE2B8' },
  { key: 'fox', emoji: '🦊', name: '元气小狐', bg: '#FFD3BE' },
  { key: 'rabbit', emoji: '🐰', name: '奶糖兔兔', bg: '#F7E2F0' },
  { key: 'panda', emoji: '🐼', name: '竹林熊猫', bg: '#E3F1E7' },
  { key: 'cat', emoji: '🐱', name: '橘猫教练', bg: '#FFE9B7' },
  { key: 'dog', emoji: '🐶', name: '小狗跑者', bg: '#DDEBFF' },
  { key: 'frog', emoji: '🐸', name: '活力青蛙', bg: '#DDF5D0' },
  { key: 'koala', emoji: '🐨', name: '松弛考拉', bg: '#E9E2FA' }
];

const GOALS = [
  { key: 'fat_loss', label: '减脂轻身', icon: '🔥' },
  { key: 'build_muscle', label: '增肌塑形', icon: '💪' },
  { key: 'stay_fit', label: '保持活力', icon: '⚡' },
  { key: 'build_habit', label: '养成习惯', icon: '🌱' }
];

/* ============ 社区话题 ============ */
// category 用于推荐页快捷筛选：fitness=健身话题，pet=奶酥龙与陪伴
const TOPICS = [
  { id: 'today_done', name: '今日练了吗', icon: '💪', category: 'fitness', color: '#FF5E3A', bg: '#FFE8DF',
    desc: '完成比完美更重要，今天动了哪一下？' },
  { id: 'newbie', name: '新手起跑线', icon: '🌱', category: 'fitness', color: '#158B7B', bg: '#DFF7F1',
    desc: '从零开始也不丢人，一起慢慢变强。' },
  { id: 'gym', name: '撸铁日常', icon: '🏋️', category: 'fitness', color: '#4D5CCB', bg: '#E8EBFF',
    desc: '重量、组数、动作细节，认真训练的人都发光。' },
  { id: 'running', name: '跑起来', icon: '🏃', category: 'fitness', color: '#2277C9', bg: '#E1F0FF',
    desc: '三公里、五公里，或者只是下楼走一圈。' },
  { id: 'eat_well', name: '健身吃什么', icon: '🥗', category: 'fitness', color: '#2E8B57', bg: '#E2F5E7',
    desc: '好好吃饭不是奖励，是训练的一部分。' },
  { id: 'stretch', name: '拉伸与恢复', icon: '🧘', category: 'fitness', color: '#7759C9', bg: '#EEE7FF',
    desc: '休息和拉伸不是偷懒，是下一次出发的准备。' },
  { id: 'show_pet', name: '晒晒我的奶酥龙', icon: '🐉', category: 'pet', color: '#C37B12', bg: '#FFF0C9',
    desc: '晒出它的新形态、新穿搭和今天的小表情。' },
  { id: 'pet_daily', name: '带宠运动', icon: '🐾', category: 'pet', color: '#D35455', bg: '#FFE5E3',
    desc: '它负责卖萌，你负责坚持，一起把日子过可爱。' }
];

const TOPIC_CATEGORIES = [
  { key: 'all', label: '全部话题' },
  { key: 'fitness', label: '健身话题' },
  { key: 'pet', label: '奶酥龙与陪伴' }
];

/* ============ 云开发配置 ============
 * 默认留空 = 自动使用「本机体验社区」：有示例用户和帖子，可完整演示发帖 / 点赞 / 评论，
 * 但数据只在当前手机本地。要真正让多人互相看到内容，请创建微信云开发环境，
 * 将环境 ID 填到 envId，并部署 cloudfunctions/api（步骤见 README）。
 */
const CLOUD = {
  envId: '',
  functionName: 'api'
};

const POST_MAX = 500;
const COMMENT_MAX = 200;
const POST_IMAGE_MAX = 3;

/* ============ 初始存档 ============ */
const INITIAL = {
  coins: 120,
  hunger: 70,
  mood: 70,
  foods: { f_riceball: 2, f_vegjuice: 1 }
};

const STORAGE_KEY = 'jianchong_diary_state_v1';
const SCHEMA_VERSION = 3;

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
  CARE_ITEMS,
  TIPS,
  JOURNAL_MOODS,
  JOURNAL_PROMPTS,
  AVATARS,
  GOALS,
  TOPICS,
  TOPIC_CATEGORIES,
  CLOUD,
  POST_MAX,
  COMMENT_MAX,
  POST_IMAGE_MAX,
  INITIAL,
  STORAGE_KEY,
  SCHEMA_VERSION
};
