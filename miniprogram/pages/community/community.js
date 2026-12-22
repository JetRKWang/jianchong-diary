// pages/community/community.js —— 同好社区信息流
const backend = require('../../utils/backend.js');
const store = require('../../utils/store.js');
const view = require('../../utils/view.js');
const util = require('../../utils/util.js');
const CONFIG = require('../../utils/config.js');

const PAGE_SIZE = 8;
const TABS = [
  { key: 'recommend', label: '推荐' },
  { key: 'latest', label: '最新' },
  { key: 'following', label: '关注' }
];

Page({
  data: {
    tabs: TABS,
    activeTab: 'recommend',
    topics: CONFIG.TOPICS,
    activeTopicId: '',
    posts: [],
    total: 0,
    page: 0,
    hasMore: false,
    loading: true,
    loadingMore: false,
    error: '',
    isCloud: false
  },

  onLoad() {
    this._reqSeq = 0;
    this._likePending = {};
    this._favPending = {};
    this._followPending = {};
    if (typeof wx.showShareMenu === 'function') {
      wx.showShareMenu({ withShareTicket: false, menus: ['shareAppMessage', 'shareTimeline'] });
    }
  },

  onShow() {
    if (!store.state.user.logged) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    const tb = typeof this.getTabBar === 'function' && this.getTabBar();
    if (tb) tb.setData({ selected: 2 });
    this.setData({ isCloud: backend.isRemote() });
    this.reload();
  },

  onPullDownRefresh() {
    this.reload().then(function () { wx.stopPullDownRefresh(); });
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loadingMore && !this.data.loading) this.loadMore();
  },

  reload() {
    return this.fetchPosts(true);
  },

  onRetry() {
    this.reload();
  },

  fetchPosts(reset) {
    const that = this;
    const page = reset ? 0 : this.data.page + 1;
    const seq = ++this._reqSeq;
    this.setData({ loading: !!reset, loadingMore: !reset, error: reset ? '' : this.data.error });
    return backend.call('listPosts', {
      tab: this.data.activeTab,
      topicId: this.data.activeTopicId,
      page: page,
      pageSize: PAGE_SIZE
    }).then(function (res) {
      if (seq !== that._reqSeq) return;
      const incoming = (res.items || []).map(function (p) { return view.decoratePost(p); });
      const posts = reset ? incoming : that.data.posts.concat(incoming);
      that.setData({
        posts: posts,
        page: res.page || page,
        hasMore: !!res.hasMore,
        total: res.total || posts.length,
        loading: false,
        loadingMore: false,
        error: ''
      });
    }).catch(function (err) {
      if (seq !== that._reqSeq) return;
      that.setData({ loading: false, loadingMore: false, error: (err && err.message) || '社区暂时加载失败' });
    });
  },

  loadMore() {
    return this.fetchPosts(false);
  },

  onLoadMore() {
    if (!this.data.hasMore || this.data.loadingMore) return;
    this.loadMore();
  },

  onTapTab(e) {
    const key = e.currentTarget.dataset.key;
    if (key === this.data.activeTab) return;
    util.haptic();
    this.setData({ activeTab: key, posts: [], total: 0, hasMore: false });
    this.reload();
  },

  onTapTopic(e) {
    const id = e.currentTarget.dataset.id || '';
    util.haptic();
    this.setData({ activeTopicId: id === this.data.activeTopicId ? '' : id, posts: [], total: 0, hasMore: false });
    this.reload();
  },

  onGuideline() {
    wx.showModal({
      title: '健宠社区公约',
      content: '友善交流，不评判身材，不嘲讽新手；不发布广告、引流或违规内容；分享训练经验时量力而行，身体不适请先咨询专业人士。',
      showCancel: false,
      confirmText: '一起遵守'
    });
  },

  onModeInfo() {
    if (this.data.isCloud) {
      wx.showModal({
        title: '云社区已连接',
        content: '你的动态、评论和互动会同步到云数据库，其他微信用户也能看到并参与交流。',
        showCancel: false
      });
    } else {
      wx.showModal({
        title: '当前是本机体验社区',
        content: '已有示例同好和动态，可以完整演示发帖、点赞、评论、收藏和关注；但数据只在这台手机上。要真正让多人互动，请在 config.js 填入云开发环境 ID 并部署 api 云函数，步骤见 README。',
        showCancel: false,
        confirmText: '我知道了'
      });
    }
  },

  onOpenPost(e) {
    const id = (e.detail && e.detail.id) || '';
    if (id) wx.navigateTo({ url: '/pages/post-detail/post-detail?id=' + id });
  },

  onCommentPost(e) {
    const post = e.detail && e.detail.post;
    if (post && post.id) wx.navigateTo({ url: '/pages/post-detail/post-detail?id=' + post.id + '&focus=comment' });
  },

  onAuthor(e) {
    const uid = e.detail && e.detail.uid;
    if (uid) wx.navigateTo({ url: '/pages/user/user?uid=' + uid });
  },

  patchPost(id, patch) {
    const posts = this.data.posts.map(function (p) {
      return p.id === id ? Object.assign({}, p, patch) : p;
    });
    this.setData({ posts: posts });
  },

  onLikePost(e) {
    const post = e.detail && e.detail.post;
    if (!post || this._likePending[post.id]) return;
    const that = this;
    this._likePending[post.id] = true;
    backend.call('toggleLike', { postId: post.id }).then(function (res) {
      that.patchPost(post.id, { liked: res.liked, likeCount: res.likeCount });
      util.haptic();
    }).catch(function (err) {
      util.toast((err && err.message) || '点赞失败');
    }).then(function () { that._likePending[post.id] = false; });
  },

  onFavoritePost(e) {
    const post = e.detail && e.detail.post;
    if (!post || this._favPending[post.id]) return;
    const that = this;
    this._favPending[post.id] = true;
    backend.call('toggleFavorite', { postId: post.id }).then(function (res) {
      that.patchPost(post.id, { favorited: res.favorited, favoriteCount: res.favoriteCount });
      util.haptic();
      util.toast(res.favorited ? '已收藏，可在「我的收藏」里找到' : '已取消收藏');
    }).catch(function (err) {
      util.toast((err && err.message) || '收藏失败');
    }).then(function () { that._favPending[post.id] = false; });
  },

  onFollowPost(e) {
    const d = e.detail || {};
    const userId = d.userId;
    if (!userId || this._followPending[userId]) return;
    const that = this;
    this._followPending[userId] = true;
    backend.call('toggleFollow', { userId: userId }).then(function (res) {
      util.toast(res.following ? '已关注，为 TA 的坚持加油' : '已取消关注');
      if (res.following) {
        that.setData({ posts: that.data.posts.map(function (p) {
          return p.authorId === userId ? Object.assign({}, p, { isFollowing: true }) : p;
        }) });
      } else if (that.data.activeTab === 'following') {
        that.reload();
      } else {
        that.setData({ posts: that.data.posts.map(function (p) {
          return p.authorId === userId ? Object.assign({}, p, { isFollowing: false }) : p;
        }) });
      }
    }).catch(function (err) {
      util.toast((err && err.message) || '操作失败');
    }).then(function () { that._followPending[userId] = false; });
  },

  goCreate() {
    wx.navigateTo({ url: '/pages/post-create/post-create' });
  },

  onShareAppMessage(res) {
    if (res && res.from === 'button') {
      const id = res.target && res.target.dataset && res.target.dataset.id;
      const post = (this.data.posts || []).filter(function (p) { return p.id === id; })[0];
      if (post) {
        return {
          title: (post.content || '来看看健宠社区的动态').slice(0, 42),
          path: '/pages/post-detail/post-detail?id=' + post.id
        };
      }
    }
    return { title: '健宠日记 · 一起练，一起晒奶酥龙', path: '/pages/community/community' };
  },

  onShareTimeline() {
    return { title: '健宠日记 · 同好社区', query: '' };
  }
});
