// cloudfunctions/api/index.js —— 健宠日记 3.0 账号 / 社区统一云函数
// 部署：微信开发者工具 → 云开发 → 上传并部署（云端安装依赖）。所有写操作都从 WXContext 获取 openid。
const cloud = require('wx-server-sdk');
const crypto = require('crypto');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

const COL = {
  users: 'jc_users',
  posts: 'jc_posts',
  comments: 'jc_comments',
  likes: 'jc_likes',
  favorites: 'jc_favorites',
  follows: 'jc_follows'
};
const TOPIC_IDS = ['today_done', 'newbie', 'gym', 'running', 'eat_well', 'stretch', 'show_pet', 'pet_daily'];
const AVATAR_KEYS = ['bear', 'fox', 'rabbit', 'panda', 'cat', 'dog', 'frog', 'koala'];
const GOAL_KEYS = ['fat_loss', 'build_muscle', 'stay_fit', 'build_habit'];
const STAGE_KEYS = ['egg', 'baby', 'adult', 'advance', 'ultimate', 'legend'];
const EGG_IDS = ['egg_classic', 'egg_milk', 'egg_gold'];
const POST_MAX = 500, COMMENT_MAX = 200, IMAGE_MAX = 3;
const DAY_MS = 86400000;

function friendly(message) {
  const e = new Error(message);
  e.isFriendly = true;
  return e;
}
function now() { return Date.now(); }
function clampNum(v, min, max) {
  const n = Number(v);
  return isNaN(n) ? min : Math.max(min, Math.min(max, n));
}
function randomUid() { return 'u_' + crypto.randomBytes(8).toString('hex'); }

async function getDoc(col, id) {
  if (!id) return null;
  try {
    const res = await db.collection(col).doc(id).get();
    return res.data || null;
  } catch (e) {
    return null;
  }
}

function publicUser(u) {
  if (!u) return { uid: '', nickName: '已注销用户', avatar: 'bear', bio: '', goal: 'build_habit', postCount: 0, followerCount: 0, followingCount: 0, likesReceived: 0 };
  return {
    uid: u._id || u.uid,
    nickName: u.nickName || '微信用户',
    avatar: u.avatar || 'bear',
    bio: u.bio || '',
    goal: u.goal || 'build_habit',
    postCount: u.postCount || 0,
    followerCount: u.followerCount || 0,
    followingCount: u.followingCount || 0,
    likesReceived: u.likesReceived || 0,
    createdAt: u.createdAt || 0
  };
}

async function userByOpenid(openid) {
  if (!openid) return null;
  const res = await db.collection(COL.users).where({ openid: openid }).limit(1).get();
  return (res.data && res.data[0]) || null;
}

async function requireUser(openid) {
  const u = await userByOpenid(openid);
  if (!u) throw friendly('请先完成账号登录');
  return u;
}

async function getUserMap(ids) {
  const unique = Array.from(new Set((ids || []).filter(Boolean)));
  const map = {};
  if (!unique.length) return map;
  const res = await db.collection(COL.users).where({ _id: _.in(unique) }).limit(100).get();
  (res.data || []).forEach(function (u) { map[u._id] = u; });
  return map;
}

async function existingRelationIds(col, ids) {
  if (!ids.length) return new Set();
  const res = await db.collection(col).where({ _id: _.in(ids) }).limit(100).get();
  return new Set((res.data || []).map(function (x) { return x._id; }));
}

