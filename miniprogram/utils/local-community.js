// utils/local-community.js —— 本机体验社区（没有配置云开发时的完整离线演示后端）
// 数据放在本机一个 storage key 里，接口形状与 cloudfunctions/api 保持一致。
const CONFIG = require('./config.js');

const DB_KEY = 'jianchong_community_local_v3';
const HOUR = 3600000;
const DAY = 86400000;

let db = null;

function now() { return Date.now(); }

let idSeq = 0;

function randomId(prefix) {
  idSeq += 1;
  return (prefix || 'id') + '_' + now().toString(36) + '_' + idSeq.toString(36);
}

function publicUser(u) {
  if (!u) return { uid: '', nickName: '已注销用户', avatar: 'bear', bio: '', goal: 'build_habit', postCount: 0, followerCount: 0, followingCount: 0 };
  return {
    uid: u.uid,
    nickName: u.nickName,
    avatar: u.avatar || 'bear',
    bio: u.bio || '',
    goal: u.goal || 'build_habit',
    postCount: u.postCount || 0,
    followerCount: u.followerCount || 0,
    followingCount: u.followingCount || 0,
    createdAt: u.createdAt || now()
  };
}

function pet(name, stage, level, mood, gear, egg) {
  return {
    name: name,
    stageKey: stage,
    level: level,
    mood: mood,
    eggId: egg || 'egg_classic',
    hat: (gear && gear.hat) || '',
    coat: (gear && gear.coat) || '',
    shoes: (gear && gear.shoes) || '',
    accessory: (gear && gear.accessory) || ''
  };
}

