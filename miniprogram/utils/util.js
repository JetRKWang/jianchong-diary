// utils/util.js —— 通用工具函数

function pad(n) {
  return n < 10 ? '0' + n : '' + n;
}

/** Date -> 'YYYY-MM-DD' */
function dateStr(d) {
  const dt = d || new Date();
  return dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
}

/** 'YYYY-MM-DD' -> Date（iOS 需要显式补全时间，否则 Invalid Date） */
function parseDate(str) {
  if (!str) return new Date();
  const p = String(str).split('-');
  return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
}

function todayStr() {
  return dateStr(new Date());
}

function yesterdayStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dateStr(d);
}

/** 两个日期字符串相差的天数（b - a） */
function dayDiff(aStr, bStr) {
  const a = parseDate(aStr);
  const b = parseDate(bStr);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

function offsetDateStr(baseStr, offsetDays) {
  const d = parseDate(baseStr);
  d.setDate(d.getDate() + offsetDays);
  return dateStr(d);
}

/** 0 = 周日 ... 6 = 周六 */
function weekdayIndex(str) {
  return parseDate(str).getDay();
}

const WEEK_CN = ['日', '一', '二', '三', '四', '五', '六'];

function weekdayCN(str) {
  return WEEK_CN[weekdayIndex(str)];
}

function clamp(v, min, max) {
  if (isNaN(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function round1(v) {
  return Math.round(v * 10) / 10;
}

/** 分钟 -> '1小时20分' */
function formatMinutes(m) {
  const v = Math.max(0, Math.round(m || 0));
  if (v < 60) return v + ' 分钟';
  const h = Math.floor(v / 60);
  const rest = v % 60;
  return rest ? h + ' 小时 ' + rest + ' 分' : h + ' 小时';
}

let toastTimer = null;
function toast(title, icon) {
  wx.showToast({ title: title, icon: icon || 'none', duration: 1600 });
}

function haptic(type) {
  try {
    wx.vibrateShort({ type: type || 'light' });
  } catch (e) {
    /* 部分设备不支持，忽略 */
  }
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

let counter = 0;
function uid(prefix) {
  counter += 1;
  return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + counter;
}

/** 数字滚动/千分位 */
function comma(n) {
  return String(n == null ? 0 : n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function percent(a, b) {
  if (!b) return 0;
  return clamp(Math.round((a / b) * 100), 0, 100);
}

module.exports = {
  pad,
  dateStr,
  parseDate,
  todayStr,
  yesterdayStr,
  dayDiff,
  offsetDateStr,
  weekdayIndex,
  weekdayCN,
  WEEK_CN,
  clamp,
  round1,
  formatMinutes,
  toast,
  haptic,
  clone,
  uid,
  comma,
  percent
};
