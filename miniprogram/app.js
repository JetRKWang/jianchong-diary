// app.js —— 健宠日记 全局入口
const store = require('./utils/store.js');
const CONFIG = require('./utils/config.js');

App({
  globalData: {
    launchAt: Date.now(),
    // 云开发开关：在「设置」里打开后，store 会把数据同步到云数据库
    cloudReady: false
  },

  onLaunch() {
    // 0. 暴露调试通道：开发者工具 Console 里用 getApp().debug.xxx() 调用
    this.debug = require('./utils/debug.js');

    // 1. 初始化本地数据（首次进入会写入一份全新存档）
    store.init();

    // 2. 可选：初始化云开发。未配置环境 ID 时自动跳过，不影响本地体验
    const settings = store.state.settings || {};
    if (settings.useCloud && settings.cloudEnv && wx.cloud) {
      try {
        wx.cloud.init({ env: settings.cloudEnv, traceUser: true });
        this.globalData.cloudReady = true;
      } catch (err) {
        console.warn('[健宠日记] 云开发初始化失败，已降级为本地存储', err);
      }
    }

    // 3. 记录一次「打开行为」，用于计算宠物饱食度衰减与断签
    store.tick();

    console.log(`[${CONFIG.APP_NAME}] 启动完成，当前宠物体态：`, store.state.pet.stageKey);
  },

  onShow() {
    // 每次回到前台都结算一次离线时间（饱食度衰减 / 断签检测）
    if (store.ready) store.tick();
  },

  onHide() {
    store.persist();
  },

  onError(err) {
    console.error('[健宠日记] 运行异常：', err);
  },

  onUnhandledRejection(res) {
    console.error('[健宠日记] 未处理的 Promise 异常：', res && res.reason);
  }
});
