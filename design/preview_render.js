#!/usr/bin/env node
/**
 * 设计走查用：把本项目真实的 WXML / WXSS / 页面 JS 数据渲染成静态 HTML，
 * 再用无头 Edge 截图到 docs/screenshots/。它不参与小程序运行，也不会上传。
 *
 *   node design/preview_render.js            # 生成 HTML + 截图
 *   node design/preview_render.js --html     # 只生成 HTML 供调试
 *
 * 说明：这是近似渲染（rpx→px、自定义 pet-view 展开、原生导航条模拟），
 * 用于检查版式与素材，最终以微信开发者工具真机/模拟器为准。
 */
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const MP = path.join(ROOT, 'miniprogram');
const PREVIEW_DIR = path.join(__dirname, '_preview');
const SHOT_DIR = path.join(ROOT, 'docs', 'screenshots');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PNG_DIR = path.join(__dirname, '_preview', '_tmp');
const HTML_ONLY = process.argv.includes('--html');

// ---------------------------------------------------------------------------
// wx / Page 存根与演示存档
// ---------------------------------------------------------------------------
const mem = new Map();
const pageCalls = { toast: [], modal: [], nav: [] };
global.wx = {
  getStorageSync(k) { return mem.has(k) ? JSON.parse(mem.get(k)) : ''; },
  setStorageSync(k, v) { mem.set(k, JSON.stringify(v)); },
  showToast(o) { pageCalls.toast.push(o.title || ''); },
  vibrateShort() {},
  switchTab(o) { pageCalls.nav.push(o.url); },
  navigateTo(o) { pageCalls.nav.push(o.url); },
  redirectTo(o) { pageCalls.nav.push(o.url); },
  showModal(o) { pageCalls.modal.push(o.title || ''); if (o.success) o.success({ confirm: false, cancel: true }); }
};
const store = require(path.join(MP, 'utils/store.js'));
const game = require(path.join(MP, 'utils/game.js'));
const view = require(path.join(MP, 'utils/view.js'));
const util = require(path.join(MP, 'utils/util.js'));
const CONFIG = require(path.join(MP, 'utils/config.js'));
const debug = require(path.join(MP, 'utils/debug.js'));
let backend = require(path.join(MP, 'utils/backend.js'));

function resetCommunityForPreview() {
  mem.delete('jianchong_community_local_v3');
  ['utils/backend.js', 'utils/local-community.js'].forEach(function (rel) {
    delete require.cache[require.resolve(path.join(MP, rel))];
  });
  backend = require(path.join(MP, 'utils/backend.js'));
  backend.setRemote(false);
}

function loadPage(rel) {
  const full = path.join(MP, rel);
  delete require.cache[require.resolve(full)];
  let cfg = null;
  global.Page = function (c) { cfg = c; };
  require(full);
  if (!cfg) throw new Error('Page() was not called: ' + rel);
  const inst = Object.assign({}, cfg);
  inst.data = JSON.parse(JSON.stringify(cfg.data || {}));
  inst.setData = function (patch, cb) {
    Object.keys(patch || {}).forEach(function (k) { inst.data[k] = patch[k]; });
    if (cb) cb();
  };
  inst.getTabBar = function () { return { setData() {} }; };
  inst.selectComponent = function () { return { bounce() {} }; };
  return inst;
}

function setHistoryPattern() {
  // 最近一周有高有低，比全满格更接近真实用户，也更能看出柱状图与热力图层次
  const rates = [100, 67, 100, 33, 100, 0];
  rates.forEach(function (pct, idx) {
    const d = util.offsetDateStr(util.todayStr(), -(idx + 1));
    const n = 3;
    const doneNum = Math.round(n * pct / 100);
    const tasks = [];
    for (let i = 0; i < n; i++) tasks.push({ name: '训练', icon: '✅', difficulty: 'normal', done: i < doneNum });
    store.state.history[d] = { tasks: tasks, standalone: [], coin: 40, exp: 40, minutes: 30 };
  });
}