function seedDb() {
  const t = now();
  const users = {};
  function addUser(uid, nickName, avatar, goal, bio, follow, fans) {
    users[uid] = {
      uid: uid, nickName: nickName, avatar: avatar, goal: goal, bio: bio,
      postCount: 0, followerCount: fans || 0, followingCount: (follow && follow.length) || 0,
      createdAt: t - 65 * DAY, following: follow || []
    };
  }
  addUser('u_lizi', '栗子跑者', 'dog', 'fat_loss', '从跑 1 公里开始，慢慢来比较快。今年想跑完第一个 10K。', ['u_amei', 'u_mianmian'], 128);
  addUser('u_yunduo', '云朵不赖床', 'rabbit', 'build_habit', '早睡早起，拉伸十分钟，和奶酥龙一起打卡第 41 天。', ['u_lizi', 'u_qiqi'], 96);
  addUser('u_amei', '阿美要变强', 'fox', 'build_muscle', '下班后的快乐，是把今天的重量稳稳举起来。', ['u_lizi', 'u_mianmian'], 173);
  addUser('u_qiqi', '七七同学', 'frog', 'stay_fit', '骑行、羽毛球、散步，运动不一定要在健身房。', ['u_lizi', 'u_yunduo', 'u_mianmian'], 58);
  addUser('u_mianmian', '绵绵教练', 'koala', 'build_habit', '不卷强度，只卷坚持。肩颈不舒服的朋友，先起来动两分钟。', ['u_amei', 'u_yunduo'], 214);

  const usersArr = Object.keys(users);
  const posts = [
    {
      id: 'p_demo_run', authorId: 'u_lizi', topicId: 'today_done',
      content: '下班后绕着河边慢跑 3 公里，配速不重要，吹着晚风把脑子里的噪音都跑没了。小栗子今天也全程陪我“云跑步”。',
      images: ['/assets/community/post_run.png'],
      pet: pet('小栗子', 'adult', 8, 86, { hat: 'c_band', coat: 'c_tee', shoes: 'c_sneaker', accessory: 'c_glasses' }),
      workout: { title: '今日训练', doneCount: 2, totalCount: 3, minutes: 38, items: ['河边慢跑 3 公里', '跑后拉伸 8 分钟'] },
      likeCount: 26, favoriteCount: 7, createdAt: t - 18 * 60000
    },
    {
      id: 'p_demo_gym', authorId: 'u_amei', topicId: 'gym',
      content: '今天硬拉终于敢加重量了！比上周多 5kg，动作还是第一位。给自己定个小目标：先把每一次起身都做稳。',
      images: ['/assets/community/post_gym.png'],
      pet: pet('铁蛋', 'advance', 13, 83, { hat: 'c_cap', coat: 'c_hoodie', shoes: 'c_sneaker', accessory: '' }),
      workout: { title: '今日训练', doneCount: 2, totalCount: 2, minutes: 46, items: ['臀腿训练 38 分钟', '泡沫轴放松 8 分钟'] },
      likeCount: 34, favoriteCount: 11, createdAt: t - 1.2 * HOUR
    },
    {
      id: 'p_demo_pet', authorId: 'u_yunduo', topicId: 'show_pet',
      content: '小奶酥今天换上了新春斗篷，还偷偷戴了我的贝雷帽。它站在阳光里的时候，真的像一只从年画里跑出来的小福龙。',
      images: [],
      pet: pet('小奶酥', 'legend', 28, 94, { hat: 'c_beret', coat: 'l_newyear', shoes: 'c_sneaker', accessory: 'c_glasses' }),
      workout: null,
      likeCount: 51, favoriteCount: 19, createdAt: t - 2.5 * HOUR
    },
    {
      id: 'p_demo_newbie', authorId: 'u_qiqi', topicId: 'newbie',
      content: '新手求助：跑步总是三天打鱼两天晒网，大家是怎么让自己坚持出门的？我现在只能做到每周两次，有点焦虑……',
      images: [],
      pet: pet('小糯米', 'baby', 4, 66, { hat: 'c_beanie', coat: '', shoes: '', accessory: '' }, 'egg_milk'),
      workout: null,
      likeCount: 12, favoriteCount: 2, createdAt: t - 4.1 * HOUR
    },
    {
      id: 'p_demo_stretch', authorId: 'u_mianmian', topicId: 'stretch',
      content: '久坐党今晚试试这 3 个动作：①下巴轻轻后收 10 次；②肩膀向后绕环 15 次；③扶墙扩胸 30 秒。都不难，别等疼了才想起来照顾自己。',
      images: [],
      pet: pet('慢慢', 'adult', 7, 78, { hat: 'c_beret', coat: '', shoes: '', accessory: 'c_scarf' }),
      workout: null,
      likeCount: 23, favoriteCount: 15, createdAt: t - 6.3 * HOUR
    },
    {
      id: 'p_demo_10k', authorId: 'u_lizi', topicId: 'running',
      content: '人生第一个 10K 完赛啦！最后两公里腿像灌了铅，但路边有人喊“加油”的时候还是笑出来了。原来我真的可以。',
      images: ['/assets/community/post_run.png'],
      pet: pet('小栗子', 'advance', 12, 90, { hat: 'c_beret', coat: 'c_tee', shoes: 'c_sneaker', accessory: 'c_band' }),
      workout: { title: '今日训练', doneCount: 1, totalCount: 1, minutes: 64, items: ['10K 城市路跑'] },
      likeCount: 68, favoriteCount: 24, createdAt: t - 1.1 * DAY
    },
    {
      id: 'p_demo_walk', authorId: 'u_qiqi', topicId: 'pet_daily',
      content: '周末不赶时间，带小糯米去公园快走 50 分钟，顺便让它和路边每一朵花打招呼。它现在已经是公园里最靓的崽了。',
      images: ['/assets/community/post_walk.png'],
      pet: pet('小糯米', 'ultimate', 19, 89, { hat: 'c_cap', coat: 'c_jacket', shoes: 'c_sneaker', accessory: 'c_sunglass' }, 'egg_milk'),
      workout: { title: '今日训练', doneCount: 1, totalCount: 1, minutes: 50, items: ['公园快走 50 分钟'] },
      likeCount: 29, favoriteCount: 8, createdAt: t - 2.2 * DAY
    },
    {
      id: 'p_demo_bento', authorId: 'u_amei', topicId: 'eat_well',
      content: '训练日便当：糙米饭 + 香煎鸡胸 + 西兰花 + 一颗溏心蛋。没有很难吃，也没有很复杂，好好吃饭才有力气继续举铁。',
      images: ['/assets/community/post_bento.png'],
      pet: pet('铁蛋', 'adult', 9, 75, { hat: '', coat: 'c_hoodie', shoes: '', accessory: '' }),
      workout: null,
      likeCount: 18, favoriteCount: 10, createdAt: t - 3.2 * DAY
    }
  ];

  const comments = [
    { id: 'c_demo_1', postId: 'p_demo_run', authorId: 'u_yunduo', content: '晚风 + 慢跑真的很治愈！配速不用管，开心最重要。', createdAt: t - 12 * 60000 },
    { id: 'c_demo_2', postId: 'p_demo_run', authorId: 'u_qiqi', content: '被“云跑步”笑到了，小栗子的眼神好认真哈哈哈。', createdAt: t - 8 * 60000 },
    { id: 'c_demo_3', postId: 'p_demo_gym', authorId: 'u_mianmian', content: '动作质量优先，你的节奏很好。记得练完好好补充蛋白质。', createdAt: t - 48 * 60000 },
    { id: 'c_demo_4', postId: 'p_demo_gym', authorId: 'u_lizi', content: '+5kg 很厉害了！下一次也会稳稳起来的。', createdAt: t - 35 * 60000 },
    { id: 'c_demo_5', postId: 'p_demo_pet', authorId: 'u_qiqi', content: '救命，这个贝雷帽也太适合它了吧！求链接（不是）。', createdAt: t - 1.9 * HOUR },
    { id: 'c_demo_6', postId: 'p_demo_pet', authorId: 'u_amei', content: '传说体小福龙，看着就很会带来好运。', createdAt: t - 1.5 * HOUR },
    { id: 'c_demo_7', postId: 'p_demo_newbie', authorId: 'u_lizi', content: '先把目标改成每周两次 + 每次 15 分钟，做到就算赢。别焦虑，能开始已经很棒了。', createdAt: t - 3.5 * HOUR },
    { id: 'c_demo_8', postId: 'p_demo_newbie', authorId: 'u_yunduo', content: '把运动服前一晚放在床头，第二天回家先换上，亲测有用！', createdAt: t - 2.8 * HOUR },
    { id: 'c_demo_9', postId: 'p_demo_stretch', authorId: 'u_yunduo', content: '已收藏！今晚写手记之前做一遍。', createdAt: t - 5.1 * HOUR },
    { id: 'c_demo_10', postId: 'p_demo_10k', authorId: 'u_amei', content: '恭喜完赛！最后两公里的自己一定很帅。', createdAt: t - 0.9 * DAY },
    { id: 'c_demo_11', postId: 'p_demo_walk', authorId: 'u_yunduo', content: '小糯米这身搭配好潮，表情还这么拽。', createdAt: t - 1.8 * DAY }
  ];

  posts.forEach(function (p) { users[p.authorId].postCount += 1; });
  // 初始的“已关注”关系与计数
  Object.keys(users).forEach(function (uid) {
    (users[uid].following || []).forEach(function (target) { if (users[target]) users[target].followerCount += 1; });
  });

  return {
    version: 1,
    seededAt: t,
    sessionUid: '',
    users: users,
    posts: posts,
    comments: comments,
    likes: {},       // { postId: [uid] } —— 本机账号的互动记录
    favorites: {},   // { postId: [uid] }
    follows: {}      // { uid: [targetUid] } —— 本机账号新增的关注
  };
}

