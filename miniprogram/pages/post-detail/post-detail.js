// pages/post-detail/post-detail.js —— 动态详情 + 评论交流
const backend = require('../../utils/backend.js');
const store = require('../../utils/store.js');
const view = require('../../utils/view.js');
const util = require('../../utils/util.js');
const CONFIG = require('../../utils/config.js');

Page({
  data: {
    post: null,
    comments: [],
    loading: true,
    error: '',
    input: '',
    inputFocus: false,
    replyTo: '',
    sending: false,
    isCloud: false
  },

  onLoad(options) {
    this.postId = (options && options.id) || '';
    this._focusComment = !!(options && options.focus === 'comment');
    this._likePending = false;
    this._favPending = false;
    this._followPending = false;
    this._loadedOnce = false;
    this.setData({ isCloud: backend.isRemote() });
    if (!this.postId) {
      this.setData({ loading: false, error: '动态不存在' });
      return;
    }
    this.load();
  },

  onShow() {
    if (this._loadedOnce && this.postId) this.refreshPost();
  },

  load() {
    const that = this;
    this.setData({ loading: true, error: '' });
    Promise.all([
      backend.call('getPost', { postId: this.postId }),
      backend.call('listComments', { postId: this.postId })
    ]).then(function (res) {
      that._loadedOnce = true;
      that.setData({
        post: view.decoratePost(res[0]),
        comments: (res[1] || []).map(function (c) { return view.decorateComment(c); }),
        loading: false,
        error: ''
      });
      if (that._focusComment) {
        that._focusComment = false;
        setTimeout(function () { that.setData({ inputFocus: true }); }, 350);
      }
    }).catch(function (err) {
      that.setData({ loading: false, error: (err && err.message) || '加载失败' });
    });
  },

  refreshPost() {
    const that = this;
    backend.call('getPost', { postId: this.postId }).then(function (p) {
      that.setData({ post: view.decoratePost(p) });
    }).catch(function () {});
  },

  onRetry() { this.load(); },

  patchPost(patch) {
    this.setData({ post: Object.assign({}, this.data.post || {}, patch) });
  },

  onLikePost() {
    if (this._likePending) return;
    const that = this;
    this._likePending = true;
    backend.call('toggleLike', { postId: this.postId }).then(function (res) {
      that.patchPost({ liked: res.liked, likeCount: res.likeCount });
      util.haptic();
    }).catch(function (err) { util.toast((err && err.message) || '点赞失败'); })
      .then(function () { that._likePending = false; });
  },

  onFavoritePost() {
    if (this._favPending) return;
    const that = this;
    this._favPending = true;
    backend.call('toggleFavorite', { postId: this.postId }).then(function (res) {
      that.patchPost({ favorited: res.favorited, favoriteCount: res.favoriteCount });
      util.haptic();
      util.toast(res.favorited ? '已收藏' : '已取消收藏');
    }).catch(function (err) { util.toast((err && err.message) || '收藏失败'); })
      .then(function () { that._favPending = false; });
  },

  onFollowPost() {
    const post = this.data.post;
    if (!post || this._followPending) return;
    const that = this;
    this._followPending = true;
    backend.call('toggleFollow', { userId: post.authorId }).then(function (res) {
      that.patchPost({ isFollowing: res.following });
      util.toast(res.following ? '已关注，为 TA 的坚持加油' : '已取消关注');
    }).catch(function (err) { util.toast((err && err.message) || '操作失败'); })
      .then(function () { that._followPending = false; });
  },

  onAuthor(e) {
    const uid = e.detail && e.detail.uid;
    if (uid) wx.navigateTo({ url: '/pages/user/user?uid=' + uid });
  },

  onAuthorFromComment(e) {
    const uid = e.currentTarget.dataset.uid;
    if (uid) wx.navigateTo({ url: '/pages/user/user?uid=' + uid });
  },

  onFocusComment() {
    this.setData({ inputFocus: true, replyTo: '' });
  },

  onReply(e) {
    const name = e.currentTarget.dataset.name || '';
    this.setData({ inputFocus: true, replyTo: name });
  },

  onInput(e) {
    this.setData({ input: e.detail.value || '' });
  },

  onSend() {
    if (this.data.sending) return;
    const text = (this.data.input || '').trim();
    if (!text) { util.toast('评论不能为空'); return; }
    const that = this;
    this.setData({ sending: true });
    backend.call('addComment', { postId: this.postId, content: text }).then(function (c) {
      const decorated = view.decorateComment(c);
      const post = that.data.post || {};
      that.setData({
        comments: that.data.comments.concat([decorated]),
        input: '', replyTo: '', sending: false, inputFocus: false,
        post: Object.assign({}, post, { commentCount: (post.commentCount || 0) + 1 })
      });
      util.haptic();
      util.toast('评论已发布');
    }).catch(function (err) {
      that.setData({ sending: false });
      util.toast((err && err.message) || '评论失败，请稍后再试');
    });
  },

  onDeleteComment(e) {
    const id = e.currentTarget.dataset.id;
    const that = this;
    wx.showModal({
      title: '删除这条评论？',
      content: '删除后无法恢复。',
      confirmText: '删除',
      confirmColor: '#D64F35',
      success(res) {
        if (!res.confirm) return;
        backend.call('deleteComment', { commentId: id }).then(function () {
          const post = that.data.post || {};
          that.setData({
            comments: that.data.comments.filter(function (c) { return c.id !== id; }),
            post: Object.assign({}, post, { commentCount: Math.max(0, (post.commentCount || 1) - 1) })
          });
          util.toast('评论已删除');
        }).catch(function (err) { util.toast((err && err.message) || '删除失败'); });
      }
    });
  },

  onDeletePost() {
    const that = this;
    wx.showModal({
      title: '删除这条动态？',
      content: '动态下的评论、点赞和收藏也会一起删除，且无法恢复。',
      confirmText: '删除',
      confirmColor: '#D64F35',
      success(res) {
        if (!res.confirm) return;
        backend.call('deletePost', { postId: that.postId }).then(function () {
          util.toast('动态已删除');
          setTimeout(function () { wx.navigateBack({ delta: 1 }); }, 500);
        }).catch(function (err) { util.toast((err && err.message) || '删除失败'); });
      }
    });
  },

  onPreviewPostImage(e) {
    const current = e.currentTarget.dataset.current;
    const urls = (this.data.post && this.data.post.images) || [];
    if (current && urls.length) wx.previewImage({ current: current, urls: urls });
  },

  onShareAppMessage() {
    const post = this.data.post || {};
    return {
      title: (post.content || '来看看健宠社区的动态').slice(0, 44),
      path: '/pages/post-detail/post-detail?id=' + this.postId
    };
  },

  onShareTimeline() {
    return {
      title: (this.data.post && this.data.post.content ? this.data.post.content.slice(0, 44) : '健宠社区动态'),
      query: 'id=' + this.postId
    };
  }
});
