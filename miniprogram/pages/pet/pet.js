// pages/pet/pet.js —— 宠物屋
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
  const owned = store.state.pet.ownedClothes || [];
  const slotNames = {};
  CONFIG.SLOTS.forEach(function (s) { slotNames[s.key] = s.name; });
  const wardrobe = view.shopList(store.state, 'gear')
    .filter(function (g) { return g.owned; })
    .map(function (g) { return Object.assign({}, g, { slotLabel: slotNames[g.slot] || '服饰' }); });
  // 背包食物
  const foods = view.inventoryFoods(store.state);
  return {
    vm: vm,
    hungerPct: vm.pet.hunger,
    moodPct: vm.pet.mood,
    hungerCls: barCls(vm.pet.hunger, 30, 0),
    moodCls: barCls(vm.pet.mood, 60, 30),
    expPct: vm.level.percent,
    foods: foods,
    wardrobe: wardrobe,
    wardrobeCount: owned.length,
    totalGear: game.allGear().length,
    starving: vm.pet.starving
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

  refresh() {
    this.setData(pageData());
  },

  onTouchPet() {
    const r = store.touchPet();
    if (r.ok) {
      util.haptic();
      util.toast(r.line);
      const pet = this.selectComponent('#petPageView');
      if (pet && pet.bounce) pet.bounce();
    } else {
      util.toast(r.msg);
    }
    this.refresh();
  },

  onFeed(e) {
    const id = e.currentTarget.dataset.id;
    const r = store.feedPet(id);
    if (!r.ok) {
      util.toast(r.msg);
      if (r.needShop) this.goShop();
      return;
    }
    util.haptic('medium');
    util.toast('饱食 +' + r.hungerGain + (r.food.mood ? '，心情 +' + r.food.mood : ''));
    const pet = this.selectComponent('#petPageView');
    if (pet && pet.bounce) pet.bounce();
    this.refresh();
  },

  onEquip(e) {
    const id = e.currentTarget.dataset.id;
    const r = store.equip(id);
    if (!r.ok) {
      util.toast(r.msg);
      return;
    }
    util.haptic();
    if (store.state.pet.stageKey === 'egg') {
      util.toast('先收进衣柜，破壳后就能穿上啦');
    } else {
      util.toast(r.firstTime ? '首次穿戴，它很开心' : '已换上「' + r.item.name + '」');
    }
    this.refresh();
  },

  onUnequip(e) {
    const slot = e.currentTarget.dataset.slot;
    store.unequip(slot);
    this.refresh();
  },

  onRename() {
    const that = this;
    wx.showModal({
      title: '给宠物改名',
      editable: true,
      placeholderText: store.state.pet.name,
      success: function (res) {
        if (res.confirm && res.content && res.content.trim()) {
          store.updateProfile({ petName: res.content.trim() });
          util.toast('改名成功');
          that.refresh();
        }
      }
    });
  },

  goShop() {
    wx.navigateTo({ url: '/pages/shop/shop' });
  },

  goJournal() {
    wx.navigateTo({ url: '/pages/journal/journal' });
  }
});
