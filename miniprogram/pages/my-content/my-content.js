// pages/my-content/my-content.js —— 我的动态 / 我的收藏
const backend = require('../../utils/backend.js');
const store = require('../../utils/store.js');
const view = require('../../utils/view.js');
const util = require('../../utils/util.js');

Page({
  data: {
    activeTab: 'posts',
    posts: [],
    total: 0,
    loading: true,
    error: ''
  },

  onLoad(options) {
    this._likePending = {};
    this._favPending = {};
    this._followPending = {};
    this.setData({ activeTab: (options && options.tab === 'favorites') ? 'favorites' : 'posts' });
  },

  onShow() {
    if (!store.state.user.logged) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    this.load();
  },

  onPullDownRefresh() {
    this.load().then(function () { wx.stopPullDownRefresh(); });
  },

  load() {
    const that = this;
    this.setData({ loading: true, error: '' });
    return backend.call('listPosts', {
      tab: this.data.activeTab === 'posts' ? 'mine' : 'favorites',
      page: 0, pageSize: 50
    }).then(function (res) {
      that.setData({
        posts: (res.items || []).map(function (p) { return view.decoratePost(p); }),
        total: res.total || 0, loading: false
      });
    }).catch(function (err) {
      that.setData({ loading: false, error: (err && err.message) || '加载失败' });
    });
  },

  onTapTab(e) {
    const key = e.currentTarget.dataset.key;
    if (key === this.data.activeTab) return;
    util.haptic();
    this.setData({ activeTab: key, posts: [], total: 0 });
    this.load();
  },

  patchPost(id, patch, removeIfUnfavorited) {
    let posts = this.data.posts.map(function (p) { return p.id === id ? Object.assign({}, p, patch) : p; });
    if (removeIfUnfavorited) posts = posts.filter(function (p) { return p.id !== id; });
    this.setData({ posts: posts, total: Math.max(0, (this.data.total || 0) - (removeIfUnfavorited ? 1 : 0)) });
  },

  onOpenPost(e) {
    const id = e.detail && e.detail.id;
    if (id) wx.navigateTo({ url: '/pages/post-detail/post-detail?id=' + id });
  },

  onAuthor(e) {
    const uid = e.detail && e.detail.uid;
    if (uid) wx.navigateTo({ url: '/pages/user/user?uid=' + uid });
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
      const remove = that.data.activeTab === 'favorites' && !res.favorited;
      that.patchPost(post.id, { favorited: res.favorited, favoriteCount: res.favoriteCount }, remove);
      util.haptic();
      util.toast(res.favorited ? '已收藏' : '已取消收藏');
    }).catch(function (err) { util.toast((err && err.message) || '收藏失败'); })
      .then(function () { that._favPending[post.id] = false; });
  },

  onFollowPost(e) {
    const d = e.detail || {};
    if (!d.userId || this._followPending[d.userId]) return;
    const that = this;
    this._followPending[d.userId] = true;
    backend.call('toggleFollow', { userId: d.userId }).then(function (res) {
      that.setData({ posts: that.data.posts.map(function (p) {
        return p.authorId === d.userId ? Object.assign({}, p, { isFollowing: res.following }) : p;
      }) });
      util.toast(res.following ? '已关注' : '已取消关注');
    }).catch(function (err) { util.toast((err && err.message) || '操作失败'); })
      .then(function () { that._followPending[d.userId] = false; });
  },

  goCreate() { wx.navigateTo({ url: '/pages/post-create/post-create' }); },
  goCommunity() { wx.switchTab({ url: '/pages/community/community' }); },

  onShareAppMessage() {
    return { title: '健宠日记 · 一起练，一起晒', path: '/pages/community/community' };
  }
});