async function prepareDemoState() {
  resetCommunityForPreview();
  const account = await backend.call('login', {});
  const accountUser = await backend.call('updateProfile', {
    nickName: '小桃', avatar: 'fox', goal: 'stay_fit',
    bio: '每天动一动，和奶酥龙一起慢慢变好。'
  });
  store.resetAll();
  store.drainEvents();
  store.finishLogin({
    uid: account.user.uid, nickName: accountUser.nickName, avatar: accountUser.avatar,
    goal: accountUser.goal, bio: accountUser.bio,
    petName: '小酥', eggId: 'egg_gold', cloud: false
  });
  store.state.createdAt = Date.now() - 33 * 86400000;
  debug.fillHistory(26);
  debug.streak(12);

  store.setPlan('fatburn');
  store.addTask('squat20');
  const s = store.state;
  s.pet.ownedClothes = game.allGear().map(function (g) { return g.id; });
  s.inventory.foods = { f_riceball: 3, f_milk: 2, f_berries: 1, f_bento: 2, f_banana: 2 };
  s.stats.careDays = 6;
  s.stats.feedCount = 34;
  s.stats.touchCount = 41;
  s.stats.totalTasks = 86;
  s.stats.totalMinutes = 760;
  s.stats.shopCount = 18;
  s.wallet.totalSpent = 2680;

  const tasks = s.today.tasks;
  store.completeTask(tasks[0].uid);
  store.completeTask(tasks[1].uid);
  store.feedPet('f_milk');
  store.touchPet();
  s.stats.careDays = 6;
  store.claimCareGift();

  const notes = [
    { moodKey: 'sunny', text: '今天走满 8000 步，晚风里都是桂花味。小酥一路都在我脚边打转，像一颗会跑的小太阳。' },
    { moodKey: 'calm', text: '晚上做了十分钟拉伸，没有追求强度，只是认真呼吸。慢一点，也是在向前走。' },
    { moodKey: 'miss', text: '加班回来晚了，推开门时小酥已经趴在垫子上等我。被等待的感觉，真好。' }
  ];
  notes.forEach(function (n) { store.addJournalNote(n); });
  store.commit(function (state) {
    const mine = state.journal.filter(function (x) { return x.source === 'user'; });
    const now = Date.now();
    const offsets = [2 * 3600000, 2 * 86400000, 5 * 86400000];
    mine.slice(-3).forEach(function (n, i) {
      n.at = now - offsets[i];
      n.date = util.dateStr(new Date(n.at));
    });
  });
  setHistoryPattern();
  debug.maxLevel(28);
  store.state.pet.exp = 56;
  store.state.pet.hunger = 82;
  store.state.pet.mood = 92;
  store.equip('c_beret');
  store.equip('l_newyear');
  store.equip('c_sneaker');
  store.equip('c_glasses');
  store.state.wallet.coins = 1280;
  store.state.wallet.totalEarned = 3680;
  store.state.wallet.totalSpent = 2680;
  store.state.stats.totalTasks = 86;
  store.state.stats.totalMinutes = 760;
  store.state.stats.feedCount = 34;
  store.state.stats.touchCount = 41;
  store.state.stats.careDays = 7;
  store.state.stats.shopCount = 18;
  store.commit(function () {});
  store.drainEvents();
  const finalState = store.state;
  await backend.call('toggleFollow', { userId: 'u_lizi' });
  await backend.call('toggleFollow', { userId: 'u_yunduo' });
  await backend.call('createPost', {
    topicId: 'show_pet',
    content: '今天给小酥换上了新春斗篷和贝雷帽。它站在窗边认真看夕阳的样子，像一颗会发光的小元宝。',
    images: [],
    pet: view.petSnapshot(finalState),
    workout: view.workoutSnapshot(finalState)
  });
  const hot = await backend.call('listPosts', { tab: 'recommend', page: 0, pageSize: 10 });
  const fav = (hot.items || []).filter(function (p) { return p.id === 'p_demo_pet'; })[0];
  if (fav) {
    await backend.call('toggleLike', { postId: fav.id });
    await backend.call('toggleFavorite', { postId: fav.id });
  }
  return finalState;
}