async function enrichPosts(posts, viewerUid) {
  if (!posts.length) return [];
  const authorMap = await getUserMap(posts.map(function (p) { return p.authorId; }));
  const postIds = posts.map(function (p) { return p._id; });
  const authorIds = Array.from(new Set(posts.map(function (p) { return p.authorId; }).filter(function (id) { return id && id !== viewerUid; })));
  const likedIds = await existingRelationIds(COL.likes, postIds.map(function (id) { return id + '_' + viewerUid; }));
  const favIds = await existingRelationIds(COL.favorites, postIds.map(function (id) { return id + '_' + viewerUid; }));
  const followIds = await existingRelationIds(COL.follows, authorIds.map(function (id) { return viewerUid + '_' + id; }));
  return posts.map(function (p) {
    return {
      id: p._id,
      authorId: p.authorId,
      author: publicUser(authorMap[p.authorId]),
      topicId: p.topicId,
      content: p.content || '',
      images: Array.isArray(p.images) ? p.images.slice(0, IMAGE_MAX) : [],
      pet: p.pet || null,
      workout: p.workout || null,
      likeCount: p.likeCount || 0,
      favoriteCount: p.favoriteCount || 0,
      commentCount: p.commentCount || 0,
      createdAt: Number(p.createdAt) || 0,
      liked: likedIds.has(p._id + '_' + viewerUid),
      favorited: favIds.has(p._id + '_' + viewerUid),
      isFollowing: p.authorId !== viewerUid && followIds.has(viewerUid + '_' + p.authorId),
      isMine: p.authorId === viewerUid
    };
  });
}

function hotScore(p) {
  const hours = Math.max(0, (now() - Number(p.createdAt)) / 3600000);
  return ((p.likeCount || 0) * 3 + (p.favoriteCount || 0) * 2 + (p.commentCount || 0) * 5 + 4) / Math.pow(hours + 2, 0.36);
}

/* ============================== 账号 ============================== */

async function login(payload, openid) {
  if (!openid) throw friendly('无法获取微信身份，请在微信中打开');
  let user = await userByOpenid(openid);
  let isNew = false;
  if (!user) {
    const uid = randomUid();
    const nowMs = now();
    await db.collection(COL.users).doc(uid).set({
      data: {
        openid: openid,
        nickName: '新朋友',
        avatar: 'bear',
        goal: 'build_habit',
        bio: '',
        postCount: 0, followerCount: 0, followingCount: 0, likesReceived: 0,
        createdAt: nowMs, updatedAt: nowMs
      }
    });
    user = await getDoc(COL.users, uid);
    isNew = true;
  }
  return { user: publicUser(user), isNew: isNew };
}

async function getProfile(payload, openid) {
  const me = await requireUser(openid);
  const targetUid = (payload && payload.uid) || me._id;
  const target = await getDoc(COL.users, targetUid);
  if (!target) throw friendly('用户不存在');
  const follow = targetUid === me._id ? null : await getDoc(COL.follows, me._id + '_' + targetUid);
  return { user: publicUser(target), isMine: targetUid === me._id, isFollowing: !!follow };
}

async function updateProfile(payload, openid) {
  const me = await requireUser(openid);
  const patch = {};
  if (payload.nickName != null) {
    const nick = String(payload.nickName).trim().slice(0, 16);
    if (!nick) throw friendly('昵称不能为空');
    patch.nickName = nick;
  }
  if (payload.avatar != null) {
    if (AVATAR_KEYS.indexOf(payload.avatar) === -1) throw friendly('请选择可用的头像');
    patch.avatar = payload.avatar;
  }
  if (payload.goal != null) {
    if (GOAL_KEYS.indexOf(payload.goal) === -1) throw friendly('请选择运动目标');
    patch.goal = payload.goal;
  }
  if (payload.bio != null) patch.bio = String(payload.bio).trim().slice(0, 60);
  patch.updatedAt = now();
  await db.collection(COL.users).doc(me._id).update({ data: patch });
  const res = await getProfile({}, openid);
  return res.user;
}

/* ============================== 帖子 ============================== */

