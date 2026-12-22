// custom-tab-bar/index.js
Component({
  data: {
    selected: 0,
    list: [
      { pagePath: '/pages/index/index', text: '首页', icon: '/assets/tabbar/home.png', iconOn: '/assets/tabbar/home-on.png' },
      { pagePath: '/pages/plan/plan', text: '计划', icon: '/assets/tabbar/plan.png', iconOn: '/assets/tabbar/plan-on.png' },
      { pagePath: '/pages/pet/pet', text: '宠物屋', icon: '/assets/tabbar/pet.png', iconOn: '/assets/tabbar/pet-on.png' },
      { pagePath: '/pages/shop/shop', text: '商店', icon: '/assets/tabbar/shop.png', iconOn: '/assets/tabbar/shop-on.png' }
    ]
  },

  methods: {
    onTap(e) {
      const idx = Number(e.currentTarget.dataset.index);
      const item = this.data.list[idx];
      if (!item) return;
      if (idx === this.data.selected) return;
      wx.switchTab({ url: item.pagePath });
    }
  }
});
