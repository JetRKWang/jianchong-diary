// pages/login/login.js
const store = require('../../utils/store.js');
const util = require('../../utils/util.js');

// 三颗蛋只是「外观种子」，不改变数值，后续可以做成限定款初始外观
const EGGS = [
  { id: 'egg_classic', name: '奶黄', c1: '#FFF0C9', c2: '#EFD9A2' },
  { id: 'egg_milk', name: '奶白', c1: '#FFFAF0', c2: '#F0E4CE' },
  { id: 'egg_gold', name: '奶金', c1: '#FFE6A8', c2: '#EFC96B' }
];

Page({
  data: {
    eggs: EGGS,
    eggIndex: 0,
    eggStyle: '',
    petName: '小酥',
    nickName: ''
  },

  onLoad() {
    // 已经登录过就直接进主页
    if (store.state.user.logged) {
      wx.switchTab({ url: '/pages/index/index' });
      return;
    }
    if (store.state.pet.name && store.state.pet.name !== '小健') {
      this.setData({ petName: store.state.pet.name });
    }
    this.syncEgg();
  },

  syncEgg() {
    const e = EGGS[this.data.eggIndex];
    this.setData({
      eggStyle: 'background:' + e.c1 + '; box-shadow: inset -14rpx -18rpx 0 ' + e.c2 + ', 0 24rpx 50rpx rgba(232, 163, 61, 0.22);'
    });
  },

  onPickEgg(e) {
    this.setData({ eggIndex: Number(e.currentTarget.dataset.index) });
    this.syncEgg();
    util.haptic();
  },

  onPetName(e) {
    this.setData({ petName: e.detail.value });
  },

  onNickName(e) {
    this.setData({ nickName: e.detail.value });
  },

  onEnter() {
    const petName = (this.data.petName || '').trim() || '小酥';
    const nickName = (this.data.nickName || '').trim() || '训练家';

    store.finishLogin({
      petName: petName,
      nickName: nickName,
      eggId: EGGS[this.data.eggIndex].id
    });

    util.haptic('medium');
    wx.showToast({ title: '欢迎回来，' + nickName, icon: 'none', duration: 1200 });

    setTimeout(function () {
      wx.switchTab({ url: '/pages/index/index' });
    }, 500);
  }
});