// ---------------------------------------------------------------------------
// WXML → HTML（只覆盖项目用到的语法子集）
// ---------------------------------------------------------------------------
function escapeHtml(v) {
  return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function parseWxml(src) {
  const root = { type: 'root', tag: '#root', attrs: {}, children: [] };
  const stack = [root];
  let i = 0;
  while (i < src.length) {
    if (src.startsWith('<!--', i)) {
      const commentEnd = src.indexOf('-->', i + 4);
      if (commentEnd < 0) throw new Error('Unclosed WXML comment');
      i = commentEnd + 3;
      continue;
    }
    if (src[i] === '<') {
      let j = i + 1, quote = null;
      for (; j < src.length; j++) {
        const ch = src[j];
        if (quote) {
          if (ch === quote && src[j - 1] !== '\\') quote = null;
        } else if (ch === '"' || ch === "'") {
          quote = ch;
        } else if (ch === '>') break;
      }
      let inside = src.slice(i + 1, j).trim();
      i = j + 1;
      if (inside.startsWith('/')) {
        const tag = inside.slice(1).trim();
        const node = stack.pop();
        if (!node || node.tag !== tag) throw new Error('WXML tag mismatch: expected ' + (node && node.tag) + ' got /' + tag);
        continue;
      }
      const selfClose = inside.endsWith('/');
      if (selfClose) inside = inside.slice(0, -1).trim();
      const nameMatch = inside.match(/^([A-Za-z][\w-]*)/);
      if (!nameMatch) throw new Error('Bad WXML tag near: ' + inside.slice(0, 60));
      const tag = nameMatch[1];
      const rest = inside.slice(nameMatch[0].length);
      const attrs = {};
      const attrRe = /([A-Za-z_:@][\w:.-]*)(?:\s*=\s*"([^"]*)")?/g;
      let m;
      while ((m = attrRe.exec(rest))) attrs[m[1]] = m[2] == null ? '' : m[2];
      const node = { type: 'el', tag: tag, attrs: attrs, children: [] };
      stack[stack.length - 1].children.push(node);
      if (!selfClose) stack.push(node);
    } else {
      let j = src.indexOf('<', i);
      if (j < 0) j = src.length;
      const text = src.slice(i, j);
      if (text.trim()) stack[stack.length - 1].children.push({ type: 'text', text: text });
      i = j;
    }
  }
  if (stack.length !== 1) throw new Error('WXML unclosed tags: ' + stack.map(function (n) { return n.tag; }).join(' > '));
  return root;
}

