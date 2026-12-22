// custom-tab-bar/index.js —— 3.0 五栏胶囊导航
Component({
  data: {
    selected: 0,
    list: [
      { pagePath: '/pages/index/index', text: '首页', icon: '/assets/tabbar/home.png', iconOn: '/assets/tabbar/home-on.png' },
      { pagePath: '/pages/plan/plan', text: '计划', icon: '/assets/tabbar/plan.png', iconOn: '/assets/tabbar/plan-on.png' },
      { pagePath: '/pages/community/community', text: '社区', icon: '/assets/tabbar/community.png', iconOn: '/assets/tabbar/community-on.png' },
      { pagePath: '/pages/pet/pet', text: '宠物屋', icon: '/assets/tabbar/pet.png', iconOn: '/assets/tabbar/pet-on.png' },
      { pagePath: '/pages/me/me', text: '我的', icon: '/assets/tabbar/me.png', iconOn: '/assets/tabbar/me-on.png' }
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
