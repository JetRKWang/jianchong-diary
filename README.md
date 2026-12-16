# 健宠日记

> 每天练一练，把它养大

「健宠日记」是一款原生微信小程序，把**健身打卡**和**电子宠物养成**结合在一起。完成训练任务可以获得金币与经验，宠物「奶酥龙」随之升级并进化，经历 6 段形态成长：

| 形态 | 解锁等级 | 说明 |
| --- | --- | --- |
| 🥚 蛋 | Lv.1 | 还在壳里，攒经验就能孵化 |
| 🐣 幼体 | Lv.3 | 刚破壳，头大身小，犄角还是小芽 |
| 🐲 成体 | Lv.6 | 长出真正的犄角，翅膀开始成形 |
| 🐉 进阶体 | Lv.11 | 翅膀完全张开，尾巴抽长 |
| ✨ 终极体 | Lv.17 | 能量光环常驻，星光流转 |
| 👑 传说体 | Lv.26 | 通体鎏金，双层光环加身 |

数据默认只保存在本机 `wx.Storage` 中，不需要注册账号，也没有后端依赖。

## 主要功能

- **首次引导**：选择一颗蛋（奶黄 / 奶白 / 奶金外观种子），给宠物起名并填写称呼，直接进入养成。
- **首页**：展示宠物形象、等级、经验 / 饱食 / 心情条、今日训练进度、当前连击与历史最佳、最近 7 天完成情况，以及打卡 / 统计 / 成就快捷入口；点击宠物可以抚摸。
- **打卡**：今日任务打卡、撤销与移除；从任务库（15 个动作）添加任务；自建动作；记录自由训练。不同难度给予不同金币与经验（简单 10/10、普通 20/20、困难 40/40）。
- **计划**：5 套计划模板（新手塑形、燃脂减重、居家徒手、跑步进阶、习惯养成），按星期自动生成每日任务，支持切换计划并查看周期进度。
- **宠物屋**：查看宠物状态、改名、抚摸；用背包食物喂食（10 种食物，影响饱食度与心情）；在衣柜中穿戴 / 脱下服饰。
- **商店**：分类购买食物、服饰与限定款（12 件常驻服饰 + 3 件限定款，覆盖帽子 / 上装 / 鞋子 / 配饰 4 个槽位，部分服饰提供金币或心情加成）。金币不足时引导去打卡赚金币。
- **成就与图鉴**：17 项成就的成就墙，以及奶酥龙 6 段形态图鉴。
- **统计**：当前连击、最佳连击、打卡天数、完成任务数、累计运动时长、全勤天数，以及近 12 周打卡热力图。
- **养成与时间结算**：打卡触发升级、形态进化、全勤奖励（+20 金币 / +20 经验）与连击里程碑（连续 7 天奖励 200 金币 / 100 经验，连续 30 天奖励 1000 金币 / 500 经验）；支持离线饱食度衰减、跨天归档与断签惩罚（连击清零、心情 -15，等级和金币不受影响）。饱食度为 0 时金币收益减半。
- **调试通道**：开发者工具 Console 中可通过 `getApp().debug` 调用 `maxLevel()`、`coins(n)`、`ownAll()`、`unlockAll()`、`streak(n)`、`fillHistory(n)`、`reset()` 等调试方法。

## 页面一览

| 页面 | 路径 | 说明 |
| --- | --- | --- |
| 登录 / 引导 | `miniprogram/pages/login/` | 选蛋外观、起名，完成本地初始化 |
| 首页 | `miniprogram/pages/index/` | 宠物状态、今日训练、连击、最近 7 天 |
| 打卡 | `miniprogram/pages/checkin/` | 今日任务、任务库、自建动作、自由训练 |
| 计划 | `miniprogram/pages/plan/` | 当前计划进度与计划模板切换 |
| 宠物屋 | `miniprogram/pages/pet/` | 宠物互动、喂食、衣柜穿戴 |
| 商店 | `miniprogram/pages/shop/` | 食物、服饰、限定商品购买 |
| 成就与图鉴 | `miniprogram/pages/achievement/` | 形态图鉴与成就墙 |
| 统计 | `miniprogram/pages/stats/` | 连击与累计数据、近 12 周打卡热力图 |

底部导航使用自定义 `custom-tab-bar`，包含首页、计划、宠物屋、商店 4 个入口；打卡、成就、统计从首页或宠物屋跳转进入。

## 技术栈