const exprCache = new Map();
function stripBraces(s) {
  const m = String(s).trim().match(/^\{\{([\s\S]*)\}\}$/);
  return m ? m[1] : s;
}
function evalExpr(expr, scope) {
  let fn = exprCache.get(expr);
  if (!fn) {
    fn = new Function('__scope', 'with (__scope) { return (' + expr + '); }');
    exprCache.set(expr, fn);
  }
  const proxy = new Proxy(scope, {
    has() { return true; },
    get(target, key) {
      if (key === Symbol.unscopables) return undefined;
      return key in target ? target[key] : undefined;
    }
  });
  return fn(proxy);
}
function evalString(s, scope) {
  return String(s).replace(/\{\{([\s\S]*?)\}\}/g, function (_, expr) {
    const v = evalExpr(expr, scope);
    return v == null ? '' : String(v);
  });
}
function rpxToPx(s) {
  return String(s).replace(/(-?\d*\.?\d+)rpx/g, function (_, n) { return (parseFloat(n) * 0.5) + 'px'; });
}
function assetUrl(src) {
  if (!src) return '';
  if (src.startsWith('/assets/')) return pathToFileURL(path.join(MP, src.slice(1).replace(/\//g, path.sep))).href;
  return src;
}

function renderPetView(node, scope) {
  function prop(name, fallback) {
    const raw = node.attrs[name];
    if (raw == null) return fallback;
    return evalString(raw, scope);
  }
  const stageKey = prop('stage-key', 'egg');
  const mood = Number(prop('mood', '70'));
  const hunger = Number(prop('hunger', '80'));
  const eggId = prop('egg-id', 'egg_classic');
  const size = prop('size', 'md');
  let moodKey = 'normal';
  if (hunger <= 0 || mood < 30) moodKey = 'hungry';
  else if (mood >= 70) moodKey = 'happy';
  const isEgg = stageKey === 'egg';
  const variantMap = { egg_classic: 'classic', egg_milk: 'milk', egg_gold: 'gold' };
  const petArt = isEgg
    ? '/assets/pets/egg_' + (variantMap[eggId] || 'classic') + '_' + moodKey + '.png'
    : '/assets/pets/pet_' + stageKey + '_' + moodKey + '.png';
  const outfits = [];
  if (!isEgg) {
    ['coat', 'shoes', 'accessory', 'hat'].forEach(function (slot) {
      const id = prop(slot, '');
      if (id) outfits.push('<img class="pv-layer pv-layer--' + slot + '" src="' + assetUrl('/assets/gear/' + id + '.png') + '">');
    });
  }
  const hostClass = evalString(node.attrs.class || '', scope);
  const animate = prop('animate', 'true') !== 'false';
  return [
    '<div class="pet-view-host ' + hostClass + '">',
    '<div class="pv-wrap pv-size--' + size + '">',
    '<div class="pv-stagebox ' + (animate ? 'is-alive' : '') + '">',
    '<div class="pv-halo"></div>',
    '<img class="pv-pet" src="' + assetUrl(petArt) + '">',
    outfits.join(''),
    '</div></div></div>'
  ].join('');
}

const TAG_MAP = { view: 'div', text: 'span', button: 'button', image: 'img', input: 'input', textarea: 'textarea', 'scroll-view': 'div' };
let postCardTree = null;
function renderPostCard(node, scope) {
  if (!postCardTree) {
    postCardTree = parseWxml(fs.readFileSync(path.join(MP, 'components/post-card/index.wxml'), 'utf8'));
  }
  const post = evalExpr(stripBraces(node.attrs.post || '{{null}}'), scope);
  if (!post) return '';
  const showFollow = node.attrs['show-follow'] != null ? !!evalExpr(stripBraces(node.attrs['show-follow']), scope) : true;
  const st = game.stageOf(Number(post.pet && post.pet.level) || 1);
  const compScope = {
    post: post,
    showFollow: showFollow,
    petStageName: post.pet ? st.name : '',
    petStageTitle: post.pet ? (st.title || '') : ''
  };
  const hostClass = evalString(node.attrs.class || '', scope);
  return '<div class="post-card-host ' + hostClass + '">' + renderChildren(postCardTree.children, compScope, {}) + '</div>';
}

function renderChildren(children, scope, ctx) {
  let out = '';
  let branch = { seen: false, matched: false };
  for (const child of children) {
    if (child.type === 'text') {
      if (!child.text.trim()) continue;
      branch = { seen: false, matched: false };
      out += escapeHtml(evalString(child.text.replace(/^\s+|\s+$/g, ''), scope));
      continue;
    }
    const a = child.attrs || {};
    const conditional = ('wx:if' in a) || ('wx:elif' in a) || ('wx:else' in a);
    if (conditional) {
      let show = true;
      if ('wx:if' in a) {
        show = !!evalExpr(stripBraces(a['wx:if']), scope);
        branch = { seen: true, matched: show };
      } else if ('wx:elif' in a) {
        if (!branch.seen || branch.matched) show = false;
        else { show = !!evalExpr(stripBraces(a['wx:elif']), scope); if (show) branch.matched = true; }
      } else {
        show = branch.seen && !branch.matched;
        if (show) branch.matched = true;
      }
      if (!show) continue;
    } else {
      branch = { seen: false, matched: false };
    }
    if ('wx:for' in a) {
      const list = evalExpr(stripBraces(a['wx:for']), scope) || [];
      const itemName = a['wx:for-item'] || 'item';
      const indexName = a['wx:for-index'] || 'index';
      for (let i = 0; i < list.length; i++) {
        const s = Object.create(scope);
        s[itemName] = list[i];
        s[indexName] = i;
        out += renderElement(child, s, ctx);
      }
    } else {
      out += renderElement(child, scope, ctx);
    }
  }
  return out;
}
function renderElement(node, scope, ctx) {
  const tag = node.tag;
  if (tag === 'block') return renderChildren(node.children, scope, ctx);
  if (tag === 'pet-view') return renderPetView(node, scope);
  if (tag === 'post-card') return renderPostCard(node, scope);
  const a = node.attrs || {};
  const attrs = [];
  const textareaValue = tag === 'textarea' ? (a.value != null ? evalString(a.value, scope) : '') : '';
  for (const key of Object.keys(a)) {
    if (key.startsWith('wx:') || key.startsWith('bind') || key.startsWith('catch') || key.startsWith('data-') || key === 'wx:key') continue;
    if (['class', 'style', 'src', 'placeholder', 'value', 'maxlength', 'type', 'disabled'].indexOf(key) === -1) continue;
    let value = evalString(a[key], scope);
    if (key === 'style') value = rpxToPx(value);
    if (key === 'src') value = assetUrl(value);
    if (key === 'disabled') {
      if (value === 'true') attrs.push('disabled');
      continue;
    }
    if (key === 'value' && tag === 'textarea') continue;
    attrs.push(key + '="' + escapeHtml(value) + '"');
  }
  if (tag === 'scroll-view' && ('scroll-x' in a)) attrs.push('data-scroll-x="1"');
  if (tag === 'image') {
    attrs.push('draggable="false"');
    return '<img ' + attrs.join(' ') + '>';
  }
  if (tag === 'input') return '<input ' + attrs.join(' ') + '>';
  if (tag === 'textarea') {
    // HTML textarea 的内容就是 value
    return '<textarea ' + attrs.filter(function (x) { return !x.startsWith('value='); }).join(' ') + '>' + escapeHtml(textareaValue) + '</textarea>';
  }
  const htmlTag = TAG_MAP[tag] || 'div';
  if (tag === 'button') attrs.push('type="button"');
  return '<' + htmlTag + ' ' + attrs.join(' ') + '>' + renderChildren(node.children, scope, ctx) + '</' + htmlTag + '>';
}

// ---------------------------------------------------------------------------
// CSS / HTML 外壳
// ---------------------------------------------------------------------------
function convertCss(css) {
  css = rpxToPx(css);
  // app.wxss 顶部的 page 选择器前面是注释而不是 }，因此按独立行匹配
  css = css.replace(/(^|\n)(\s*)page(\s*\{)/g, '$1$2body$3');
  return css;
}
function loadCss(pageWxss) {
  const parts = [
    fs.readFileSync(path.join(MP, 'app.wxss'), 'utf8'),
    fs.readFileSync(path.join(MP, pageWxss), 'utf8'),
    fs.readFileSync(path.join(MP, 'components/pet-view/index.wxss'), 'utf8'),
    fs.readFileSync(path.join(MP, 'components/post-card/index.wxss'), 'utf8'),
    fs.readFileSync(path.join(MP, 'custom-tab-bar/index.wxss'), 'utf8')
  ];
  return parts.map(convertCss).join('\n');
}
const PREVIEW_CSS = `
html, body { margin: 0; padding: 0; background: #E6D9CC; }
body { min-width: 375px; }
*, *::before, *::after { animation: none !important; transition: none !important; }
.phone { position: relative; width: 375px; min-height: 100vh; margin: 0 auto; overflow: hidden; background: #F4F0E6; }
.wx-status { height: 22px; padding: 0 16px; display: flex; align-items: center; justify-content: space-between; font-size: 11px; line-height: 22px; font-weight: 700; color: #3A2E27; }
.wx-nav { position: relative; height: 44px; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 600; color: #332A25; border-bottom: 1px solid rgba(100,70,40,.05); }
.wx-nav__back { position: absolute; left: 12px; top: 0; line-height: 44px; font-size: 29px; font-weight: 300; }
.wx-nav__caps { position: absolute; right: 10px; top: 9px; width: 74px; height: 25px; display: flex; align-items: center; justify-content: center; gap: 7px; border: 1px solid currentColor; border-radius: 14px; font-size: 14px; line-height: 1; color: inherit; background: rgba(255,255,255,.25); opacity: .9; }
.wx-nav__caps i { display: block; width: 4px; height: 4px; border-radius: 50%; background: currentColor; }
.wx-nav__caps b { display: block; width: 13px; height: 13px; border: 2px solid currentColor; border-radius: 50%; box-sizing: border-box; }
.tb { position: absolute !important; bottom: 8px !important; }
.tb__safe { height: 0 !important; }
.compose-fab { position: absolute !important; bottom: 76px !important; }
.comment-bar { position: absolute !important; }
.phone img { max-width: 100%; }
button { font-family: inherit; -webkit-appearance: none; appearance: none; }
input, textarea { font-family: inherit; }
input:focus, textarea:focus { outline: none; }
input { border: none; background: transparent; }
textarea { border: none; background: transparent; resize: none; padding: 0; box-sizing: border-box; }
`;

function renderNav(cfg) {
  const navBg = cfg.navBg || cfg.bg;
  const colorStyle = cfg.navLight ? ';color:#F8F7EC' : '';
  return '<div class="wx-status" style="background:' + navBg + colorStyle + '"><span>9:41</span><span>100%</span></div>' +
    '<div class="wx-nav" style="background:' + navBg + colorStyle + '">' +
    (cfg.back ? '<span class="wx-nav__back">‹</span>' : '') +
    '<span>' + escapeHtml(cfg.title) + '</span>' +
    '<span class="wx-nav__caps"><i></i><i></i><i></i><b></b></span></div>';
}
function renderTabbar(selected, bg) {
  if (selected == null) return '';
  const list = [
    ['/assets/tabbar/home', '首页'], ['/assets/tabbar/plan', '计划'],
    ['/assets/tabbar/community', '社区'], ['/assets/tabbar/pet', '宠物屋'], ['/assets/tabbar/me', '我的']
  ];
  return '<div class="tb"><div class="tb__inner">' + list.map(function (x, i) {
    return '<div class="tb__item ' + (i === selected ? 'is-on' : '') + '"><div class="tb__icon-wrap"><img class="tb__icon" src="' +
      assetUrl(x[0] + (i === selected ? '-on' : '') + '.png') + '"></div><div class="tb__text">' + x[1] + '</div></div>';
  }).join('') + '</div><div class="tb__safe"></div></div>';
}

function buildHtml(cfg, page, pageData) {
  const wxml = fs.readFileSync(path.join(MP, cfg.js.replace(/\.js$/, '.wxml')), 'utf8');
  const tree = parseWxml(wxml);
  const body = renderChildren(tree.children, pageData, { cfg: cfg });
  return '<!doctype html>\n<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + escapeHtml(cfg.title) + '</title><style>' + loadCss(cfg.js.replace(/\.js$/, '.wxss')) + PREVIEW_CSS +
    '</style></head><body><div class="phone" style="background:' + cfg.bg + '">' +
    renderNav(cfg) + body + renderTabbar(cfg.selected == null ? null : cfg.selected, cfg.bg) +
    '</div></body></html>';
}

// ---------------------------------------------------------------------------
// 页面场景
// ---------------------------------------------------------------------------
const SCENARIOS = [
  {
    name: '01-login-account', title: '健宠日记', bg: '#173E36', back: false, navLight: true,
    js: 'pages/login/login.js',
    async setup() {
      resetCommunityForPreview();
      store.resetAll(); store.drainEvents();
      const p = loadPage('pages/login/login.js'); p.onLoad();
      p.onPickAvatar({ currentTarget: { dataset: { key: 'fox' } } });
      p.onPickGoal({ currentTarget: { dataset: { key: 'stay_fit' } } });
      p.onNickInput({ detail: { value: '小桃' } });
      return p;
    }
  },
  {
    name: '02-login-pet', title: '健宠日记', bg: '#173E36', back: false, navLight: true,
    js: 'pages/login/login.js',
    async setup() {
      resetCommunityForPreview();
      store.resetAll(); store.drainEvents();
      const p = loadPage('pages/login/login.js'); p.onLoad();
      p.onPickAvatar({ currentTarget: { dataset: { key: 'fox' } } });
      p.onPickGoal({ currentTarget: { dataset: { key: 'stay_fit' } } });
      p.onNickInput({ detail: { value: '小桃' } });
      p.onNext();
      p.onPickEgg({ currentTarget: { dataset: { index: 2 } } });
      p.onPetName({ detail: { value: '小酥' } });
      return p;
    }
  },
  { name: '03-home', title: '健宠日记', bg: '#F4F0E6', back: false, selected: 0, js: 'pages/index/index.js', setup: demoPage },
  { name: '04-community', title: '同好社区', bg: '#F4F0E6', back: false, selected: 2, js: 'pages/community/community.js', setup: demoPage },
  {
    name: '05-post-create', title: '发布动态', bg: '#F4F0E6', back: true, js: 'pages/post-create/post-create.js',
    async setup() {
      return prepareThen('pages/post-create/post-create.js', { topicId: 'today_done' }, async function (p) {
        p.onInput({ detail: { value: '今天第一次完整做完一组训练，小酥在旁边开心地转圈。想问问大家：你们都是怎么把运动变成习惯的？' } });
        p.onToggleWorkout();
      });
    }
  },
  { name: '06-post-detail', title: '动态详情', bg: '#F4F0E6', back: true, js: 'pages/post-detail/post-detail.js',
    async setup() { return prepareThen('pages/post-detail/post-detail.js', { id: 'p_demo_pet' }); } },
  { name: '07-me', title: '我的', bg: '#F4F0E6', navBg: '#173E36', back: false, selected: 4, navLight: true, js: 'pages/me/me.js', setup: demoPage },
  { name: '08-user', title: '同好主页', bg: '#F4F0E6', navBg: '#173E36', back: true, navLight: true, js: 'pages/user/user.js',
    async setup() { return prepareThen('pages/user/user.js', { uid: 'u_yunduo' }); } },
  { name: '09-profile-edit', title: '编辑资料', bg: '#F4F0E6', back: true, js: 'pages/profile-edit/profile-edit.js', setup: demoPage },
  { name: '10-my-content', title: '我的内容', bg: '#F4F0E6', back: true, js: 'pages/my-content/my-content.js',
    async setup() { return prepareThen('pages/my-content/my-content.js', { tab: 'posts' }); } },
  { name: '11-pet-room', title: '宠物屋', bg: '#F4F0E6', back: false, selected: 3, js: 'pages/pet/pet.js', setup: demoPage },
  { name: '12-plan', title: '计划', bg: '#F4F0E6', back: false, selected: 1, js: 'pages/plan/plan.js', setup: demoPage },
  { name: '13-shop', title: '补给商店', bg: '#F4F0E6', back: true, js: 'pages/shop/shop.js',
    async setup() { return prepareThen('pages/shop/shop.js', null, async function (p) { p.refresh('gear'); await sleep(40); }); } },
  {
    name: '14-journal', title: '成长手记', bg: '#F4F0E6', back: true,
    js: 'pages/journal/journal.js',
    async setup() {
      return prepareThen('pages/journal/journal.js', null, async function (p) {
        p.setData({ content: '', charCount: 0, canSave: false, promptIndex: 2 });
        p.refresh();
      });
    }
  },
  { name: '15-achievement', title: '成就与图鉴', bg: '#F4F0E6', back: true, js: 'pages/achievement/achievement.js', setup: demoPage },
  { name: '16-checkin', title: '打卡', bg: '#F4F0E6', back: true, js: 'pages/checkin/checkin.js', setup: demoPage },
  { name: '17-stats', title: '统计', bg: '#F4F0E6', back: true, js: 'pages/stats/stats.js', setup: demoPage }
];
async function prepareThen(js, options, after) {
  await prepareDemoState();
  const p = loadPage(js);
  if (p.onLoad) p.onLoad(options || {});
  if (p.onShow) p.onShow();
  await sleep(220);
  if (after) await after(p);
  return p;
}
async function demoPage() {
  return prepareThen(CURRENT_CFG.js);
}
// 让 demoPage 知道当前场景
let CURRENT_CFG = null;

// ---------------------------------------------------------------------------
// 无头 Edge / CDP 截图
// ---------------------------------------------------------------------------
function sleep(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }
async function waitForEndpoint(port, timeout) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      const r = await fetch('http://127.0.0.1:' + port + '/json/list');
      if (r.ok) {
        const list = await r.json();
        const page = list.filter(function (x) { return x.type === 'page'; })[0];
        if (page && page.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
      }
    } catch (e) { /* not ready */ }
    await sleep(200);
  }
  throw new Error('Edge remote debugging endpoint timeout');
}

async function captureWithEdge(jobs) {
  if (!fs.existsSync(EDGE)) throw new Error('Edge not found: ' + EDGE);
  const port = 9333;
  const profile = path.join(__dirname, '_preview', '_edge_profile');
  fs.mkdirSync(profile, { recursive: true });
  const edge = spawn(EDGE, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=' + port, '--remote-allow-origins=*', '--user-data-dir=' + profile,
    '--force-device-scale-factor=2', 'about:blank'
  ], { stdio: 'ignore' });
  let ws = null;
  try {
    const wsUrl = await waitForEndpoint(port, 15000);
    ws = new WebSocket(wsUrl);
    await new Promise(function (resolve, reject) {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });
    let nextId = 0;
    const pending = new Map();
    const waiters = new Map();
    ws.addEventListener('message', function (ev) {
      let msg;
      try { msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString('utf8')); } catch (e) { return; }
      if (msg.id) {
        const p = pending.get(msg.id);
        if (!p) return;
        pending.delete(msg.id);
        if (msg.error) p.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else p.resolve(msg.result);
      } else if (msg.method && waiters.has(msg.method)) {
        const arr = waiters.get(msg.method);
        waiters.delete(msg.method);
        arr.forEach(function (fn) { fn(msg.params); });
      }
    });
    function send(method, params) {
      return new Promise(function (resolve, reject) {
        const id = ++nextId;
        pending.set(id, { resolve: resolve, reject: reject });
        ws.send(JSON.stringify({ id: id, method: method, params: params || {} }));
      });
    }
    function waitEvent(method, timeout) {
      return new Promise(function (resolve, reject) {
        const timer = setTimeout(function () { waiters.delete(method); reject(new Error('Event timeout: ' + method)); }, timeout || 15000);
        waiters.set(method, [(function (params) { clearTimeout(timer); resolve(params); })]);
      });
    }
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 844, deviceScaleFactor: 2, mobile: true });
    for (const job of jobs) {
      const loaded = waitEvent('Page.loadEventFired', 15000);
      await send('Page.navigate', { url: pathToFileURL(job.html).href });
      await loaded;
      await sleep(250);
      const res = await send('Runtime.evaluate', {
        expression: "Math.ceil(document.querySelector('.phone').getBoundingClientRect().height)",
        returnByValue: true
      });
      const height = res.result.value;
      if (!height || height < 300) throw new Error('Bad page height for ' + job.name + ': ' + height);
      const shot = await send('Page.captureScreenshot', {
        format: 'png', fromSurface: true, captureBeyondViewport: true,
        clip: { x: 0, y: 0, width: 375, height: height, scale: 1 }
      });
      fs.mkdirSync(SHOT_DIR, { recursive: true });
      fs.writeFileSync(path.join(SHOT_DIR, job.name + '.png'), Buffer.from(shot.data, 'base64'));
      console.log('  screenshot', job.name, '375x' + height + ' css px');
    }
  } finally {
    try { if (ws) ws.close(); } catch (e) {}
    try { edge.kill(); } catch (e) {}
  }
}

