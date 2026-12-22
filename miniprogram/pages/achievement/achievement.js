// pages/achievement/achievement.js —— 成就与 2D 图鉴
const store = require('../../utils/store.js');
const view = require('../../utils/view.js');
const game = require('../../utils/game.js');

function pageData() {
  const vm = view.build(store.state);
  return {
    vm: vm,
    unlocked: vm.unlockedAchievements,
    total: vm.totalAchievements,
    wall: view.achievementWall(store.state),
    gallery: view.stageGallery(store.state),
    level: vm.level.level,
    gearOwned: (store.state.pet.ownedClothes || []).length,
    gearTotal: game.allGear().length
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
  },

  refresh() {
    this.setData(pageData());
  }
});
