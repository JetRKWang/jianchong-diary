// pages/login/login.js —— 3.0 账号注册 / 登录 & 领养奶酥龙（两步式）
const backend = require('../../utils/backend.js');
const store = require('../../utils/store.js');
const util = require('../../utils/util.js');
const game = require('../../utils/game.js');
const CONFIG = require('../../utils/config.js');

const EGGS = [
  { id: 'egg_classic', name: '奶黄', desc: '经典奶酥', art: '/assets/pets/egg_classic_normal.png' },
  { id: 'egg_milk', name: '奶白', desc: '白桃奶盖', art: '/assets/pets/egg_milk_normal.png' },
  { id: 'egg_gold', name: '奶金', desc: '金灿灿', art: '/assets/pets/egg_gold_normal.png' }
];

Page({
  data: {
    step: 1,
    avatars: CONFIG.AVATARS,
    goals: CONFIG.GOALS,
    avatarKey: 'bear',
    avatarMeta: CONFIG.AVATARS[0],
    nickName: '',
    goalKey: 'build_habit',
    eggs: EGGS,
    eggIndex: 0,
    eggArt: EGGS[0].art,
    petName: '小酥',
    submitting: false,
    isCloud: false
  },

  onLoad() {
    // 已登录直接回首页
    if (store.state.user.logged) {
      wx.switchTab({ url: '/pages/index/index' });
      return;
    }
    const u = store.state.user || {};
    const pet = store.state.pet || {};
    const av = game.findAvatar(u.avatar);
    const eggIndex = Math.max(0, EGGS.findIndex(function (e) { return e.id === (pet.eggId || 'egg_classic'); }));
    const petName = pet.name && pet.name !== '小健' ? pet.name : '小酥';
    this.setData({
      isCloud: backend.isRemote(),
      avatarKey: av.key,
      avatarMeta: av,
      nickName: u.nickName || '',
      goalKey: u.goal || 'build_habit',
      eggIndex: eggIndex,
      eggArt: EGGS[eggIndex].art,
      petName: petName
    });
  },

  onPickAvatar(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ avatarKey: key, avatarMeta: game.findAvatar(key) });
    util.haptic();
  },

  onPickGoal(e) {
    this.setData({ goalKey: e.currentTarget.dataset.key });
    util.haptic();
  },

  onNickInput(e) {
    this.setData({ nickName: e.detail.value || '' });
  },

  onPetName(e) {
    this.setData({ petName: e.detail.value || '' });
  },

  onNext() {
    const nick = (this.data.nickName || '').trim();
    if (!nick) {
      util.toast('先给自己取个昵称吧');
      return;
    }
    if (nick.length > 16) {
      util.toast('昵称最多 16 个字');
      return;
    }
    util.haptic();
    this.setData({ nickName: nick, step: 2 });
    if (wx.pageScrollTo) wx.pageScrollTo({ scrollTop: 0, duration: 180 });
  },

  onBack() {
    this.setData({ step: 1 });
    if (wx.pageScrollTo) wx.pageScrollTo({ scrollTop: 0, duration: 180 });
  },

  onPickEgg(e) {
    const idx = Number(e.currentTarget.dataset.index) || 0;
    this.setData({ eggIndex: idx, eggArt: EGGS[idx].art });
    util.haptic();
  },

  onEnter() {
    if (this.data.submitting) return;
    const nickName = (this.data.nickName || '').trim() || '训练家';
    const petName = (this.data.petName || '').trim() || '小酥';
    if (nickName.length > 16) { util.toast('昵称最多 16 个字'); return; }
    if (petName.length > 8) { util.toast('奶酥龙的名字最多 8 个字'); return; }
    const that = this;
    this.setData({ submitting: true });
    backend.call('login', {}).then(function (account) {
      return backend.call('updateProfile', {
        nickName: nickName,
        avatar: that.data.avatarKey,
        goal: that.data.goalKey
      }).then(function (user) { return { account: account, user: user }; });
    }).then(function (res) {
      const account = res.account;
      const user = res.user;
      store.finishLogin({
        uid: account.user.uid,
        nickName: user.nickName || nickName,
        avatar: user.avatar || that.data.avatarKey,
        goal: user.goal || that.data.goalKey,
        bio: user.bio || '',
        petName: petName,
        eggId: EGGS[that.data.eggIndex].id,
        cloud: backend.isRemote()
      });
      util.haptic('medium');
      wx.showToast({ title: '欢迎，' + (user.nickName || nickName), icon: 'none', duration: 1100 });
      that.setData({ submitting: false });
      setTimeout(function () { wx.switchTab({ url: '/pages/index/index' }); }, 480);
    }).catch(function (err) {
      that.setData({ submitting: false });
      util.toast((err && err.message) || '登录失败，请稍后再试');
    });
  }
});
