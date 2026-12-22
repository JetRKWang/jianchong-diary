# 健宠日记 3.0 · 小组代码规范

第 17 组（软件工程 2404 班）· 版本 3.0 · 适用目录：`miniprogram/`、`cloudfunctions/`、`design/`

## 1. 分层与依赖方向

```
pages/ + components/  ──调用──▶ utils/view.js（纯展示派生）
        │                              ▲
        └──调用──▶ utils/store.js（唯一写入口）──▶ utils/game.js（纯规则）
                        │                              │
                        └──持久化──▶ wx storage      └──只读──▶ utils/config.js（唯一数据契约）
账号 / 社区：pages ──▶ utils/backend.js ──▶ utils/local-community.js（本机体验）
                                           └─▶ wx.cloud.callFunction('api') ─▶ cloudfunctions/api/index.js
```

1. **规则与配置分离**：数值、文案、任务、商品、话题都放 `utils/config.js`，业务代码不得硬编码魔法数字（布局尺寸不在此限）。
2. **页面不直接改 `store.state`**：所有写入通过 `store` 暴露的业务函数；页面只能读 `view.build(state)` 的派生结果，或调用 `store`/`backend`。
3. **`game.js` 保持纯函数**：不调用 `wx`、不读写存储、不 `setData`，便于 Node 直接做白盒测试。
4. **`store.js` 是唯一持久化入口**：通过 `commit(mutator)` 完成「改数据 → 成就检查 → 视图 → 落盘 → 广播」。
5. **账号 / 社区客户端不直连数据库**：仅 `backend.call`；云函数从 `WXContext.OPENID` 取身份，不信任客户端传来的 uid 作为作者。
6. 新模块须说明归属（页面、组件、域工具、测试），不得跨层反向依赖（如 `utils/` 不得 require `pages/`）。

## 2. 命名

| 类别 | 约定 | 示例 |
| --- | --- | --- |
| 文件名 | 小写，页面/工具同名；页面四件套齐全 | `community.js/.json/.wxml/.wxss` |
| 函数、变量 | lowerCamelCase，动词开头 | `buildDailyTasks`、`toggleFavorite` |
| 布尔量 | `is/has/can/attach` 前缀或 `done` 等状态词 | `isMine`、`canSubmit`、`attachPet` |
| 配置常量 | UPPER_SNAKE_CASE，集中 `config.js` | `TOPICS`、`POST_MAX`、`CLOUD` |
| 事件处理 | `onXxx`；页面跳转 `goXxx` | `onTapTab`、`goCreate` |
| 存储 / 集合 | `jianchong_*`；云集合 `jc_*` | `jianchong_community_local_v3`、`jc_posts` |
| 样式类 | BEM 缩写 + `is-*` 状态；rpx 布局 | `pc__action is-active`、`tb__item` |

## 3. 格式

- UTF-8、2 空格缩进、LF；`const` 优先、需要重赋值才 `let`，**禁止 `var`**。
- 每条语句以分号结尾；字符串用单引号（JSON 必须双引号）；对象字面量不写尾随逗号。
- 单行建议 ≤120 列。`config.js` 数据表、测试用例名/长断言文本可例外；其他文件新增超长行应在走查中说明。
- 函数保持单一职责；页面函数只编排调用，超过约 80 行的处理应拆为域函数或辅助函数。
- 注释解释「为什么 / 契约 / 边界」，不复述显而易见的赋值；TODO 必须带负责人与期限，当前 `TODO/FIXME=0`。
- 不在页面写 `console.log`。诊断日志仅允许集中在 `app.js` 启动、`backend.js` 降级、`store.js` 持久化失败、云函数入口与本地社区持久化失败处。

## 4. 数据与接口约定