// ---------------------------------------------------------------------------
async function main() {
  fs.mkdirSync(PREVIEW_DIR, { recursive: true });
  const jobs = [];
  console.log('== 生成页面预览 HTML ==');
  for (const cfg of SCENARIOS) {
    CURRENT_CFG = cfg;
    const page = await cfg.setup();
    if (process.env.PREVIEW_DEBUG) {
      console.log('  data', cfg.name, 'posts=' + (page.data.posts ? page.data.posts.length : '-'),
        'latest=' + (page.data.latestPosts ? page.data.latestPosts.length : '-'),
        'ids=' + ((page.data.posts || page.data.latestPosts || []).map(function (p) { return p.id + '/' + p.authorId; }).join(',')));
    }
    const html = buildHtml(cfg, page, page.data);
    const out = path.join(PREVIEW_DIR, cfg.name + '.html');
    fs.writeFileSync(out, html, 'utf8');
    jobs.push({ name: cfg.name, html: out });
    console.log('  html', cfg.name, (html.length / 1024).toFixed(1) + 'KB');
  }
  if (HTML_ONLY) return;
  console.log('== 无头 Edge 截图 ==');
  await captureWithEdge(jobs);
  console.log('完成 →', SHOT_DIR);
}
main().catch(function (e) { console.error(e); process.exit(1); });
