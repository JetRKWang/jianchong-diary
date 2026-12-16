// pages/plan/plan.js —— 计划页
const store = require('../../utils/store.js');
const view = require('../../utils/view.js');
const util = require('../../utils/util.js');
const CONFIG = require('../../utils/config.js');

function pageData() {
  const vm = view.build(store.state);
  return {
    vm: vm,
    plan: vm.plan,
    templates: CONFIG.PLAN_TEMPLATES.map(function (t) {
      return {
        id: t.id,
        name: t.name,
        icon: t.icon,
        tag: t.tag,
        desc: t.desc,
        weeks: t.weeks,
        current: t.id === store.state.plan.templateId
      };
    }),
    todayCount: vm.today.totalCount,
    todayDone: vm.today.doneCount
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
    if (tb) tb.setData({ selected: 1 });
  },

  refresh() {
    this.setData(pageData());
  },

  onUseTemplate(e) {
    const id = e.currentTarget.dataset.id;
    if (id === store.state.plan.templateId) {
      util.toast('正在使用这个计划');
      return;
    }
    const that = this;
    wx.showModal({
      title: '切换计划？',
      content: '从今天开始按新计划执行，今天的任务会按新计划重新生成',
      success: function (res) {
        if (!res.confirm) return;
        const r = store.setPlan(id);
        if (r.ok) {
          util.haptic();
          util.toast('已切换到「' + r.template.name + '」');
          // 若今天已有打卡记录，询问是否保留
          if (that.data.todayDone > 0) {
            wx.showModal({
              title: '今天已完成 ' + that.data.todayDone + ' 项',
              content: '新计划会重新生成今日任务，已完成记录保留在统计里',
              showCancel: false
            });
          }
        } else {
          util.toast(r.msg || '切换失败');
        }
        that.refresh();
      }
    });
  },

  goCheckin() {
    wx.navigateTo({ url: '/pages/checkin/checkin' });
  }
});