1. 写操作返回 `{ ok: true, ... }` 或 `{ ok: false, msg: '可直接展示的中文提示' }`，页面不得对失败结果无条件弹成功提示。
2. 列表项通过 `view.decoratePost` / `decorateComment` 补齐主题、时间、头像等展示字段；组件只消费装饰后的数据。字段用布尔 `liked/favorited/isFollowing/isMine`。
3. 持久化对象必须有 `version`（当前 `SCHEMA_VERSION = 3`）；新增字段在 `store.migrate()` 补默认值，不删除旧字段。
4. 时间统一存毫秒时间戳或 `YYYY-MM-DD`（按用户本地日期）；显示文案由 `view.socialTime` 生成，存储层不做展示文案。
5. 云函数 action 的出入参集中维护在 `cloudfunctions/api/index.js` 的 `ACTIONS`；客户端只通过 `backend.call(action, payload)` 调用。新增 action 必须同步 README。

## 5. 安全与隐私

- 昵称 ≤16、简介 ≤60、动态正文 ≤500、评论 ≤200、图片 ≤3（客户端+云函数双重校验）；不采集手机号/定位。
- 只能在资源属主身份下删除：动态/评论删除在云函数按 openid 对应的 uid 检查；关注不能关注自己；点赞/收藏计数由云函数增量并校验实体存在。
- 云环境 ID、数据库环境配置可以公开；任何密钥、token、AppSecret、用户隐私数据不得入 Git。`project.private.config.json` 只保留本地非敏感设置。
- 本地体验模式明确标识「本机体验社区」；云模式由 `CONFIG.CLOUD.envId` 开启，缺省自动回退，不让用户白屏。

## 6. UI / 可访问性

- 颜色只从设计令牌/页面主题取（森林绿 `#173E36`、青柠 `#DDF26F`、珊瑚 `#FF6543`、纸底 `#F4F0E6`）；浅底配深字、深底配浅字，主按钮最低对比度 4.5:1 目标。
- 可点击区域至少 44px（88rpx）等效；主要按钮要有按下态/禁用态（`disabled` 或 `btn--disabled`）。
- 列表必须有 `wx:key`；加载/空/错误三态均需有反馈；图片有 `mode="aspectFill"` 与固定容器，避免跳动。
- 提交类操作必须有防重复标记（`submitting`/`pending`）；异步回调必须重新读取最新数据。
- 文案语气友善、可恢复；不要在用户失败时指责（例：「金币不够，去打个卡吧」）。

## 7. 测试规范

- 纯规则 / 状态机用例可在本地用 Node 直接验证；页面级可用 `Page`/`wx` 存根；云函数可用内存数据库模拟，不访问真实环境。
- 每个已修复缺陷建议补 ≥1 条回归用例，断言名称说明行为；测试输出可解析为「通过数 / 失败数」，进程退出码须与失败一致。
- 采用 Node 24 内置 `node:test` + `node:assert/strict`，不引第三方运行依赖。
- 不提交临时 `_preview/` 渲染缓存、绝对路径、依赖包或私有环境信息。

## 8. Git 协作

- 分支：`main` 为稳定主线；个人/功能分支 `feat/<模块>`、`fix/<缺陷号>`、`docs/<文档>`。合并前通过 CI 轻量校验（`validate`），并在微信开发者工具中人工验证相关页面。
- 提交信息使用 Conventional Commits：`feat(scope): ...`、`fix(scope): ...`、`test(scope): ...`、`docs(scope): ...`；一个提交只做一件事，说明动机与影响。
- 提交前检查：通过 CI 轻量校验（JSON 合法性、JS 语法、页面四件套结构）并在微信开发者工具中人工验证相关页面；不提交 `design/_preview/`、`*.log` 原始大文件等。
- 版本号：小程序发布 `MAJOR.MINOR`（2.0 → 3.0），文档编号沿用 `JC-*-001` 并用版本后缀区分。
- 远端：`origin` 指向 GitHub（`main` 跟踪 `origin/main`）；合入记录以 PR 与 `CHANGELOG.md` 为准。

## 9. 代码走查规则

功能实现与合并前建议做四类走查：① 静态机器检查（语法、JSON、WXML 标签/事件、资源）；② 交叉走读（非作者看业务分支与边界）；③ 缺陷登记与修复回归；④ 文档—代码一致性核对。

本规范由第 17 组共同约定：陈明焱（组长）维护，王崇烨、林鑫喆执行并交叉检查。
