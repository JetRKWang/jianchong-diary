// pages/post-create/post-create.js —— 发布社区动态（健身话题 / 晒奶酥龙）
const backend = require('../../utils/backend.js');
const store = require('../../utils/store.js');
const view = require('../../utils/view.js');
const util = require('../../utils/util.js');
const CONFIG = require('../../utils/config.js');

Page({
  data: {
    topics: CONFIG.TOPICS,
    topicId: 'today_done',
    topicDesc: CONFIG.TOPICS[0].desc,
    content: '',
    charCount: 0,
    maxLength: CONFIG.POST_MAX,
    maxImages: CONFIG.POST_IMAGE_MAX,
    images: [],
    pet: null,
    attachPet: true,
    workout: null,
    attachWorkout: false,
    todaySummary: '',
    canSubmit: false,
    submitting: false,
    isCloud: false
  },

  onLoad(options) {
    if (options && options.topicId && CONFIG.TOPICS.some(function (t) { return t.id === options.topicId; })) {
      const picked = CONFIG.TOPICS.filter(function (t) { return t.id === options.topicId; })[0];
      this.setData({ topicId: options.topicId, topicDesc: picked.desc });
    }
    this.setData({ isCloud: backend.isRemote() });
  },

  onShow() {
    if (!store.state.user.logged) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    const pet = view.petSnapshot(store.state);
    const workout = view.workoutSnapshot(store.state);
    const summary = workout
      ? '今日已完成 ' + workout.doneCount + ' 项 · ' + workout.minutes + ' 分钟'
      : '完成一次训练后就能带上训练快照啦';
    this.setData({
      pet: pet,
      workout: workout,
      attachWorkout: workout ? this.data.attachWorkout : false,
      todaySummary: summary
    });
  },

  onPickTopic(e) {
    util.haptic();
    const id = e.currentTarget.dataset.id;
    const picked = CONFIG.TOPICS.filter(function (t) { return t.id === id; })[0];
    this.setData({ topicId: id, topicDesc: picked ? picked.desc : '' });
  },

  onInput(e) {
    const value = e.detail.value || '';
    this.setData({
      content: value,
      charCount: value.length,
      canSubmit: value.trim().length > 0 && !this.data.submitting
    });
  },

  onTogglePet() {
    util.haptic();
    this.setData({ attachPet: !this.data.attachPet });
  },

  onToggleWorkout() {
    if (!this.data.workout) {
      util.toast('今天还没有完成训练，去打卡后再来带上吧');
      return;
    }
    util.haptic();
    this.setData({ attachWorkout: !this.data.attachWorkout });
  },

  onChooseImage() {
    const remain = CONFIG.POST_IMAGE_MAX - this.data.images.length;
    if (remain <= 0) return;
    const that = this;
    wx.chooseMedia({
      count: remain,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success(res) {
        const paths = (res.tempFiles || []).map(function (f) { return f.tempFilePath; }).filter(Boolean);
        that.setData({ images: that.data.images.concat(paths).slice(0, CONFIG.POST_IMAGE_MAX) });
      }
    });
  },

  onPreviewImage(e) {
    const idx = Number(e.currentTarget.dataset.index) || 0;
    wx.previewImage({ current: this.data.images[idx], urls: this.data.images });
  },

  onRemoveImage(e) {
    const idx = Number(e.currentTarget.dataset.index);
    this.setData({ images: this.data.images.filter(function (_, i) { return i !== idx; }) });
  },

  onPublish() {
    if (this.data.submitting) return;
    const content = (this.data.content || '').trim();
    if (!content) {
      util.toast('先写下此刻的想法吧');
      return;
    }
    const that = this;
    this.setData({ submitting: true, canSubmit: false });
    Promise.all(this.data.images.map(function (src) { return backend.uploadImage(src); })).then(function (urls) {
      return backend.call('createPost', {
        topicId: that.data.topicId,
        content: content,
        images: urls,
        pet: that.data.attachPet ? that.data.pet : null,
        workout: that.data.attachWorkout ? that.data.workout : null
      });
    }).then(function () {
      util.haptic('medium');
      util.toast('发布成功，去社区看看吧');
      that.setData({ submitting: false });
      setTimeout(function () { wx.navigateBack({ delta: 1 }); }, 550);
    }).catch(function (err) {
      that.setData({ submitting: false, canSubmit: true });
      util.toast((err && err.message) || '发布失败，请稍后再试');
    });
  }
});
