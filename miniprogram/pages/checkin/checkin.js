// pages/checkin/checkin.js —— 打卡页
const store = require('../../utils/store.js');
const view = require('../../utils/view.js');
const util = require('../../utils/util.js');
const CONFIG = require('../../utils/config.js');

function pageData() {
  const vm = view.build(store.state);
  const today = vm.today;
  const todayDefIds = {};
  today.tasks.forEach(function (t) { todayDefIds[t.defId] = true; });
  // 任务库里今天还没添加的
  const library = CONFIG.TASK_LIBRARY.filter(function (d) { return !todayDefIds[d.id]; }).map(function (d) {
    const diff = CONFIG.DIFFICULTY[d.difficulty] || CONFIG.DIFFICULTY.normal;
    return Object.assign({}, d, { diffLabel: diff.label, diffCls: diff.cls });
  });
  return {
    vm: vm,
    tasks: today.tasks,
    standalone: today.standalone,
    library: library,
    coinEarned: today.coinEarned,
    expEarned: today.expEarned,
    minutes: today.minutes,
    diffKeys: CONFIG.DIFFICULTY_ORDER.map(function (k) {
      return { key: k, label: CONFIG.DIFFICULTY[k].label };
    }),
    // 自由训练表单
    formName: '',
    formMinutes: 20,
    formDiff: 'normal',
    customName: '',
    showLibrary: false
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
  },

  /** 展示结算结果：普通 toast + 升级/进化弹窗 */
  showResult(r) {
    if (!r || !r.ok) return;
    let parts = ['+' + r.coin + ' 金币', '+' + r.exp + ' 经验'];
    if (r.minutes) parts.push(r.minutes + ' 分钟');
    util.toast(parts.join('  '));
    if (r.stageChanged) {
      wx.showModal({
        title: '🎉 形态进化！',
        content: '你的宠物进化到了新形态，去首页看看它吧',
        showCancel: false
      });
    } else if (r.levelUps && r.levelUps.length) {
      wx.showModal({
        title: '🎉 升级！',
        content: '升到了 Lv.' + r.levelUps[r.levelUps.length - 1],
        showCancel: false
      });
    }
    if (r.milestone) {
      setTimeout(function () {
        wx.showModal({
          title: '🔥 连续 ' + r.milestone.days + ' 天！',
          content: '奖励 ' + r.milestone.coin + ' 金币、' + r.milestone.exp + ' 经验',
          showCancel: false
        });
      }, 600);
    }
    if (r.perfect) {
      setTimeout(function () {
        util.toast('今日全勤！额外 +' + r.perfect.coin + ' 金币');
      }, 1200);
    }
  },

  /** 成就解锁统一提示 */
  flushEvents() {
    const evs = store.drainEvents();
    const ach = evs.filter(function (e) { return e.type === 'achievement'; });
    if (ach.length) {
      setTimeout(function () {
        wx.showModal({
          title: '🏆 解锁成就',
          content: ach.map(function (e) { return e.data.icon + ' ' + e.data.name; }).join('\n'),
          showCancel: false
        });
      }, 1600);
    }
  },

  onComplete(e) {
    const uid = e.currentTarget.dataset.uid;
    const r = store.completeTask(uid);
    if (!r.ok) {
      util.toast(r.msg || '打卡失败');
      return;
    }
    util.haptic('medium');
    this.showResult(r);
    this.refresh();
    this.flushEvents();
  },

  onUndo(e) {
    const uid = e.currentTarget.dataset.uid;
    const r = store.undoTask(uid);
    util.toast(r.ok ? '已撤销' : (r.msg || '这条不需要撤销'));
    this.refresh();
  },

  onRemove(e) {
    const uid = e.currentTarget.dataset.uid;
    const that = this;
    wx.showModal({
      title: '移出今天？',
      content: '只是从今天的列表移除，不影响任务库',
      success: function (res) {
        if (res.confirm) {
          store.removeTask(uid);
          that.refresh();
        }
      }
    });
  },

  onAddFromLibrary(e) {
    const id = e.currentTarget.dataset.id;
    const r = store.addTask(id);
    if (!r.ok) util.toast(r.msg);
    else util.haptic();
    this.refresh();
  },

  toggleLibrary() {
    this.setData({ showLibrary: !this.data.showLibrary });
  },

  onCustomName(e) {
    this.setData({ customName: e.detail.value });
  },

  onAddCustom() {
    const name = (this.data.customName || '').trim();
    if (!name) {
      util.toast('先给动作起个名字');
      return;
    }
    const r = store.addCustomTask({ name: name, icon: '⭐', unit: '', target: 0, difficulty: 'normal' });
    if (!r.ok) util.toast(r.msg);
    else util.haptic();
    this.setData({ customName: '' });
    this.refresh();
  },

  /* ----- 自由训练 ----- */
  onFormName(e) {
    this.setData({ formName: e.detail.value });
  },

  onFormMinutes(e) {
    this.setData({ formMinutes: Number(e.detail.value) || 0 });
  },

  onFormDiff(e) {
    this.setData({ formDiff: e.currentTarget.dataset.key });
  },

  onLogWorkout() {
    const minutes = Math.max(1, Math.round(this.data.formMinutes || 0));
    const r = store.logWorkout({
      name: (this.data.formName || '').trim() || '自由训练',
      difficulty: this.data.formDiff,
      minutes: minutes
    });
    if (!r.ok) {
      util.toast(r.msg || '记录失败');
      return;
    }
    util.haptic('medium');
    this.showResult(r);
    this.setData({ formName: '' });
    this.refresh();
    this.flushEvents();
  }
});
