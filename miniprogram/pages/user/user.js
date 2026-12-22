// pages/user/user.js —— 同好主页
const backend = require('../../utils/backend.js');
const store = require('../../utils/store.js');
const view = require('../../utils/view.js');
const util = require('../../utils/util.js');
const game = require('../../utils/game.js');
const CONFIG = require('../../utils/config.js');

Page({
  data: {
    uid: '',
    profile: null,
    avatarMeta: { emoji: '🐻', bg: '#FFE2B8' },
    goalMeta: { icon: '🌱', label: '养成习惯' },
    posts: [],
    loading: true,
    error: '',
    followPending: false
  },

  onLoad(options) {
    this.uid = (options && options.uid) || '';
    this._likePending = {};
    this._favPending = {};
    this.setData({ uid: this.uid });
  },

  onShow() {
    if (!store.state.user.logged) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    if (this.uid) this.load();
  },

  onPullDownRefresh() {
    this.load().then(function () { wx.stopPullDownRefresh(); });
  },

  load() {
    const that = this;
    this.setData({ loading: true, error: '' });
    return Promise.all([
      backend.call('getProfile', { uid: this.uid }),
      backend.call('listPosts', { tab: 'author', authorId: this.uid, page: 0, pageSize: 30 })
    ]).then(function (res) {
      const p = res[0];
      const av = game.findAvatar(p.user.avatar);
      let goal = CONFIG.GOALS[0];
      CONFIG.GOALS.forEach(function (g) { if (g.key === p.user.goal) goal = g; });
      that.setData({
        profile: p, avatarMeta: av, goalMeta: goal,
        posts: (res[1].items || []).map(function (x) { return view.decoratePost(x); }),
        loading: false
      });
    }).catch(function (err) {
      that.setData({ loading: false, error: (err && err.message) || '加载失败' });
    });
  },

  onFollow() {
    const p = this.data.profile;
    if (!p || p.isMine || this.data.followPending) return;
    const that = this;
    this.setData({ followPending: true });
    backend.call('toggleFollow', { userId: p.user.uid }).then(function (res) {
      that.setData({
        profile: Object.assign({}, p, { isFollowing: res.following, user: Object.assign({}, p.user, { followerCount: res.followerCount }) }),
        followPending: false
      });
      util.toast(res.following ? '已关注，为 TA 的坚持加油' : '已取消关注');
    }).catch(function (err) {
      that.setData({ followPending: false });
      util.toast((err && err.message) || '操作失败');
    });
  },

  onEditSelf() {
    wx.switchTab({ url: '/pages/me/me' });
  },

  patchPost(id, patch) {
    this.setData({ posts: this.data.posts.map(function (p) { return p.id === id ? Object.assign({}, p, patch) : p; }) });
  },

  onOpenPost(e) {
    const id = e.detail && e.detail.id;
    if (id) wx.navigateTo({ url: '/pages/post-detail/post-detail?id=' + id });
  },

  onCommentPost(e) {
    const post = e.detail && e.detail.post;
    if (post) wx.navigateTo({ url: '/pages/post-detail/post-detail?id=' + post.id + '&focus=comment' });
  },

  onLikePost(e) {
    const post = e.detail && e.detail.post;
    if (!post || this._likePending[post.id]) return;
    const that = this;
    this._likePending[post.id] = true;
    backend.call('toggleLike', { postId: post.id }).then(function (res) {
      that.patchPost(post.id, { liked: res.liked, likeCount: res.likeCount });
      util.haptic();
    }).catch(function (err) { util.toast((err && err.message) || '点赞失败'); })
      .then(function () { that._likePending[post.id] = false; });
  },

  onFavoritePost(e) {
    const post = e.detail && e.detail.post;
    if (!post || this._favPending[post.id]) return;
    const that = this;
    this._favPending[post.id] = true;
    backend.call('toggleFavorite', { postId: post.id }).then(function (res) {
      that.patchPost(post.id, { favorited: res.favorited, favoriteCount: res.favoriteCount });
      util.haptic();
      util.toast(res.favorited ? '已收藏' : '已取消收藏');
    }).catch(function (err) { util.toast((err && err.message) || '收藏失败'); })
      .then(function () { that._favPending[post.id] = false; });
  },

  onShareAppMessage() {
    const u = this.data.profile && this.data.profile.user;
    return {
      title: u ? '来看看 ' + u.nickName + ' 的健宠主页' : '健宠日记 · 同好主页',
      path: '/pages/user/user?uid=' + this.uid
    };
  }
});