function load() {
  if (db) return db;
  try {
    const raw = wx.getStorageSync(DB_KEY);
    if (raw && raw.users && Array.isArray(raw.posts)) {
      db = raw;
      return db;
    }
  } catch (e) {
    console.warn('[local-community] 读取失败，重新创建体验社区', e);
  }
  db = seedDb();
  save();
  return db;
}

function save() {
  try { wx.setStorageSync(DB_KEY, db); } catch (e) { console.warn('[local-community] 写入失败', e); }
}

function currentUid() { return load().sessionUid || ''; }
function currentUser() { return load().users[currentUid()] || null; }
function fail(message) { const e = new Error(message); e.isFriendly = true; throw e; }

function isFollowing(uid, targetUid) {
  const d = load();
  const u = d.users[uid];
  if (!u || !targetUid || uid === targetUid) return false;
  if ((u.following || []).indexOf(targetUid) !== -1) return true;
  return (d.follows[uid] || []).indexOf(targetUid) !== -1;
}

function commentCount(postId) {
  return load().comments.filter(function (c) { return c.postId === postId; }).length;
}

function decoratePost(p, uid) {
  const d = load();
  const viewer = uid || currentUid();
  const likedArr = d.likes[p.id] || [];
  const favArr = d.favorites[p.id] || [];
  return {
    id: p.id,
    authorId: p.authorId,
    author: publicUser(d.users[p.authorId]),
    topicId: p.topicId,
    content: p.content,
    images: (p.images || []).slice(),
    pet: p.pet ? Object.assign({}, p.pet) : null,
    workout: p.workout ? Object.assign({}, p.workout, { items: (p.workout.items || []).slice() }) : null,
    likeCount: p.likeCount || 0,
    favoriteCount: p.favoriteCount || 0,
    commentCount: commentCount(p.id),
    createdAt: p.createdAt,
    liked: !!viewer && likedArr.indexOf(viewer) !== -1,
    favorited: !!viewer && favArr.indexOf(viewer) !== -1,
    isFollowing: !!viewer && viewer !== p.authorId && isFollowing(viewer, p.authorId),
    isMine: !!viewer && viewer === p.authorId
  };
}

