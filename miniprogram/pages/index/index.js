// pages/index/index.js —— 首页
const store = require('../../utils/store.js');
const view = require('../../utils/view.js');
const util = require('../../utils/util.js');

function barCls(v, warnAt, dangerAt) {
  if (v <= dangerAt) return 'danger';
  if (v < warnAt) return 'warn';
  return 'ok';
}

function pageData() {
  const vm = view.build(store.state);
  return {
    vm: vm,
    hungerPct: vm.pet.hunger,
    moodPct: vm.pet.mood,
    hungerCls: barCls(vm.pet.hunger, 30, 0),
    moodCls: barCls(vm.pet.mood, 60, 30),
    recent: view.recent7(store.state),
    expPct: vm.level.percent
  };
}

Page({
  data: {
    vm: null,
    hungerPct: 0,
    moodPct: 0,
    hungerCls: 'ok',
    moodCls: 'ok',
    recent: [],
    expPct: 0
  },

  onLoad() {
    if (!store.state.user.logged) {
      wx.redirectTo({ url: '/pages/login/login' });
      return;
    }
    this.refresh();
  },

  onShow() {
    if (!store.state.user.logged) {
      wx.redirectTo({ url: '/pages/login/login' });
      return;
    }
    store.tick();
    this.refresh();
    this.checkEvents();
    const tb = typeof this.getTabBar === 'function' && this.getTabBar();
    if (tb) tb.setData({ selected: 0 });
  },

  /** 消费事件队列：断签用「可恢复」语气，不说责备话（F-04） */
  checkEvents() {
    const evs = store.drainEvents();
    const broke = evs.filter(function (x) { return x.type === 'streakBroken'; })[0];
    if (broke) {
      const days = broke.data.days || 1;
      const best = store.state.streak.best || 0;
      wx.showModal({
        title: days + ' 天没打卡，它有点想你',
        content: '心情 −15，但等级和金币一点没少；最长连击 ' + best +
          ' 天的记录也还在。今天完成一个任务，状态就会慢慢回来。',
        confirmText: '现在打卡',
        cancelText: '先看看它',
        success(res) {
          if (res.confirm) wx.navigateTo({ url: '/pages/checkin/checkin' });
        }
      });
    }
  },

  refresh() {
    this.setData(pageData());
  },

  onTouchPet() {
    const r = store.touchPet();
    if (r.ok) {
      util.haptic();
      util.toast(r.line);
    } else {
      util.toast(r.msg);
    }
    this.refresh();
  },

  goCheckin() {
    wx.navigateTo({ url: '/pages/checkin/checkin' });
  },

  goStats() {
    wx.navigateTo({ url: '/pages/stats/stats' });
  },

  goAchieve() {
    wx.navigateTo({ url: '/pages/achievement/achievement' });
  }
});
