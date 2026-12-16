// custom-tab-bar/index.js
Component({
  data: {
    selected: 0,
    list: [
      { pagePath: '/pages/index/index', text: '首页', icon: '🏠' },
      { pagePath: '/pages/plan/plan', text: '计划', icon: '📋' },
      { pagePath: '/pages/pet/pet', text: '宠物屋', icon: '🐾' },
      { pagePath: '/pages/shop/shop', text: '商店', icon: '🛍️' }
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
