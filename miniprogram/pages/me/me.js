// pages/me/me.js —— 我的主页 / 账号中心
const backend = require('../../utils/backend.js');
const store = require('../../utils/store.js');
const view = require('../../utils/view.js');
const util = require('../../utils/util.js');
const game = require('../../utils/game.js');
const CONFIG = require('../../utils/config.js');

Page({
  data: {
    vm: null,
    user: null,
    avatarMeta: { emoji: '🐻', bg: '#FFE2B8', name: '能量小熊' },
    goalMeta: { icon: '🌱', label: '养成习惯' },
    latestPosts: [],
    isCloud: false,
    loading: true,
    error: ''
  },

  onShow() {
    if (!store.state.user.logged) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    const tb = typeof this.getTabBar === 'function' && this.getTabBar();
    if (tb) tb.setData({ selected: 4 });
    this.setData({ vm: view.build(store.state), isCloud: backend.isRemote() });
    this.load();
  },

  onPullDownRefresh() {
    this.load().then(function () { wx.stopPullDownRefresh(); });
  },

  load() {
    const that = this;
    const localUser = store.state.user || {};
    const localFallback = {
      uid: localUser.uid || '',
      nickName: localUser.nickName || '训练家',
      avatar: localUser.avatar || 'bear',
      bio: localUser.bio || '',
      goal: localUser.goal || 'build_habit',
      postCount: 0, likesReceived: 0, followingCount: 0, followerCount: 0
    };
    this.applyUser(this.data.user || localFallback);
    this.setData({ loading: true, error: '' });
    return Promise.all([
      backend.call('getProfile', { uid: localUser.uid || '' }),
      backend.call('listPosts', { tab: 'mine', page: 0, pageSize: 2 })
    ]).then(function (res) {
      const p = res[0];
      const posts = (res[1].items || []).map(function (x) { return view.decoratePost(x); });
      that.applyUser(p.user);
      that.setData({ latestPosts: posts, loading: false });
    }).catch(function (err) {
      that.setData({ loading: false, error: (err && err.message) || '账号信息加载失败' });
    });
  },

  applyUser(user) {
    if (!user) return;
    const av = game.findAvatar(user.avatar);
    let goal = CONFIG.GOALS[0];
    CONFIG.GOALS.forEach(function (g) { if (g.key === user.goal) goal = g; });
    this.setData({ user: user, avatarMeta: av, goalMeta: goal });
  },

  onEditProfile() { wx.navigateTo({ url: '/pages/profile-edit/profile-edit' }); },
  onMyPosts() { wx.navigateTo({ url: '/pages/my-content/my-content?tab=posts' }); },
  onFavorites() { wx.navigateTo({ url: '/pages/my-content/my-content?tab=favorites' }); },
  goJournal() { wx.navigateTo({ url: '/pages/journal/journal' }); },
  goAchievement() { wx.navigateTo({ url: '/pages/achievement/achievement' }); },
  goShop() { wx.navigateTo({ url: '/pages/shop/shop' }); },
  goStats() { wx.navigateTo({ url: '/pages/stats/stats' }); },
  goCreate() { wx.navigateTo({ url: '/pages/post-create/post-create' }); },

  onAccountHelp() {
    if (this.data.isCloud) {
      wx.showModal({
        title: '云账号已连接',
        content: '当前账号通过微信 openid 识别，昵称、简介、发帖、评论、关注等会同步到云开发数据库；宠物成长进度仍保存在本机。',
        showCancel: false
      });
    } else {
      wx.showModal({
        title: '当前是本机账号',
        content: '没有配置云开发环境时，账号资料和社区数据只保存在这台手机上，用于完整体验全部流程。配置 CLOUD.envId 并部署 api 云函数后，即可让不同微信用户互相看到动态、评论和关注。',
        showCancel: false,
        confirmText: '我知道了'
      });
    }
  },

  onLogout() {
    const that = this;
    wx.showModal({
      title: '退出当前账号？',
      content: '本机的宠物成长和手记会保留，下次用同一微信登录还能继续。',
      confirmText: '退出',
      confirmColor: '#D64F35',
      success(res) {
        if (!res.confirm) return;
        backend.call('logout', {}).catch(function () {}).then(function () {
          store.logout();
          util.toast('已退出登录');
          setTimeout(function () { wx.reLaunch({ url: '/pages/login/login' }); }, 350);
        });
      }
    });
  },

  patchPost(id, patch) {
    this.setData({ latestPosts: this.data.latestPosts.map(function (p) { return p.id === id ? Object.assign({}, p, patch) : p; }) });
  },

  onLikePost(e) {
    const post = e.detail && e.detail.post;
    if (!post) return;
    const that = this;
    backend.call('toggleLike', { postId: post.id }).then(function (res) {
      that.patchPost(post.id, { liked: res.liked, likeCount: res.likeCount });
      util.haptic();
    }).catch(function (err) { util.toast((err && err.message) || '点赞失败'); });
  },

  onFavoritePost(e) {
    const post = e.detail && e.detail.post;
    if (!post) return;
    const that = this;
    backend.call('toggleFavorite', { postId: post.id }).then(function (res) {
      that.patchPost(post.id, { favorited: res.favorited, favoriteCount: res.favoriteCount });
      util.haptic();
      util.toast(res.favorited ? '已收藏' : '已取消收藏');
    }).catch(function (err) { util.toast((err && err.message) || '收藏失败'); });
  },

  onOpenPost(e) {
    const id = e.detail && e.detail.id;
    if (id) wx.navigateTo({ url: '/pages/post-detail/post-detail?id=' + id });
  },

  onShareAppMessage() {
    return { title: '来健宠日记找我，一起打卡养奶酥龙', path: '/pages/login/login' };
  }
});
