// utils/backend.js —— 账号 / 社区统一 API 门面
// 配置了 config.CLOUD.envId 时调用云函数；否则自动切到本机体验社区。
const CONFIG = require('./config.js');
const local = require('./local-community.js');

let remote = false;

function setRemote(on) { remote = !!on; }
function isRemote() { return remote; }

function call(action, payload) {
  if (!remote) return local.call(action, payload);
  const data = Object.assign({ action: action }, payload || {});
  return wx.cloud.callFunction({ name: CONFIG.CLOUD.functionName, data: data }).then(function (res) {
    const result = (res && res.result) || {};
    if (!result.ok) {
      const err = new Error(result.error || '社区服务开小差了，请稍后再试');
      err.code = result.code || 'CLOUD_ERROR';
      throw err;
    }
    return result.data;
  }).catch(function (err) {
    if (err && err.isFriendly) throw err;
    if (err && err.code && err.code !== 'CLOUD_ERROR') throw err;
    // 云函数执行失败时把原始信息留给控制台，界面只显示可理解的提示
    console.warn('[backend] cloud call failed:', action, err);
    const e = new Error((err && err.message) || '社区暂时连不上，请检查网络后再试');
    e.code = (err && err.code) || 'NETWORK';
    throw e;
  });
}

function uploadImage(filePath) {
  if (!remote) return local.saveImage(filePath);
  const m = String(filePath || '').match(/\.(png|jpg|jpeg|webp)$/i);
  const ext = m ? m[1].toLowerCase() : 'jpg';
  const cloudPath = 'community/' + Date.now() + '_' + Math.random().toString(36).slice(2, 8) + '.' + ext;
  return wx.cloud.uploadFile({ cloudPath: cloudPath, filePath: filePath }).then(function (res) { return res.fileID; });
}

module.exports = {
  call: call,
  uploadImage: uploadImage,
  isRemote: isRemote,
  setRemote: setRemote
};
