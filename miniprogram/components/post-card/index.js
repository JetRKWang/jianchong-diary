// components/post-card/index.js —— 社区动态卡片
const game = require('../../utils/game.js');

Component({
  options: { addGlobalClass: true },

  properties: {
    post: { type: Object, value: {} },
    showFollow: { type: Boolean, value: true }
  },

  data: {
    petStageName: '',
    petStageTitle: ''
  },

  observers: {
    'post': function (post) {
      const pet = post && post.pet;
      if (!pet) {
        this.setData({ petStageName: '', petStageTitle: '' });
        return;
      }
      const st = game.stageOf(Number(pet.level) || 1);
      this.setData({ petStageName: st.name, petStageTitle: st.title || '' });
    }
  },

  methods: {
    onOpen() { this.triggerEvent('open', { id: this.data.post.id }); },
    onAuthor() { this.triggerEvent('author', { uid: this.data.post.authorId }); },
    onFollow() { this.triggerEvent('follow', { post: this.data.post, userId: this.data.post.authorId }); },
    onLike() { this.triggerEvent('like', { post: this.data.post }); },
    onFavorite() { this.triggerEvent('favorite', { post: this.data.post }); },
    onComment() { this.triggerEvent('comment', { post: this.data.post }); },
    onPreviewImage(e) {
      const current = e.currentTarget.dataset.current;
      const urls = this.data.post.images || [];
      if (!current || !urls.length) return;
      wx.previewImage({ current: current, urls: urls });
    }
  }
});