- **原生微信小程序**：WXML / WXSS / JavaScript，无第三方框架；自定义组件 `components/pet-view` 负责宠物 6 段形态与服饰渲染。
- **本地存储**：使用 `wx.Storage` 保存完整存档（存储键 `jianchong_diary_state_v1`，结构版本 `SCHEMA_VERSION = 1`），由 `utils/store.js` 统一读写与持久化。
- **无后端**：当前没有服务端与云函数实现。`miniprogram/app.js` 中预留了可选的云开发初始化分支，但默认 `settings.useCloud` 为 `false`、`cloudEnv` 为空，不会触发。
- **冒烟测试**：Node.js 脚本通过内存 `Map` 模拟 `wx` API 驱动 `utils/store.js`、`game.js`、`view.js`、`debug.js`；Python 3 脚本静态检查 `const` 被重新赋值的隐患。不依赖 npm 包或微信开发者工具。

## 目录结构

```text
.
├── .github/
│   ├── ISSUE_TEMPLATE/            # Issue 表单（bug_report.yml / feature_request.yml / config.yml）
│   ├── CODEOWNERS                 # 代码所有者
│   └── PULL_REQUEST_TEMPLATE.md   # PR 描述模板
├── _smoke/                        # 冒烟测试与静态检查脚本
│   ├── check_const.py
│   ├── smoke_debug.js
│   ├── smoke_rules.js
│   └── smoke_store.js
├── miniprogram/
│   ├── app.js / app.json / app.wxss
│   ├── components/pet-view/       # 宠物形象组件
│   ├── custom-tab-bar/            # 自定义底部导航栏
│   ├── pages/
│   │   ├── login/                 # 登录 / 首次引导
│   │   ├── index/                 # 首页
│   │   ├── checkin/               # 打卡
│   │   ├── plan/                  # 计划
│   │   ├── pet/                   # 宠物屋
│   │   ├── shop/                  # 商店
│   │   ├── achievement/           # 成就与图鉴
│   │   └── stats/                 # 统计
│   ├── utils/
│   │   ├── config.js              # 数值与文案配置（形态 / 任务 / 计划 / 食物 / 服饰 / 成就）
│   │   ├── store.js               # 存档状态与业务动作（打卡 / 商店 / 喂食 / 计划 / 跨天等）
│   │   ├── game.js                # 成长 / 奖励 / 衰减 / 计划生成 / 成就判定
│   │   ├── view.js                # 视图模型与统计聚合
│   │   ├── util.js                # 日期、格式化、提示与震动封装
│   │   └── debug.js               # 调试通道
│   └── sitemap.json
├── project.config.json            # 微信开发者工具项目配置（已公开 appid）
├── project.private.config.json    # 个人本地配置，已被 .gitignore 忽略
├── .gitignore
├── CONTRIBUTING.md
├── LICENSE
└── README.md
```

## 导入运行（微信开发者工具）

1. 安装并打开[微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)。
2. 选择「导入项目」，项目目录选择本仓库根目录（包含 `project.config.json` 的目录），不要只选 `miniprogram/`。
3. AppID 说明：
   - `project.config.json` 中的 `appid` 为 `wxf8fe12347ccf5ce6`，用于课程项目的公开配置。
   - 如果该 AppID 无法在你的账号下使用，可以在导入界面选择测试号或填写你自己的小程序 AppID；如修改了 `project.config.json`，请注意不要提交个人 AppID 等本地差异。
   - 开发工具自动生成的 `project.private.config.json` 属于个人本地配置，已被 `.gitignore` 忽略，不会入库，请不要删除本地已有文件。
4. 点击「编译」运行。首次进入会显示登录 / 引导页，选择蛋外观并给宠物起名后即可体验。
5. 所有数据保存在本机存储中，在开发者工具中「清缓存 → 清除数据缓存」或在 Console 调用 `getApp().debug.reset()` 可复位存档。

## 运行冒烟测试

需要本机安装 Node.js 与 Python 3（仅用标准库）。在仓库根目录执行：

```bash
node _smoke/smoke_debug.js      # 调试通道：12 通过
node _smoke/smoke_store.js      # 数据层全链路：38 通过
node _smoke/smoke_rules.js      # 奖励 / 进化 / 断签 / 离线衰减规则：18 通过
python3 _smoke/check_const.py   # 静态检查：OK：无 const 重赋值隐患
```

- 三个 `smoke_*.js` 脚本会建立内存版 `wx` 存根并加载 `miniprogram/utils/*`，路径基于脚本自身目录解析，可在任意工作目录运行。
- `check_const.py` 扫描 `miniprogram/` 下所有 JavaScript 文件中 `const` 声明后被重新赋值的隐患。
- 全部脚本正常时应以退出码 0 结束。

## 贡献

欢迎参与改进！提交代码或 issue 前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)：采用 GitHub Flow，不直接推送 `main`，使用 `feature/xxx`、`fix/xxx` 分支和 Conventional Commits，通过 PR 模板描述改动。缺陷与功能建议请使用仓库的 Issue 模板。

## 许可证

本项目基于 [MIT License](LICENSE) 开源，Copyright (c) 2026 JetRKWang。
