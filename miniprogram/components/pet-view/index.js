// components/pet-view/index.js
const game = require('../../utils/game.js');
const CONFIG = require('../../utils/config.js');

Component({
  options: {
    // 让全局/页面的 .card 等原子类可以影响组件内部
    addGlobalClass: true
  },

  properties: {
    // 形态 key：egg / baby / adult / adv / ult / leg
    stageKey: { type: String, value: 'egg' },
    // 心情值 0-100
    mood: { type: Number, value: 70 },
    // 饱食度 0-100
    hunger: { type: Number, value: 80 },
    // 尺寸：sm / md / lg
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
    hatIcon: '',
    wearList: []
  },

  observers: {
    'mood, hunger, hat, coat, shoes, accessory': function () {
      this.compute();
    }
  },

  attached() {
    this.compute();
  },

  methods: {
    /** 把数值状态翻译成 class 与图标 */
    compute() {
      const p = this.properties;

      // 表情状态机：饿趴 > 开心 > 普通
      let moodKey = 'normal';
      if (p.hunger <= 0 || p.mood < 30) moodKey = 'hungry';
      else if (p.mood >= 70) moodKey = 'happy';

      const iconOf = function (id) {
        if (!id) return '';
        const item = game.findGear(id);
        return item ? item.icon : '';
      };

      const wearList = [];
      if (p.coat) wearList.push({ key: 'coat', icon: iconOf(p.coat) });
      if (p.shoes) wearList.push({ key: 'shoes', icon: iconOf(p.shoes) });
      if (p.accessory) wearList.push({ key: 'accessory', icon: iconOf(p.accessory) });

      this.setData({
        moodKey: moodKey,
        hatIcon: iconOf(p.hat),
        wearList: wearList.filter(function (x) { return !!x.icon; })
      });
    }
  }
});
