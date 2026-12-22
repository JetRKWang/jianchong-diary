// components/pet-view/index.js
// 2D 奶酥龙形象：形态 × 心情精灵图 + 透明服饰叠加层 + 轻量待机动效。
const game = require('../../utils/game.js');

const EGG_VARIANTS = {
  egg_classic: 'classic',
  egg_milk: 'milk',
  egg_gold: 'gold'
};
const OUTFIT_SLOTS = ['coat', 'shoes', 'accessory', 'hat'];
const STAGES = ['egg', 'baby', 'adult', 'advance', 'ultimate', 'legend'];

Component({
  options: {
    addGlobalClass: true
  },

  properties: {
    // 形态 key：egg / baby / adult / advance / ultimate / legend
    stageKey: { type: String, value: 'egg' },
    // 心情值 0-100
    mood: { type: Number, value: 70 },
    // 饱食度 0-100
    hunger: { type: Number, value: 80 },
    // 初始蛋外观：egg_classic / egg_milk / egg_gold
    eggId: { type: String, value: 'egg_classic' },
    // 尺寸：xs / sm / md / lg
    size: { type: String, value: 'md' },
    // 是否播放待机动效
    animate: { type: Boolean, value: true },
    // 穿戴中的服饰 id
    hat: { type: String, value: '' },
    coat: { type: String, value: '' },
    shoes: { type: String, value: '' },
    accessory: { type: String, value: '' }
  },

  data: {
    moodKey: 'normal',
    petArt: '/assets/pets/egg_classic_normal.png',
    outfits: [],
    isEgg: true,
    hasOutfit: false,
    bouncing: false
  },

  observers: {
    'stageKey, mood, hunger, eggId, hat, coat, shoes, accessory, size': function () {
      this.compute();
    }
  },

  lifetimes: {
    attached() {
      this.compute();
    },
    detached() {
      if (this._bounceTimer) clearTimeout(this._bounceTimer);
      this._bounceTimer = null;
    }
  },

  methods: {
    /** 把数值状态翻译成 2D 精灵路径与服饰图层 */
    compute() {
      const p = this.properties;

      // 表情状态机：饿趴 / 低落 > 开心 > 普通（沿用原玩法，不改数值语义）
      let moodKey = 'normal';
      if (p.hunger <= 0 || p.mood < 30) moodKey = 'hungry';
      else if (p.mood >= 70) moodKey = 'happy';

      const stageKey = STAGES.indexOf(p.stageKey) !== -1 ? p.stageKey : 'egg';
      const isEgg = stageKey === 'egg';
      let petArt;
      if (isEgg) {
        const variant = EGG_VARIANTS[p.eggId] || 'classic';
        petArt = '/assets/pets/egg_' + variant + '_' + moodKey + '.png';
      } else {
        petArt = '/assets/pets/pet_' + stageKey + '_' + moodKey + '.png';
      }

      const outfits = [];
      if (!isEgg) {
        OUTFIT_SLOTS.forEach(function (slot) {
          const id = p[slot];
          if (!id) return;
          const item = game.findGear(id);
          if (!item || item.slot !== slot) return;
          outfits.push({
            key: slot + '-' + id,
            slot: slot,
            src: '/assets/gear/' + id + '.png',
            name: item.name
          });
        });
      }
      const hasOutfit = !!(p.hat || p.coat || p.shoes || p.accessory);

      this.setData({
        moodKey: moodKey,
        petArt: petArt,
        outfits: outfits,
        isEgg: isEgg,
        hasOutfit: hasOutfit
      });
    },

    /** 被抚摸时由页面调用：弹一下 + 冒出爱心 */
    bounce() {
      if (this._bounceTimer) clearTimeout(this._bounceTimer);
      this.setData({ bouncing: false });
      const that = this;
      // 先复位再触发，连续点击也有反馈
      setTimeout(function () {
        that.setData({ bouncing: true });
        that._bounceTimer = setTimeout(function () {
          that.setData({ bouncing: false });
        }, 760);
      }, 16);
    }
  }
});
