// pages/index/index.js —— 3.0 首页
const backend = require('../../utils/backend.js');
const store = require('../../utils/store.js');
const view = require('../../utils/view.js');
const util = require('../../utils/util.js');
const game = require('../../utils/game.js');
const CONFIG = require('../../utils/config.js');

function barCls(v, warnAt, dangerAt) {
  if (v <= dangerAt) return 'danger';
  if (v < warnAt) return 'warn';
  return 'ok';
}

function pageData() {
  const vm = view.build(store.state);
  const u = store.state.user || {};
  let goal = CONFIG.GOALS[0];
  CONFIG.GOALS.forEach(function (g) { if (g.key === u.goal) goal = g; });
  return {
    vm: vm,
    avatarMeta: game.findAvatar(u.avatar),
    goalMeta: goal,
    hungerPct: vm.pet.hunger,
    moodPct: vm.pet.mood,
    hungerCls: barCls(vm.pet.hunger, 30, 0),
    moodCls: barCls(vm.pet.mood, 60, 30),
    expPct: vm.level.percent
  };
}

Page({
  data: {
    vm: null,
    avatarMeta: { emoji: '🐻', bg: '#FFE2B8' },
    goalMeta: { icon: '🌱', label: '养成习惯' },
    hungerPct: 0,
    moodPct: 0,
    hungerCls: 'ok',
    moodCls: 'ok',
    expPct: 0,
    hotPosts: [],
    hotLoading: true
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
    this.loadHotPosts();
  },

  onPullDownRefresh() {
    this.refresh();
    this.loadHotPosts().then(function () { wx.stopPullDownRefresh(); });
  },

  loadHotPosts() {
    const that = this;
    this.setData({ hotLoading: true });
    return backend.call('listPosts', { tab: 'recommend', page: 0, pageSize: 2 }).then(function (res) {
      that.setData({
        hotPosts: (res.items || []).map(function (p) { return view.decoratePost(p); }),
        hotLoading: false
      });
    }).catch(function () {
      that.setData({ hotPosts: [], hotLoading: false });
    });
  },

  /** 消费事件队列：断签用「可恢复」语气，不说责备话；新成就一起展示。 */
  checkEvents() {
    const evs = store.drainEvents();
    const broke = evs.filter(function (x) { return x.type === 'streakBroken'; })[0];
    const achieved = evs.filter(function (x) { return x.type === 'achievement'; });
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
    } else if (achieved.length) {
      wx.showModal({
        title: '解锁新成就',
        content: achieved.map(function (x) { return x.data.icon + ' ' + x.data.name; }).join('\n'),
        showCancel: false,
        confirmText: '收下啦'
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
      const pet = this.selectComponent('#homePet');
      if (pet && pet.bounce) pet.bounce();
    } else {
      util.toast(r.msg);
    }
    this.refresh();
    this.checkEvents();
  },

  onCareTap(e) {
    const key = e.currentTarget.dataset.key;
    if (key === 'checkin') this.goCheckin();
    else if (key === 'feed') wx.switchTab({ url: '/pages/pet/pet' });
    else if (key === 'touch') this.onTouchPet();
  },

  onClaimCare() {
    const care = this.data.vm && this.data.vm.care;
    if (!care || care.claimed) {
      util.toast('今天的陪伴礼已经领过啦');
      return;
    }
    if (!care.allDone) {
      util.toast('再完成 ' + care.remaining + ' 件小事，就能领陪伴礼啦');
      return;
    }
    const r = store.claimCareGift();
    if (!r.ok) {
      util.toast(r.msg || '领取失败');
      this.refresh();
      return;
    }
    util.haptic('medium');
    util.toast('陪伴礼 +' + r.coin + ' 金币 · +' + r.exp + ' 经验');
    this.refresh();
    const that = this;
    if (r.levelUps && r.levelUps.length) {
      setTimeout(function () {
        wx.showModal({
          title: r.stageChanged ? '奶酥龙进化啦' : '升到 Lv.' + r.levelUps[r.levelUps.length - 1] + ' 啦',
          content: r.stageChanged ? '它换上了新的 2D 形象，快去宠物屋看看它吧。' : '每一次好好照顾它，都会变成看得见的成长。',
          confirmText: '去看看',
          cancelText: '稍后',
          success(res) { if (res.confirm) wx.switchTab({ url: '/pages/pet/pet' }); }
        });
      }, 650);
    }
    that.checkEvents();
  },

  onHotPost(e) {
    const id = e.currentTarget.dataset.id;
    if (id) wx.navigateTo({ url: '/pages/post-detail/post-detail?id=' + id });
  },

  goCheckin() { wx.navigateTo({ url: '/pages/checkin/checkin' }); },
  goStats() { wx.navigateTo({ url: '/pages/stats/stats' }); },
  goAchieve() { wx.navigateTo({ url: '/pages/achievement/achievement' }); },
  goJournal() { wx.navigateTo({ url: '/pages/journal/journal' }); },
  goShop() { wx.navigateTo({ url: '/pages/shop/shop' }); },
  goPlan() { wx.switchTab({ url: '/pages/plan/plan' }); },
  goCommunity() { wx.switchTab({ url: '/pages/community/community' }); },
  goCreate() { wx.navigateTo({ url: '/pages/post-create/post-create' }); },
  goMe() { wx.switchTab({ url: '/pages/me/me' }); },

  onShareAppMessage() {
    return { title: '健宠日记 · 一起打卡，一起养奶酥龙', path: '/pages/login/login' };
  }
});
