// pages/profile-edit/profile-edit.js —— 编辑账号资料
const backend = require('../../utils/backend.js');
const store = require('../../utils/store.js');
const util = require('../../utils/util.js');
const game = require('../../utils/game.js');
const CONFIG = require('../../utils/config.js');

Page({
  data: {
    avatars: CONFIG.AVATARS,
    goals: CONFIG.GOALS,
    avatarKey: 'bear',
    avatarMeta: CONFIG.AVATARS[0],
    nickName: '',
    bio: '',
    bioCount: 0,
    goalKey: 'build_habit',
    saving: false,
    loading: false,
    isCloud: false
  },

  onLoad() {
    const u = store.state.user || {};
    const av = game.findAvatar(u.avatar);
    this.setData({
      avatarKey: av.key,
      avatarMeta: av,
      nickName: u.nickName || '',
      bio: u.bio || '',
      bioCount: (u.bio || '').length,
      goalKey: u.goal || 'build_habit',
      isCloud: backend.isRemote()
    });
  },

  onShow() {
    if (!store.state.user.logged) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    const that = this;
    backend.call('getProfile', { uid: store.state.user.uid || '' }).then(function (res) {
      const u = res.user;
      const av = game.findAvatar(u.avatar);
      that.setData({ avatarKey: av.key, avatarMeta: av, nickName: u.nickName, bio: u.bio || '', bioCount: (u.bio || '').length, goalKey: u.goal || 'build_habit' });
    }).catch(function () {});
  },

  onPickAvatar(e) {
    const key = e.currentTarget.dataset.key;
    const av = game.findAvatar(key);
    this.setData({ avatarKey: key, avatarMeta: av });
    util.haptic();
  },

  onPickGoal(e) {
    this.setData({ goalKey: e.currentTarget.dataset.key });
    util.haptic();
  },

  onNickInput(e) {
    this.setData({ nickName: e.detail.value || '' });
  },

  onBioInput(e) {
    const v = e.detail.value || '';
    this.setData({ bio: v, bioCount: v.length });
  },

  onSave() {
    if (this.data.saving) return;
    const nickName = (this.data.nickName || '').trim();
    if (!nickName) { util.toast('昵称不能为空'); return; }
    if (nickName.length > 16) { util.toast('昵称最多 16 个字'); return; }
    const that = this;
    this.setData({ saving: true });
    backend.call('updateProfile', {
      nickName: nickName,
      avatar: this.data.avatarKey,
      bio: (this.data.bio || '').trim(),
      goal: this.data.goalKey
    }).then(function () {
      store.updateProfile({
        nickName: nickName,
        avatar: that.data.avatarKey,
        bio: (that.data.bio || '').trim(),
        goal: that.data.goalKey
      });
      util.haptic('medium');
      util.toast('资料已保存');
      that.setData({ saving: false });
      setTimeout(function () { wx.navigateBack({ delta: 1 }); }, 450);
    }).catch(function (err) {
      that.setData({ saving: false });
      util.toast((err && err.message) || '保存失败');
    });
  },

  onCancel() { wx.navigateBack({ delta: 1 }); }
});