function score(p) {
  const hours = Math.max(0, (now() - p.createdAt) / HOUR);
  return ((p.likeCount || 0) * 3 + (p.favoriteCount || 0) * 2 + commentCount(p.id) * 5 + 4) / Math.pow(hours + 2, 0.36);
}

function listPosts(payload) {
  const d = load();
  const uid = currentUid();
  const tab = (payload && payload.tab) || 'recommend';
  const topicId = (payload && payload.topicId) || '';
  const authorId = (payload && payload.authorId) || '';
  const page = Math.max(0, Number(payload && payload.page) || 0);
  const pageSize = Math.min(30, Math.max(1, Number(payload && payload.pageSize) || 10));
  let list = d.posts.slice();

  if (tab === 'mine') list = list.filter(function (p) { return p.authorId === uid; });
  else if (tab === 'author') list = list.filter(function (p) { return p.authorId === authorId; });
  else if (tab === 'following') {
    const following = ((d.users[uid] && d.users[uid].following) || []).concat(d.follows[uid] || []);
    list = list.filter(function (p) { return following.indexOf(p.authorId) !== -1 && p.authorId !== uid; });
  } else if (tab === 'favorites') {
    list = list.filter(function (p) { return (d.favorites[p.id] || []).indexOf(uid) !== -1; });
  }
  if (topicId) list = list.filter(function (p) { return p.topicId === topicId; });

  if (tab === 'recommend' && !topicId && !authorId) list.sort(function (a, b) { return score(b) - score(a); });
  else list.sort(function (a, b) { return b.createdAt - a.createdAt; });

  const total = list.length;
  const start = page * pageSize;
  const items = list.slice(start, start + pageSize).map(function (p) { return decoratePost(p, uid); });
  return { items: items, page: page, hasMore: start + pageSize < total, total: total };
}

function getPost(postId) {
  const d = load();
  const p = d.posts.filter(function (x) { return x.id === postId; })[0];
  if (!p) fail('这条动态已经不见了');
  return decoratePost(p, currentUid());
}

function createPost(payload) {
  const d = load();
  const u = currentUser();
  if (!u) fail('请先登录账号');
  const content = String((payload && payload.content) || '').trim();
  if (!content) fail('写点训练心得或晒晒奶酥龙吧');
  if (content.length > CONFIG.POST_MAX) fail('正文最多 ' + CONFIG.POST_MAX + ' 字');
  const topicId = String((payload && payload.topicId) || '');
  if (!CONFIG.TOPICS.some(function (t) { return t.id === topicId; })) fail('请选择一个话题');
  const images = Array.isArray(payload.images) ? payload.images.filter(Boolean).slice(0, CONFIG.POST_IMAGE_MAX) : [];
  const pet = payload.pet && typeof payload.pet === 'object' ? payload.pet : null;
  const workout = payload.workout && typeof payload.workout === 'object' ? payload.workout : null;
  const post = {
    id: randomId('p'),
    authorId: u.uid,
    topicId: topicId,
    content: content,
    images: images,
    pet: pet,
    workout: workout,
    likeCount: 0,
    favoriteCount: 0,
    createdAt: now()
  };
  d.posts.unshift(post);
  u.postCount = (u.postCount || 0) + 1;
  save();
  return decoratePost(post, u.uid);
}

