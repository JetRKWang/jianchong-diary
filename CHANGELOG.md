# Changelog

本项目的所有重要变更都会记录在此文件中。

格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [Unreleased]

### Added

- 暂无

## [0.1.0] - 2026-12-16

### Added

- 原生微信小程序「健宠日记」首个可演示版本：把健身打卡与电子宠物「奶酥龙」养成结合，包含登录 / 引导、首页、打卡、计划、宠物屋、商店、成就与图鉴、统计 8 个页面，以及自定义底部导航栏。
- 首次引导：选择蛋外观（奶黄 / 奶白 / 奶金），设置宠物名与称呼，在本地完成初始化。
- 每日任务打卡、撤销与移除；从 15 个动作的任务库快速添加任务；自建动作；记录自由训练。按难度结算奖励（简单 10/10、普通 20/20、困难 40/40 金币与经验）。
- 奖励与连击规则：全勤奖励（+20 金币 / +20 经验）、连续 7 天与 30 天里程碑（200 金币 / 100 经验、1000 金币 / 500 经验）、断签惩罚（连击清零、心情 -15，等级与金币保留）、离线饱食度衰减、跨天归档；饱食度为 0 时金币收益减半。
- 宠物养成：奶酥龙 6 段形态成长（蛋 Lv.1、幼体 Lv.3、成体 Lv.6、进阶体 Lv.11、终极体 Lv.17、传说体 Lv.26），支持喂食 10 种食物、抚摸、改名与服饰穿戴。
- 商店：食物、12 件常驻服饰与 3 件限定款，覆盖帽子 / 上装 / 鞋子 / 配饰 4 个槽位，部分服饰提供金币或心情加成；金币不足时引导去打卡赚金币。
- 计划模板：新手塑形、燃脂减重、居家徒手、跑步进阶、习惯养成 5 套计划，按星期生成每日任务并支持切换。
- 成就与统计：17 项成就的成就墙、6 段形态图鉴、近 12 周打卡热力图，以及连击、打卡天数、完成任务数、累计运动时长与全勤天数统计。
- 本地存档：使用 `wx.Storage` 保存完整存档（存储键 `jianchong_diary_state_v1`，结构版本 1）；提供开发者调试通道 `getApp().debug`。
- 仓库地基：README、MIT LICENSE、CONTRIBUTING、Issue 表单、PR 模板、CODEOWNERS 与 `.gitignore`（忽略微信开发者工具个人本地配置等）。
- CI 轻量校验工作流 `.github/workflows/ci.yml`（job `validate`）：校验仓库内 JSON 合法性、`miniprogram/` 下 JS 语法，以及 `app.json` 页面是否具备 `.js/.json/.wxml/.wxss` 四件套；配置 `protect-main` ruleset 保护 `main`（禁止直推、强推与删除，PR 必须通过 `validate` 且保持线性历史，仅允许 Squash 合并，不强制 approval）。
- 平台能力：Dependabot 配置（每周检查 GitHub Actions 依赖更新）、Dependabot alerts 与 security updates、CodeQL 默认设置代码扫描、Secret scanning、GitHub Pages 文档站 `docs/index.html`。
- CHANGELOG 与 `v0.1.0` 首个发布版本。

### Changed

- 协作说明更新 CI 轻量校验与 `main` 分支保护要求；原本地冒烟测试验证改为在微信开发者工具中人工验证相关页面与交互。

### Removed

- 移除 `_smoke/` 冒烟测试脚本及 README、CONTRIBUTING、PR 模板、Issue 配置中的相关引用。

[Unreleased]: https://github.com/JetRKWang/jianchong-diary/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/JetRKWang/jianchong-diary/releases/tag/v0.1.0
