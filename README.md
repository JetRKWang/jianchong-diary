# 健宠日记 3.0

基于微信小程序的「健身打卡 + 2D 电子宠物 + 运动同好社区」。这是对 2.0 的全面重构：**新增账号体系、同好社区、发帖 / 晒宠 / 评论 / 点赞 / 收藏 / 关注、个人主页与资料编辑**，并把信息架构、导航和视觉全部换成了新的 **「森林绿 × 荧光青柠」运动手账风**。

相关链接：[在线文档站](https://jetrkwang.github.io/jianchong-diary/)、[CONTRIBUTING.md](CONTRIBUTING.md)、[CHANGELOG.md](CHANGELOG.md)、[LICENSE](LICENSE)。

![健宠日记 3.0 展示图](docs/preview-showcase.png)

## 先看这里

- **不用配置任何东西也能直接导入体验**：默认是「本机体验社区」，会自动创建一个本机账号，并带有 5 位示例同好、8 条示范动态。发帖、晒奶酥龙、评论、点赞、收藏、关注全部可跑通。
- **要让不同微信用户真正互相看到内容**：需要接入微信云开发。步骤见下方「开启多人云社区」，只需填一个环境 ID、建 6 个空集合、部署一个云函数 `api`。
- 主包约 **935.7 KB**（微信主包上限 2 MB）；共 63 张 PNG（24 张宠物精灵、25 张服饰图层、10 张导航图标、4 张社区配图）。
- 旧版 v1 / v2 存档自动迁移到 schema v3，原有宠物、金币、任务、手记等不会丢失。
- 截图见 [docs/screenshots](docs/screenshots)，2D 素材总览见 [docs/assets](docs/assets)。

## 3.0 改了什么

### 1. 全新的信息架构与视觉

- 底部导航改为 **五栏浮岛胶囊**：**首页 / 计划 / 社区 / 宠物屋 / 我的**；商店、手记、成就、统计、私信般的互动页面都从首页 / 我的 / 社区进入。
- 视觉主题从暖奶油橙改成了 **森林绿 `#173E36` + 荧光青柠 `#DDF26F` + 珊瑚橙 `#FF6543` + 米纸底 `#F4F0E6`**：深色英雄卡、粗体编辑感标题、硬朗短阴影、青柠贴纸和胶囊按钮。
- 全部页面跟着新设计系统更新：登录页、首页、社区、发帖、动态详情、我的主页、同好主页、资料编辑、我的动态 / 收藏、宠物屋、计划、商店、手记、成就、打卡、统计；重做了选蛋 / 选头像、输入框、按钮、标签、卡片、空状态与骨架屏。
- 2D 奶酥龙仍是原来的 6 段成长 × 3 种心情、3 款蛋壳、25 套叠穿服饰，并新增 4 张社区场景 / 健身 / 轻食原创插画。

### 2. 账号系统（本机账号 / 微信云账号）

- **两步式注册登录**：选头像（8 个运动系动物头像）→ 起昵称 → 选运动目标（减脂轻身 / 增肌塑形 / 保持活力 / 养成习惯）→ 选蛋壳、给奶酥龙起名 → 进入。
- 新增 **我的主页**：头像、昵称、简介、目标、动态数 / 获赞 / 关注 / 粉丝；训练档案（宠物、今日进度、手记数）；快捷入口。
- 新增 **编辑资料**、**我的动态 / 我的收藏**、**同好主页**、**退出登录**。
- 云模式通过云函数 `api` 的 `WXContext.OPENID` 识别用户，账号资料与社区数据在云数据库；宠物成长进度、手记、金币还是存在本机（不需要把个人养成数据上传）。
- 本机体验模式下账号、资料、社区数据都存在本机 `jianchong_community_local_v3`，功能齐全，适合演示和验收。

### 3. 同好社区

- **8 个话题**：今日练了吗、新手起跑线、撸铁日常、跑起来、健身吃什么、拉伸与恢复、晒晒我的奶酥龙、带宠运动。
- **信息流**：推荐（按赞 / 藏 / 评论热度 + 时间衰减排序）、最新、关注；支持话题筛选、下拉刷新、上滑加载更多。
- **发布动态**：选择话题、最多 500 字、最多 3 张图片；可一键附带：
  - **2D 奶酥龙快照**：当前形态、等级、心情、名字、蛋壳、当前整套穿搭，动态里直接展示 2D 形象；
  - **今日训练快照**：已完成的训练项、分钟数；
  - 也可以只发纯文字 / 图片。
- **动态详情与交流**：点赞、收藏、关注作者、评论、回复某人、删除自己的评论、删除自己的动态；分享卡片可直达动态详情。
- **同好主页**：查看对方资料、目标、获赞 / 关注 / 粉丝，关注或取关，浏览 TA 的全部动态。
- **社区公约**入口、本机体验 / 云社区状态提示。
- 安全边界：客户端不直连数据库；云函数从 `WXContext` 取 openid，校验发帖 / 评论 / 关注的对象与归属；只能删除自己的动态和评论；文本长度、话题、头像、目标、图片数量都会校验；同一账号 10 秒内最多发一条。

### 4. 原有玩法全部保留

| 类别 | 内容 |
| --- | --- |
| 养成 | 6 段形态 × 3 种心情的原创 2D 奶酥龙、3 款蛋壳、25 套叠穿服饰、商店、喂食、摸摸、今日陪伴礼 |
| 打卡 | 29 项任务库（含自建动作）、自由训练、全勤 / 连击 / 进化、7 套计划模板（含办公室舒展、周末活力派） |
| 记录 | 成长手记（自动事件 + 手写 4 种心情）、16 条每日贴士、成就墙 26 项、统计热力图、陪伴档案 |
| 养成数值 | 离线衰减、连击里程碑、金币加成、饥饿惩罚、旧存档迁移等保持原有规则 |

## 目录结构

```text
jianchong-diary/
├─ .github/                                工作流（ci.yml）、Issue 表单、PR 模板、CODEOWNERS
├─ miniprogram/
│  ├─ app.js / app.json / app.wxss         3.0 设计系统 + 五栏导航
│  ├─ assets/
│  │  ├─ pets/                             24 张宠物精灵
│  │  ├─ gear/                             25 张 2D 服饰层
│  │  ├─ tabbar/                           10 张导航图标（5 个 tab × 常态/选中）
│  │  └─ community/                        4 张社区配图（跑步 / 举铁 / 遛宠 / 便当）
│  ├─ components/
│  │  ├─ pet-view/                         2D 宠物（精灵切换 + 服饰叠加 + 抚摸动效）
│  │  └─ post-card/                        通用社区动态卡片
│  ├─ custom-tab-bar/                      五栏浮岛导航
│  ├─ pages/
│  │  ├─ login/                            两步账号注册 / 登录 + 领养
│  │  ├─ index/                            首页
│  │  ├─ community/                        社区信息流（tab）
│  │  ├─ post-create/ post-detail/         发帖 / 动态详情评论
│  │  ├─ me/ user/ profile-edit/           我的 / 同好主页 / 编辑资料
│  │  ├─ my-content/                       我的动态 / 我的收藏
│  │  ├─ plan/ pet/ shop/ checkin/         计划 / 宠物屋 / 商店 / 打卡
│  │  └─ journal/ achievement/ stats/      成长手记 / 图鉴 / 统计
│  └─ utils/
│     ├─ backend.js                        账号 / 社区 API 门面（云 or 本机）
│     ├─ local-community.js                本机体验社区后端（含示例数据）
│     ├─ store.js / game.js / view.js / config.js / util.js / debug.js
├─ cloudfunctions/api/
│  ├─ index.js                             账号 + 社区统一云函数
│  └─ package.json                         wx-server-sdk 依赖
├─ design/                                 素材、社区配图、预览截图、展示图生成脚本
├─ docs/                                   showcase、17 个页面状态预览的整页 / 首屏截图、素材总览与文档站
├─ project.config.json                     微信开发者工具项目配置
├─ .gitignore / .editorconfig
├─ README.md / CODE_STYLE.md / CONTRIBUTING.md / CHANGELOG.md / LICENSE
```

## 快速导入体验（默认本机体验模式）

1. 打开 **微信开发者工具 → 导入项目**，选择仓库根目录（含 `project.config.json`）。
2. 可使用原项目 `wxf8fe12347ccf5ce6` 或换成自己的 AppID / 测试号。**不需要 npm 构建、不需要先配后端**。
3. 首次打开是账号创建第 1 步：选头像、昵称、目标 → 下一步选蛋壳、起名 → 「创建账号 · 开始养它」。
4. 首页会加载 2D 奶酥龙、今日训练、今日陪伴、社区热聊；底部点「社区」查看示例同好和动态，点「＋ 发动态」可以选话题、输入文字、带上自己的奶酥龙和今日训练快照，再选图发布。
5. 想快速看后期效果，Console 里可用原调试通道：`getApp().debug.maxLevel(28)`、`getApp().debug.coins(5000)`、`getApp().debug.ownAll()`、`getApp().debug.reset()`。

> 本机体验模式的数据只在当前手机本地，适合一个人完整验收流程。真正让朋友在各自微信里看到彼此的发帖 / 评论 / 关注，需要继续完成下面「开启多人云社区」。

## 开启多人云社区（真正多账号互通）

前置：使用**自己的**微信小程序 AppID，并且该小程序已开通「云开发」。云开发环境、云函数和数据库必须属于这个 AppID。

1. 在微信开发者工具顶部点 **云开发**，按向导创建一个云环境，复制 **环境 ID**。
2. 打开 `miniprogram/utils/config.js`，找到：
   ```js
   const CLOUD = {
     envId: '',            // ← 把这里改成你的云环境 ID
     functionName: 'api'
   };
   ```
3. 在云开发控制台 → **数据库**，创建以下 6 个集合（名字必须一致）：
   `jc_users`、`jc_posts`、`jc_comments`、`jc_likes`、`jc_favorites`、`jc_follows`。
   权限建议统一选 **「所有用户不可读写 / 仅管理端可读写」**——小程序客户端不直接读写数据库，全部通过云函数访问（云函数拥有管理端权限）。
   建议增加索引：`jc_users.openid`、`jc_posts.authorId`、`jc_comments.postId`、`jc_likes.postId`、`jc_favorites.userId`、`jc_follows.followerId`；数据量还小时不建也能跑，但加上更稳。
4. 在开发者工具里右键 `cloudfunctions/api` → **上传并部署：云端安装依赖**（`wx-server-sdk` 会按 `package.json` 自动安装）。若允许选择环境，请选择第 1 步的同一环境。
5. 重新编译小程序。启动日志会显示 `社区模式：cloud`，社区页顶部徽标会变为「云社区」。
6. 用两个不同的微信号分别打开小程序：各自创建账号 / 发帖 / 评论 / 点赞 / 收藏 / 关注，即可看到真实的多用户社区互动。

注意事项：

- 云数据库无需预先导入任何数据；本地示范同好只在「本机体验模式」出现，避免污染真实云社区。
- `cloudfunctions/api` 覆盖登录、资料读取 / 更新、帖子流、帖子详情、发帖、删帖、点赞、收藏、关注、评论、删评论共 13 个 action，无需再建第二个云函数。
- 当前是轻量社区实现：关系 / 收藏列表单次最多取 100 条，帖子流单次读取上限 100 条后在内存中排序分页；小规模同好社区足够，若公开运营到较大规模，建议继续加数据库索引、基于游标的分页、内容审核（微信内容安全接口）与举报 / 管理员后台。
- 平台侧的注册、备案、类目、隐私保护指引与发布审核，参考 [微信官方：小程序协同工作和发布](https://developers.weixin.qq.com/miniprogram/dev/framework/quickstart/release.html)。本项目只保存输入的昵称 / 自选头像标识 / 简介在本机存档和云数据库，不收集手机号，不请求位置权限。
- 公开上架前请确认 UGC（用户发布内容）相关的平台要求；当前项目已提供社区公约、作者自主删除、输入校验与安全的数据访问边界，但未内置运营级审核后台。

## 可选：重新生成素材 / 页面预览

如需重新生成静态素材或文档图片，可选用以下脚本（需要 Node.js；重新绘制 PNG 或生成展示图还需要 Python 3 与 Pillow）：

```bash
python design/generate_assets.py      # 重绘宠物、服饰、导航图标、4 张社区配图到 miniprogram/assets/
node design/preview_render.js         # 用本机 Edge 无头模式把真实 WXML/WXSS/页面数据渲染成 docs/screenshots/
python design/make_docs_images.py     # 生成 docs/preview-showcase.png 与首屏裁切
```

`docs/screenshots` 是按真实 WXML / WXSS 和页面数据做的静态浏览器近似渲染，用来检查版式和素材；微信开发者工具里的原生输入框、胶囊、导航栏和字体可能有细微差异，最终以实际工具 / 真机为准。微信开发者工具的实际模拟器 / 真机预览需在本机登录后打开项目确认。

## 页面预览

- [总览展示图](docs/preview-showcase.png)
- 账号：[创建账号第 1 步](docs/screenshots/01-login-account.png) · [选蛋第 2 步](docs/screenshots/02-login-pet.png) · [编辑资料](docs/screenshots/09-profile-edit.png)
- 首页与社区：[首页](docs/screenshots/03-home.png) · [同好社区](docs/screenshots/04-community.png) · [发布动态](docs/screenshots/05-post-create.png) · [动态详情](docs/screenshots/06-post-detail.png)
- 我的：[我的主页](docs/screenshots/07-me.png) · [同好主页](docs/screenshots/08-user.png) · [我的动态 / 收藏](docs/screenshots/10-my-content.png)
- 原有玩法：[宠物屋](docs/screenshots/11-pet-room.png) · [计划](docs/screenshots/12-plan.png) · [补给商店](docs/screenshots/13-shop.png) · [成长手记](docs/screenshots/14-journal.png) · [成就与图鉴](docs/screenshots/15-achievement.png) · [打卡](docs/screenshots/16-checkin.png) · [统计](docs/screenshots/17-stats.png)
- 素材：[宠物精灵总览](docs/assets/pets-preview.png) · [服饰叠加总览](docs/assets/gear-preview.png)

## 兼容性与边界

- **存档**：沿用 `jianchong_diary_state_v1` 本地存储 key；schema 升到 `3`，旧 v1/v2 存档自动补齐 `user.avatar/goal/uid` 与 3.0 字段。
- **数据归属**：云模式下账号资料、动态、评论、点赞、收藏、关注在云数据库；宠物成长、手记、金币停留在本机。换设备登录同一账号会看到云资料和社区内容，但本机宠物档案不会自动跟过去（如需多端同步，可继续把 `store.state` 接入云存档）。
- **退出登录**：只清除登录态，不删除当前手机的宠物与手记。
- **原创性**：宠物、服饰、图标、社区配图均由 `design/generate_assets.py` 使用 Pillow 从零绘制，没有外部商业素材或字体文件。
- **本地体验社区为演示数据**：示例同好和帖子只在本机模式出现；公开上线请使用云开发模式并遵守平台对 UGC 的审核与备案要求。
