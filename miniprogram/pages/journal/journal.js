// pages/journal/journal.js —— 成长手记
const store = require('../../utils/store.js');
const view = require('../../utils/view.js');
const util = require('../../utils/util.js');
const CONFIG = require('../../utils/config.js');

Page({
  data: {
    vm: null,
    entries: [],
    moods: CONFIG.JOURNAL_MOODS,
    moodKey: 'calm',
    content: '',
    charCount: 0,
    canSave: false,
    promptIndex: 0,
    prompt: CONFIG.JOURNAL_PROMPTS[0],
    todayNotes: 0,
    weekNotes: 0
  },

  onLoad() {
    const day = util.parseDate(util.todayStr()).getDate();
    this.setData({
      promptIndex: day % CONFIG.JOURNAL_PROMPTS.length,
      prompt: CONFIG.JOURNAL_PROMPTS[day % CONFIG.JOURNAL_PROMPTS.length]
    });
    this.refresh();
  },

  onShow() {
    store.tick();
    this.refresh();
  },

  refresh() {
    const s = store.state;
    const vm = view.build(s);
    const entries = view.journalList(s);
    const today = util.todayStr();
    const weekAgo = util.offsetDateStr(today, -6);
    const todayNotes = entries.filter(function (e) {
      return e.source === 'user' && e.date === today;
    }).length;
    const weekNotes = entries.filter(function (e) {
      return e.source === 'user' && e.date >= weekAgo;
    }).length;
    const idx = this.data.promptIndex % CONFIG.JOURNAL_PROMPTS.length;
    this.setData({
      vm: vm,
      entries: entries,
      promptIndex: idx,
      prompt: CONFIG.JOURNAL_PROMPTS[idx],
      todayNotes: todayNotes,
      weekNotes: weekNotes
    });
  },

  onPickMood(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ moodKey: key });
    util.haptic();
  },

  onInput(e) {
    const value = e.detail.value || '';
    this.setData({
      content: value,
      charCount: value.length,
      canSave: value.trim().length > 0
    });
  },

  onNextPrompt() {
    const idx = (this.data.promptIndex + 1) % CONFIG.JOURNAL_PROMPTS.length;
    this.setData({ promptIndex: idx, prompt: CONFIG.JOURNAL_PROMPTS[idx] });
  },

  onSave() {
    const text = (this.data.content || '').trim();
    if (!text) {
      util.toast('先写下一两句今天的心情吧');
      return;
    }
    const r = store.addJournalNote({ moodKey: this.data.moodKey, text: text });
    if (!r.ok) {
      util.toast(r.msg || '保存失败');
      return;
    }
    util.haptic('medium');
    util.toast('已写进成长手记');
    this.setData({ content: '', charCount: 0, canSave: false });
    this.refresh();
    this.flushAchievements();
  },

  flushAchievements() {
    const evs = store.drainEvents().filter(function (e) { return e.type === 'achievement'; });
    if (!evs.length) return;
    setTimeout(function () {
      wx.showModal({
        title: '解锁新成就',
        content: evs.map(function (e) { return e.data.icon + ' ' + e.data.name; }).join('\n'),
        showCancel: false,
        confirmText: '收下啦'
      });
    }, 400);
  },

  onDelete(e) {
    const id = e.currentTarget.dataset.id;
    const that = this;
    wx.showModal({
      title: '删除这篇手记？',
      content: '删除后无法恢复，自动生成的成长记录不会受影响。',
      confirmText: '删除',
      confirmColor: '#E55331',
      success(res) {
        if (!res.confirm) return;
        const r = store.deleteJournalNote(id);
        util.toast(r.ok ? '已删除' : (r.msg || '删除失败'));
        that.refresh();
      }
    });
  },

  goPet() {
    wx.switchTab({ url: '/pages/pet/pet' });
  }
});