async function listPosts(payload, openid) {
  const me = await requireUser(openid);
  const tab = (payload && payload.tab) || 'recommend';
  const topicId = (payload && payload.topicId) || '';
  const authorId = (payload && payload.authorId) || '';
  const page = Math.max(0, Number(payload && payload.page) || 0);
  const pageSize = Math.min(30, Math.max(1, Number(payload && payload.pageSize) || 10));

  let relationIds = null;
  if (tab === 'following') {
    const rel = await db.collection(COL.follows).where({ followerId: me._id }).limit(100).get();
    relationIds = (rel.data || []).map(function (x) { return x.followeeId; });
    if (!relationIds.length) return { items: [], page: page, hasMore: false, total: 0 };
  } else if (tab === 'favorites') {
    const rel = await db.collection(COL.favorites).where({ userId: me._id }).limit(100).get();
    relationIds = (rel.data || []).map(function (x) { return x.postId; });
    if (!relationIds.length) return { items: [], page: page, hasMore: false, total: 0 };
  }

  let query = db.collection(COL.posts);
  if (tab === 'mine') query = query.where({ authorId: me._id });
  else if (tab === 'author') query = query.where({ authorId: authorId });
  else if (tab === 'following') query = query.where({ authorId: _.in(relationIds) });
  else if (tab === 'favorites') query = query.where({ _id: _.in(relationIds) });
  if (topicId) query = query.where({ topicId: topicId });
  const res = await query.limit(100).get();
  let list = res.data || [];
  if (tab === 'recommend' && !topicId && !authorId) list.sort(function (a, b) { return hotScore(b) - hotScore(a); });
  else list.sort(function (a, b) { return (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0); });

  const total = list.length;
  const start = page * pageSize;
  const slice = list.slice(start, start + pageSize);
  const items = await enrichPosts(slice, me._id);
  return { items: items, page: page, hasMore: start + pageSize < total, total: total };
}

function sanitizePet(p) {
  if (!p || typeof p !== 'object') return null;
  const str = function (v, n) { return String(v == null ? '' : v).slice(0, n || 32); };
  return {
    name: str(p.name, 12),
    stageKey: STAGE_KEYS.indexOf(p.stageKey) !== -1 ? p.stageKey : 'egg',
    level: clampNum(p.level, 1, 99),
    mood: clampNum(p.mood, 0, 100),
    eggId: EGG_IDS.indexOf(p.eggId) !== -1 ? p.eggId : 'egg_classic',
    hat: str(p.hat), coat: str(p.coat), shoes: str(p.shoes), accessory: str(p.accessory)
  };
}

function sanitizeWorkout(w) {
  if (!w || typeof w !== 'object') return null;
  const items = Array.isArray(w.items) ? w.items.slice(0, 4).map(function (x) { return String(x || '').slice(0, 40); }).filter(Boolean) : [];
  return {
    title: String(w.title || '今日训练').slice(0, 20),
    doneCount: clampNum(w.doneCount, 0, 99),
    totalCount: clampNum(w.totalCount, 0, 99),
    minutes: clampNum(w.minutes, 0, 1440),
    items: items,
    date: String(w.date || '').slice(0, 10)
  };
}

async function createPost(payload, openid) {
  const me = await requireUser(openid);
  const content = String((payload && payload.content) || '').trim();
  if (!content) throw friendly('写点训练心得或晒晒奶酥龙吧');
  if (content.length > POST_MAX) throw friendly('正文最多 ' + POST_MAX + ' 字');
  const topicId = String((payload && payload.topicId) || '');
  if (TOPIC_IDS.indexOf(topicId) === -1) throw friendly('请选择一个话题');
  const images = Array.isArray(payload.images)
    ? payload.images.filter(function (x) { return typeof x === 'string' && x.length > 0 && x.length < 600; }).slice(0, IMAGE_MAX)
    : [];
  // 简单的防刷：同账号 10 秒内最多发 1 条
  const recent = await db.collection(COL.posts).where({ authorId: me._id }).limit(100).get();
  const last = (recent.data || []).reduce(function (m, p) { return Math.max(m, Number(p.createdAt) || 0); }, 0);
  if (now() - last < 10000) throw friendly('刚刚已经发布过啦，休息一下再分享');
  const data = {
    authorId: me._id,
    topicId: topicId,
    content: content,
    images: images,
    pet: sanitizePet(payload.pet),
    workout: sanitizeWorkout(payload.workout),
    likeCount: 0, favoriteCount: 0, commentCount: 0,
    createdAt: now()
  };
  const added = await db.collection(COL.posts).add({ data: data });
  await db.collection(COL.users).doc(me._id).update({ data: { postCount: _.inc(1) } });
  const post = await getDoc(COL.posts, added._id);
  const enriched = await enrichPosts([post], me._id);
  return enriched[0];
}

