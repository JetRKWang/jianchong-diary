// app.js —— 健宠日记 全局入口
const store = require('./utils/store.js');
const CONFIG = require('./utils/config.js');
const backend = require('./utils/backend.js');

App({
  globalData: {
    launchAt: Date.now(),
    // 3.0：配置 utils/config.js 的 CLOUD.envId 后，账号与社区走云函数 api
    cloudReady: false,
    cloudMode: 'local'
  },

  onLaunch() {
    // 0. 暴露调试通道：开发者工具 Console 里用 getApp().debug.xxx() 调用
    this.debug = require('./utils/debug.js');

    // 1. 初始化本地数据（首次进入会写入一份全新存档）
    store.init();

    // 2. 初始化账号 / 社区后端：配置了云环境走云函数，否则自动使用本机体验社区
    const settings = store.state.settings || {};
    const envId = String(CONFIG.CLOUD.envId || (settings.useCloud ? settings.cloudEnv : '') || '').trim();
    let remote = false;
    if (envId && wx.cloud) {
      try {
        wx.cloud.init({ env: envId, traceUser: true });
        this.globalData.cloudReady = true;
        remote = true;
      } catch (err) {
        console.warn('[健宠日记] 云开发初始化失败，账号与社区已降级为本机体验模式', err);
      }
    }
    backend.setRemote(remote);
    this.globalData.cloudMode = remote ? 'cloud' : 'local';

    // 3. 记录一次「打开行为」，用于计算宠物饱食度衰减与断签
    store.tick();

    console.log(`[${CONFIG.APP_NAME}] 启动完成，当前宠物体态：`, store.state.pet.stageKey, '| 社区模式：', this.globalData.cloudMode);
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
