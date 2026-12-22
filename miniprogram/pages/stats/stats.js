// pages/stats/stats.js —— 统计
const store = require('../../utils/store.js');
const view = require('../../utils/view.js');
const util = require('../../utils/util.js');
const game = require('../../utils/game.js');

function pageData() {
  const vm = view.build(store.state);
  const cal = view.calendar(store.state, 12);
  const journal = view.journalStats(store.state);
  const s = store.state;
  return {
    vm: vm,
    cal: cal,
    checkedDays: cal.checkedDays,
    streakCurrent: s.streak.current,
    streakBest: s.streak.best,
    totalDays: s.streak.totalDays,
    totalTasks: s.stats.totalTasks,
    totalMinutes: s.stats.totalMinutes,
    totalEarned: s.wallet.totalEarned,
    perfectDays: game.perfectDays(s),
    minutesText: util.formatMinutes(s.stats.totalMinutes),
    journalStats: journal,
    feedCount: s.stats.feedCount,
    touchCount: s.stats.touchCount,
    careDays: s.stats.careDays || 0,
    avgMinutes: s.streak.totalDays ? Math.round(s.stats.totalMinutes / s.streak.totalDays) : 0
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