async function deletePost(payload, openid) {
  const me = await requireUser(openid);
  const postId = String((payload && payload.postId) || '');
  const post = await getDoc(COL.posts, postId);
  if (!post) throw friendly('这条动态已经不见了');
  if (post.authorId !== me._id) throw friendly('只能删除自己的动态');
  await db.collection(COL.comments).where({ postId: postId }).remove();
  await db.collection(COL.likes).where({ postId: postId }).remove();
  await db.collection(COL.favorites).where({ postId: postId }).remove();
  await db.collection(COL.posts).doc(postId).remove();
  await db.collection(COL.users).doc(me._id).update({ data: { postCount: _.inc(-1) } });
  return { ok: true, postId: postId };
}

async function getPost(payload, openid) {
  const me = await requireUser(openid);
  const postId = String((payload && payload.postId) || '');
  const post = await getDoc(COL.posts, postId);
  if (!post) throw friendly('这条动态已经不见了');
  const enriched = await enrichPosts([post], me._id);
  return enriched[0];
}

/* ============================== 互动 ============================== */

async function toggleLike(payload, openid) {
  const me = await requireUser(openid);
  const postId = String((payload && payload.postId) || '');
  const post = await getDoc(COL.posts, postId);
  if (!post) throw friendly('这条动态已经不见了');
  const likeId = postId + '_' + me._id;
  const existing = await getDoc(COL.likes, likeId);
  let liked;
  if (existing) {
    await db.collection(COL.likes).doc(likeId).remove();
    await db.collection(COL.posts).doc(postId).update({ data: { likeCount: _.inc(-1) } });
    await db.collection(COL.users).doc(post.authorId).update({ data: { likesReceived: _.inc(-1) } });
    liked = false;
  } else {
    await db.collection(COL.likes).doc(likeId).set({ data: { postId: postId, userId: me._id, createdAt: now() } });
    await db.collection(COL.posts).doc(postId).update({ data: { likeCount: _.inc(1) } });
    await db.collection(COL.users).doc(post.authorId).update({ data: { likesReceived: _.inc(1) } });
    liked = true;
  }
  const fresh = await getDoc(COL.posts, postId);
  return { liked: liked, likeCount: Math.max(0, Number(fresh && fresh.likeCount) || 0) };
}

async function toggleFavorite(payload, openid) {
  const me = await requireUser(openid);
  const postId = String((payload && payload.postId) || '');
  const post = await getDoc(COL.posts, postId);
  if (!post) throw friendly('这条动态已经不见了');
  const favId = postId + '_' + me._id;
  const existing = await getDoc(COL.favorites, favId);
  let favorited;
  if (existing) {
    await db.collection(COL.favorites).doc(favId).remove();
    await db.collection(COL.posts).doc(postId).update({ data: { favoriteCount: _.inc(-1) } });
    favorited = false;
  } else {
    await db.collection(COL.favorites).doc(favId).set({ data: { postId: postId, userId: me._id, createdAt: now() } });
    await db.collection(COL.posts).doc(postId).update({ data: { favoriteCount: _.inc(1) } });
    favorited = true;
  }
  const fresh = await getDoc(COL.posts, postId);
  return { favorited: favorited, favoriteCount: Math.max(0, Number(fresh && fresh.favoriteCount) || 0) };
}

