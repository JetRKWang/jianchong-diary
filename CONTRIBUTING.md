# 贡献指南

感谢你关注「健宠日记」！这是一个课程项目，协作流程以清晰、轻量为原则，不额外增加复杂环节。

## 1. 分支与合并：GitHub Flow

- `main` 始终保持可运行，**不要直接向 `main` 推送**。
- 每个改动都从最新的 `main` 拉一个短生命周期分支：
  - 新功能：`feature/xxx`，例如 `feature/workout-reminder`
  - 问题修复：`fix/xxx`，例如 `fix/streak-reset`
  - 文档或其他杂项也可使用 `docs/xxx`、`chore/xxx`
- 通过 Pull Request（PR）合并到 `main`，合并后删除已合并分支，并同步最新 `main`。

```bash
git switch main
git pull
git switch -c feature/xxx
```

## 2. 提交信息：Conventional Commits

提交信息使用 `<type>(<scope>): <简短中文描述>` 格式，`scope` 可省略。

常用 `type`：

| type | 用途 |
| --- | --- |
| `feat` | 新功能 |
| `fix` | 修复缺陷 |
| `docs` | 文档变更 |
| `refactor` | 不改变行为的重构 |
| `test` | 新增或修改测试 |
| `chore` | 构建、配置、依赖、仓库杂项 |

中文示例：

```text
feat(checkin): 支持撤销今日打卡
fix(store): 修复跨天归档后今日任务未重建的问题
docs(readme): 补充微信开发者工具导入与运行说明
refactor(game): 拆分成就判定与奖励计算逻辑
test(pet): 补充宠物等级边界用例
chore: 忽略微信开发者工具的个人本地配置
```

## 3. Pull Request

- **一个 PR 只做一件事**，避免把无关改动混在一起，方便审查与回滚。
- PR 描述请使用仓库的 [PR 模板](.github/PULL_REQUEST_TEMPLATE.md)，写清：解决什么问题、为什么这样改、怎么测、是否有破坏性变更、关联 issue。
- 如果改动尚未完成但希望提前征求意见，可以先开 **Draft PR**（可选），完成后再标记为 Ready for review。
- 涉及界面或交互的改动，请在微信开发者工具中确认运行正常，并附上操作说明或截图。
- 修改 `miniprogram/utils/config.js` 中的数值时，请说明调整原因，并在微信开发者工具中人工验证相关页面与交互。
- PR 会自动运行 CI 轻量校验（job `validate`：JSON 合法性、JS 语法与页面结构），必须通过后才能合并。
- `main` 已开启分支保护：禁止直接 push、force push 和删除分支；改动需经 PR 且通过 `validate` 校验，保持线性历史并使用 Squash 合并。当前不强制要求 approval（单人可自审合并），仍鼓励队友之间互相 review。

## 4. Issue

- 报告缺陷或提出功能建议前，请先搜索是否已有类似 issue。
- 使用仓库的 Issue 模板填写，尽量提供复现步骤、运行环境与期望结果。

## 5. 轻量协作约定

- 这是课程项目，保持务实：小步提交、小 PR、及时沟通。
- 评审意见以解决问题为目标；有分歧时优先在 PR 或 issue 中说明取舍。
- 不需要为了形式追求过度拆分或过度流程化。
