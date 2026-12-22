// pages/shop/shop.js —— 商店
const store = require('../../utils/store.js');
const view = require('../../utils/view.js');
const util = require('../../utils/util.js');

const CATS = [
  { key: 'food', label: '食物' },
  { key: 'gear', label: '服饰' },
  { key: 'limited', label: '限定' }
];

function pageData(cat) {
  const vm = view.build(store.state);
  return {
    vm: vm,
    coins: vm.coins,
    cats: CATS,
    cat: cat || 'food',
    items: view.shopList(store.state, cat || 'food'),
    wardrobeCount: (store.state.pet.ownedClothes || []).length
  };
}

Page({
  data: {},

  onLoad() {
    this.refresh();
  },

  onShow() {
    store.tick();
    this.refresh();
    const tb = typeof this.getTabBar === 'function' && this.getTabBar();
    if (tb) tb.setData({ selected: 3 });
  },

  refresh(cat) {
    this.setData(pageData(cat || (this.data && this.data.cat)));
  },

  onSwitchCat(e) {
    const key = e.currentTarget.dataset.key;
    util.haptic();
    this.refresh(key);
  },

  onBuy(e) {
    const id = e.currentTarget.dataset.id;
    // 余额不足：不说「失败」就完事，引导用户去打卡赚金币（F-04 同款可恢复语气）
    const item = (this.data.items || []).filter(function (x) { return x.id === id; })[0];
    if (item && !item.affordable) {
      const gap = item.price - (store.state.wallet.coins || 0);
      const that = this;
      wx.showModal({
        title: '金币还差 ' + gap,
        content: '现在去完成一个任务，马上就能攒够——它不会因为你买不起而离开。',
        confirmText: '去打卡',
        cancelText: '再看看',
        success(res) {
          if (res.confirm) wx.navigateTo({ url: '/pages/checkin/checkin' });
          else that.refresh();
        }
      });
      return;
    }
    const r = store.buyItem(id);
    if (!r.ok) {
      util.toast(r.msg || '购买失败');
      return;
    }
    util.haptic('medium');
    util.toast('买到了「' + r.item.name + '」' + (r.isFood ? '，已放入背包' : '，已放入衣柜'));
    this.refresh();
    // 成就解锁提示
    const evs = store.drainEvents();
    const ach = evs.filter(function (x) { return x.type === 'achievement'; });
    if (ach.length) {
      setTimeout(function () {
        wx.showModal({
          title: '🏆 解锁成就',
          content: ach.map(function (x) { return x.data.icon + ' ' + x.data.name; }).join('\n'),
          showCancel: false
        });
      }, 900);
    }
  },

  onEquip(e) {
    const id = e.currentTarget.dataset.id;
    const r = store.equip(id);
    if (!r.ok) {
      util.toast(r.msg);
      return;
    }
    util.toast('已换上「' + r.item.name + '」');
    this.refresh();
    const pet = this.selectComponent('#shopPet');
    if (pet && pet.bounce) pet.bounce();
  }
});