function deletePost(postId) {
  const d = load();
  const u = currentUser();
  const idx = d.posts.findIndex(function (p) { return p.id === postId; });
  if (idx < 0) fail('这条动态已经不见了');
  if (!u || d.posts[idx].authorId !== u.uid) fail('只能删除自己的动态');
  d.posts.splice(idx, 1);
  d.comments = d.comments.filter(function (c) { return c.postId !== postId; });
  delete d.likes[postId];
  delete d.favorites[postId];
  if (u.postCount > 0) u.postCount -= 1;
  save();
  return { ok: true, postId: postId };
}

function toggleLike(postId) {
  const d = load();
  const u = currentUser();
  if (!u) fail('请先登录账号');
  const p = d.posts.filter(function (x) { return x.id === postId; })[0];
  if (!p) fail('这条动态已经不见了');
  const arr = d.likes[postId] || (d.likes[postId] = []);
  const idx = arr.indexOf(u.uid);
  let liked;
  if (idx === -1) { arr.push(u.uid); p.likeCount = (p.likeCount || 0) + 1; liked = true; }
  else { arr.splice(idx, 1); p.likeCount = Math.max(0, (p.likeCount || 0) - 1); liked = false; }
  save();
  return { liked: liked, likeCount: p.likeCount };
}

function toggleFavorite(postId) {
  const d = load();
  const u = currentUser();
  if (!u) fail('请先登录账号');
  const p = d.posts.filter(function (x) { return x.id === postId; })[0];
  if (!p) fail('这条动态已经不见了');
  const arr = d.favorites[postId] || (d.favorites[postId] = []);
  const idx = arr.indexOf(u.uid);
  let favorited;
  if (idx === -1) { arr.push(u.uid); p.favoriteCount = (p.favoriteCount || 0) + 1; favorited = true; }
  else { arr.splice(idx, 1); p.favoriteCount = Math.max(0, (p.favoriteCount || 0) - 1); favorited = false; }
  save();
  return { favorited: favorited, favoriteCount: p.favoriteCount };
}

function toggleFollow(userId) {
  const d = load();
  const u = currentUser();
  if (!u) fail('请先登录账号');
  if (!userId) fail('用户不存在');
  if (userId === u.uid) fail('不能关注自己哦');
  const target = d.users[userId];
  if (!target) fail('用户不存在');
  const arr = d.follows[u.uid] || (d.follows[u.uid] = []);
  const following = isFollowing(u.uid, userId);
  if (following) {
    if (arr.indexOf(userId) !== -1) arr.splice(arr.indexOf(userId), 1);
    else if (Array.isArray(u.following)) u.following = u.following.filter(function (x) { return x !== userId; });
    target.followerCount = Math.max(0, (target.followerCount || 0) - 1);
    u.followingCount = Math.max(0, (u.followingCount || 0) - 1);
  } else {
    arr.push(userId);
    target.followerCount = (target.followerCount || 0) + 1;
    u.followingCount = (u.followingCount || 0) + 1;
  }
  save();
  return { following: !following, followerCount: target.followerCount };
}

function listComments(postId) {
  const d = load();
  const uid = currentUid();
  const p = d.posts.filter(function (x) { return x.id === postId; })[0];
  if (!p) fail('这条动态已经不见了');
  return d.comments
    .filter(function (c) { return c.postId === postId; })
    .sort(function (a, b) { return a.createdAt - b.createdAt; })
    .map(function (c) {
      return {
        id: c.id, postId: c.postId, content: c.content, createdAt: c.createdAt,
        authorId: c.authorId, author: publicUser(d.users[c.authorId]),
        isMine: !!uid && c.authorId === uid
      };
    });
}

function addComment(postId, text) {
  const d = load();
  const u = currentUser();
  if (!u) fail('请先登录账号');
  const content = String(text || '').trim();
  if (!content) fail('评论不能为空');
  if (content.length > CONFIG.COMMENT_MAX) fail('评论最多 ' + CONFIG.COMMENT_MAX + ' 字');
  const p = d.posts.filter(function (x) { return x.id === postId; })[0];
  if (!p) fail('这条动态已经不见了');
  const c = { id: randomId('c'), postId: postId, authorId: u.uid, content: content, createdAt: now() };
  d.comments.push(c);
  save();
  return { id: c.id, postId: c.postId, content: c.content, createdAt: c.createdAt, authorId: c.authorId, author: publicUser(u), isMine: true };
}