async function toggleFollow(payload, openid) {
  const me = await requireUser(openid);
  const targetUid = String((payload && payload.userId) || '');
  if (!targetUid) throw friendly('用户不存在');
  if (targetUid === me._id) throw friendly('不能关注自己哦');
  const target = await getDoc(COL.users, targetUid);
  if (!target) throw friendly('用户不存在');
  const followId = me._id + '_' + targetUid;
  const existing = await getDoc(COL.follows, followId);
  let following;
  if (existing) {
    await db.collection(COL.follows).doc(followId).remove();
    await db.collection(COL.users).doc(targetUid).update({ data: { followerCount: _.inc(-1) } });
    await db.collection(COL.users).doc(me._id).update({ data: { followingCount: _.inc(-1) } });
    following = false;
  } else {
    await db.collection(COL.follows).doc(followId).set({ data: { followerId: me._id, followeeId: targetUid, createdAt: now() } });
    await db.collection(COL.users).doc(targetUid).update({ data: { followerCount: _.inc(1) } });
    await db.collection(COL.users).doc(me._id).update({ data: { followingCount: _.inc(1) } });
    following = true;
  }
  const fresh = await getDoc(COL.users, targetUid);
  return { following: following, followerCount: Math.max(0, Number(fresh && fresh.followerCount) || 0) };
}

async function commentList(payload, openid) {
  const me = await requireUser(openid);
  const postId = String((payload && payload.postId) || '');
  const post = await getDoc(COL.posts, postId);
  if (!post) throw friendly('这条动态已经不见了');
  const res = await db.collection(COL.comments).where({ postId: postId }).limit(100).get();
  const rows = (res.data || []).sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
  const userMap = await getUserMap(rows.map(function (c) { return c.authorId; }));
  return rows.map(function (c) {
    return {
      id: c._id, postId: c.postId, content: c.content, createdAt: c.createdAt || 0,
      authorId: c.authorId, author: publicUser(userMap[c.authorId]),
      isMine: c.authorId === me._id
    };
  });
}

async function addComment(payload, openid) {
  const me = await requireUser(openid);
  const postId = String((payload && payload.postId) || '');
  const post = await getDoc(COL.posts, postId);
  if (!post) throw friendly('这条动态已经不见了');
  const content = String((payload && payload.content) || '').trim();
  if (!content) throw friendly('评论不能为空');
  if (content.length > COMMENT_MAX) throw friendly('评论最多 ' + COMMENT_MAX + ' 字');
  const data = { postId: postId, authorId: me._id, content: content, createdAt: now() };
  const added = await db.collection(COL.comments).add({ data: data });
  await db.collection(COL.posts).doc(postId).update({ data: { commentCount: _.inc(1) } });
  return { id: added._id, postId: postId, content: content, createdAt: data.createdAt, authorId: me._id, author: publicUser(me), isMine: true };
}

async function deleteComment(payload, openid) {
  const me = await requireUser(openid);
  const commentId = String((payload && payload.commentId) || '');
  const c = await getDoc(COL.comments, commentId);
  if (!c) throw friendly('这条评论已经不见了');
  if (c.authorId !== me._id) throw friendly('只能删除自己的评论');
  await db.collection(COL.comments).doc(commentId).remove();
  await db.collection(COL.posts).doc(c.postId).update({ data: { commentCount: _.inc(-1) } });
  return { ok: true, commentId: commentId, postId: c.postId };
}

const ACTIONS = {
  login: login,
  getProfile: getProfile,
  updateProfile: updateProfile,
  listPosts: listPosts,
  getPost: getPost,
  createPost: createPost,
  deletePost: deletePost,
  toggleLike: toggleLike,
  toggleFavorite: toggleFavorite,
  toggleFollow: toggleFollow,
  listComments: commentList,
  addComment: addComment,
  deleteComment: deleteComment
};

exports.main = async function (event) {
  event = event || {};
  const fn = ACTIONS[event.action];
  if (!fn) return { ok: false, error: '未知操作', code: 'UNKNOWN_ACTION' };
  const wxContext = cloud.getWXContext() || {};
  try {
    const data = await fn(event, wxContext.OPENID || '');
    return { ok: true, data: data };
  } catch (e) {
    console.error('[api] action failed:', event.action, e);
    return { ok: false, error: e && e.isFriendly ? e.message : '服务开小差了，请稍后再试', code: e && e.code ? e.code : 'INTERNAL' };
  }
};

// 供本地测试用：不参与云端运行
exports._private = { TOPIC_IDS, AVATAR_KEYS, GOAL_KEYS, STAGE_KEYS, EGG_IDS, sanitizePet, sanitizeWorkout, publicUser, hotScore };
