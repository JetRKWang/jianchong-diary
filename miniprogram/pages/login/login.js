// pages/login/login.js
const store = require('../../utils/store.js');
const util = require('../../utils/util.js');

// 三颗蛋是 2D 初始外观，不改变数值；蛋壳颜色会保留到破壳前。
const EGGS = [
  { id: 'egg_classic', name: '奶黄', desc: '经典奶酥', art: '/assets/pets/egg_classic_normal.png' },
  { id: 'egg_milk', name: '奶白', desc: '白桃奶盖', art: '/assets/pets/egg_milk_normal.png' },
  { id: 'egg_gold', name: '奶金', desc: '金灿灿', art: '/assets/pets/egg_gold_normal.png' }
];

Page({
  data: {
    eggs: EGGS,
    eggIndex: 0,
    eggArt: EGGS[0].art,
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
    // 如果之前选过蛋但还没完成登录，保留上次的选择
    const saved = EGGS.findIndex(function (e) { return e.id === store.state.pet.eggId; });
    if (saved > 0) this.setData({ eggIndex: saved, eggArt: EGGS[saved].art });
  },

  onPickEgg(e) {
    const idx = Number(e.currentTarget.dataset.index) || 0;
    this.setData({ eggIndex: idx, eggArt: EGGS[idx].art });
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