function deleteComment(commentId) {
  const d = load();
  const u = currentUser();
  if (!u) fail('请先登录账号');
  const c = d.comments.filter(function (x) { return x.id === commentId; })[0];
  if (!c) fail('这条评论已经不见了');
  if (c.authorId !== u.uid) fail('只能删除自己的评论');
  d.comments = d.comments.filter(function (x) { return x.id !== commentId; });
  save();
  return { ok: true, commentId: commentId, postId: c.postId };
}

function getProfile(uid) {
  const d = load();
  const viewer = currentUid();
  const target = uid || viewer;
  const u = d.users[target];
  if (!u) fail('用户不存在');
  const posts = d.posts.filter(function (p) { return p.authorId === target; });
  const likesReceived = posts.reduce(function (n, p) { return n + (p.likeCount || 0); }, 0);
  const user = publicUser(u);
  user.likesReceived = likesReceived;
  user.postCount = posts.length;
  return { user: user, isMine: target === viewer, isFollowing: !!viewer && viewer !== target && isFollowing(viewer, target) };
}

function login() {
  const d = load();
  let nextUid = d.sessionUid;
  if (!nextUid || !d.users[nextUid]) {
    nextUid = randomId('u_local');
    d.sessionUid = nextUid;
    d.users[nextUid] = {
      uid: nextUid, nickName: '新朋友', avatar: 'bear', goal: 'build_habit', bio: '',
      postCount: 0, followerCount: 0, followingCount: 0, following: [], createdAt: now()
    };
    save();
    return { user: publicUser(d.users[nextUid]), isNew: true };
  }
  const u = d.users[nextUid];
  return { user: publicUser(u), isNew: !u.nickName || u.nickName === '新朋友' };
}

function getCurrent() {
  const u = currentUser();
  if (!u) return null;
  return getProfile(u.uid).user;
}

function updateProfile(payload) {
  const d = load();
  const u = currentUser();
  if (!u) fail('请先登录账号');
  if (payload.nickName != null) {
    const nick = String(payload.nickName).trim().slice(0, 16);
    if (!nick) fail('昵称不能为空');
    u.nickName = nick;
  }
  if (payload.avatar && CONFIG.AVATARS.some(function (a) { return a.key === payload.avatar; })) u.avatar = payload.avatar;
  if (payload.goal && CONFIG.GOALS.some(function (g) { return g.key === payload.goal; })) u.goal = payload.goal;
  if (payload.bio != null) u.bio = String(payload.bio).trim().slice(0, 60);
  u.updatedAt = now();
  save();
  return getProfile(u.uid).user;
}

function saveImage(tempFilePath) {
  return new Promise(function (resolve) {
    if (!tempFilePath) { resolve(''); return; }
    try {
      const fs = wx.getFileSystemManager && wx.getFileSystemManager();
      if (fs && fs.saveFile) {
        fs.saveFile({
          tempFilePath: tempFilePath,
          success(res) { resolve(res.savedFilePath || tempFilePath); },
          fail() { resolve(tempFilePath); }
        });
      } else resolve(tempFilePath);
    } catch (e) { resolve(tempFilePath); }
  });
}

const ACTIONS = {
  login: login,
  logout: function () { return { ok: true }; },
  getCurrent: getCurrent,
  updateProfile: updateProfile,
  getProfile: function (p) { return getProfile(p.uid); },
  listPosts: listPosts,
  getPost: function (p) { return getPost(p.postId); },
  createPost: createPost,
  deletePost: function (p) { return deletePost(p.postId); },
  toggleLike: function (p) { return toggleLike(p.postId); },
  toggleFavorite: function (p) { return toggleFavorite(p.postId); },
  toggleFollow: function (p) { return toggleFollow(p.userId); },
  listComments: function (p) { return listComments(p.postId); },
  addComment: function (p) { return addComment(p.postId, p.content); },
  deleteComment: function (p) { return deleteComment(p.commentId); }
};

function call(action, payload) {
  const fn = ACTIONS[action];
  if (!fn) return Promise.reject(new Error('未知操作：' + action));
  return new Promise(function (resolve, reject) {
    try { resolve(fn(payload || {})); } catch (e) { reject(e); }
  });
}

module.exports = {
  call: call,
  saveImage: saveImage
};
