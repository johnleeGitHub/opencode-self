# Comet Design Handoff

- Change: tui-compact-cards
- Phase: design
- Mode: compact
- Context hash: 79abad827b5a0019b622046b741d07cea13f1d7a87c98c7333aad195f131ff18

Generated-by: comet-handoff.sh

OpenSpec remains the canonical capability spec. This handoff is a deterministic, source-traceable context pack, not an agent-authored summary.

## openspec/changes/tui-compact-cards/proposal.md

- Source: openspec/changes/tui-compact-cards/proposal.md
- Lines: 1-26
- SHA256: b8aef0ff8747f1cb69223a84fa76999da87a6edd4ba6912ee5e2490d6bbf55b1

```md
## Why

TUI 工具调用卡片（BlockTool）占用纵向空间过大：每个大卡片固定 marginTop(1)+paddingTop(1)+paddingBottom(1) 三行空白 + 标题行 + 子元素间 gap=1，Edit/Write 无折叠上限、ApplyPatch 每文件一张卡片叠加。一屏能看到的对话内容被工具卡片挤占，长会话里尤其明显。现有 `showDetails` 是"全显/全隐"二选一，没有"默认紧凑、按需展开"的中间档。

## What Changes

- 压缩 `BlockTool`（`packages/tui/src/routes/session/index.tsx:1998-2048`）的 padding/margin/gap 留白
- 为 Edit/Write/Shell/ApplyPatch/TodoWrite/Question 等大卡片增加"默认折叠"模式：折叠态只显示标题 + 2-3 行内容预览，点击展开完整内容
- 折叠态沿用 `collapseToolOutput`（`packages/tui/src/util/collapse-tool-output.ts`）的截断逻辑，预览行数统一为 2-3 行
- 不改 InlineTool（已紧凑）、不改着色（另一变更负责）、不改 GenericTool 的 `showGenericToolOutput` 开关语义

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `tool-cards`: 增加"卡片密度/折叠"行为约束——大卡片默认紧凑折叠态，预览 2-3 行，点击展开

## Impact

- `packages/tui/src/routes/session/index.tsx` — `BlockTool` 组件及 Shell/Edit/Write/ApplyPatch/TodoWrite/Question 渲染分支
- `packages/tui/src/util/collapse-tool-output.ts` — 预览行数参数
- 不影响服务端、Web/桌面 App、SDK
```

## openspec/changes/tui-compact-cards/design.md

- Source: openspec/changes/tui-compact-cards/design.md
- Lines: 1-48
- SHA256: 5a757dfef8c15dfc1d8e26a0aeb2208e9504bd7eff628f9f1a7cf75d6601aa6c

```md
## Context

TUI 工具卡片渲染集中在 `packages/tui/src/routes/session/index.tsx`。大卡片用 `BlockTool`（1998-2048 行），小工具用 `InlineTool`（1840 行）。`BlockTool` 固定 marginTop(1)+paddingTop(1)+paddingBottom(1)+gap(1)，Edit/Write/ApplyPatch 无折叠上限。折叠工具 `collapseToolOutput`（`util/collapse-tool-output.ts`）只截断输出文本，不影响卡片骨架。`showDetails`（index.tsx:258）是全显/全隐，`showGenericToolOutput`（index.tsx:263）只对 generic 兜底工具生效。

## Goals / Non-Goals

**Goals:**
- 大卡片（Edit/Write/Shell/ApplyPatch/TodoWrite/Question）默认折叠态占 ~4 行：标题 1 行 + 预览 2-3 行
- 点击展开看完整内容，再点击折叠
- 压缩 BlockTool 骨架留白（marginTop/paddingTop/paddingBottom/gap）

**Non-Goals:**
- 不改 InlineTool（已紧凑）
- 不改着色（另一变更 `tui-tool-colorize` 负责）
- 不改 `showDetails` 的全显/全隐语义
- 不改 GenericTool 的 `showGenericToolOutput` 开关

## Decisions

### D1: 折叠态由"组件级 signal"控制，不复用 showDetails
- **选择**：在 `BlockTool` 内部加一个 `createSignal(false)` 的 `expanded` 状态，默认 false
- **理由**：`showDetails`（kv.signal）是全局全显/全隐，不适合"逐卡片展开"。折叠态是每张卡片的局部交互
- **备选**：复用 `showDetails` 加三档（hide/compact/full）—— 改动面大、影响 InlineTool，放弃

### D2: 预览行数统一 3 行，用 collapseToolOutput
- **选择**：折叠态调 `collapseToolOutput(content, 3)`，超出显示 "…" + 提示
- **理由**：复用现有折叠工具，预览行数一致（Edit diff/Shell 输出/Write 文件都 3 行）
- **备选**：每个工具自定义预览行数 —— 一致性差，放弃

### D3: 骨架留白压缩
- **选择**：`marginTop` 1→0、`paddingTop` 1→0、`paddingBottom` 1→0、`gap` 1→0；保留左竖线 border 和 paddingLeft=2
- **理由**：去掉 3 行空白 + 子元素间 gap，单卡片省 ~4 行
- **备选**：只去 marginTop 保留 padding —— 省 1 行，效果不明显

### D4: Edit/Write 的 diff/文件内容也走折叠
- **选择**：Edit 的 `<diff>` 和 Write 的 `<code>` 在折叠态只渲染前 3 行
- **理由**：Edit 卡片目前无折叠上限，是占地大户
- **备选**：Edit/Write 保持完整（只压缩骨架）—— diff 大时仍占地，不达标

### D5: 标题行保留但压缩
- **选择**：保留标题行（"# Edit foo.ts"），但 paddingLeft 3→1，与内容紧凑
- **理由**：标题是辨识工具类型的关键，不能去掉

## Risks / Trade-offs

- [折叠态看不到完整 diff，用户需多一步点击] → 预览 3 行足够判断改了什么，且 `showDetails` 关掉才是"完全隐藏"的退路
- [ApplyPatch 每文件一卡片，折叠后仍多张] → 折叠后每张 ~4 行，N 文件 = 4N 行，比原来 ~15N 行已大幅改善
- [collapseToolOutput 对 diff 截断可能切在 hunk 中间] → 可接受，展开看完整；预览只求"瞥一眼"
```

## openspec/changes/tui-compact-cards/tasks.md

- Source: openspec/changes/tui-compact-cards/tasks.md
- Lines: 1-24
- SHA256: 83a423fb94c0914d559d395ee83978c6645d408deb1bb3547326de8d6abbc92a

```md
## 1. 压缩 BlockTool 骨架留白

- [ ] 1.1 修改 `BlockTool`（index.tsx:1998-2048）：marginTop 1→0、paddingTop 1→0、paddingBottom 1→0、gap 1→0
- [ ] 1.2 标题行 paddingLeft 3→1，保持与内容紧凑
- [ ] 1.3 验证：`bun dev` 启动 TUI，跑一次 Edit 调用，确认卡片骨架留白减少且布局不破

## 2. 大卡片默认折叠态

- [ ] 2.1 在 `BlockTool` 加 `expanded` signal（`createSignal(false)`），点击 box 切换
- [ ] 2.2 折叠态调 `collapseToolOutput(content, 3)` 截断为 3 行预览 + "…"
- [ ] 2.3 展开态渲染完整内容（diff/code/output）
- [ ] 2.4 Edit：折叠态 diff 只显前 3 行；展开显完整 diff
- [ ] 2.5 Write：折叠态 code 只显前 3 行；展开显完整文件
- [ ] 2.6 Shell：折叠态沿用 maxLines=3（原 10）；展开显完整输出
- [ ] 2.7 ApplyPatch：每文件卡片各自折叠态；展开显该文件 diff
- [ ] 2.8 TodoWrite/Question：折叠态预览；展开显完整

## 3. 验证

- [ ] 3.1 单卡片折叠态高度 ≤ 4 行（标题 + 3 预览）
- [ ] 3.2 点击展开/折叠交互正确
- [ ] 3.3 `showDetails` 关闭时已完成的卡片仍整体隐藏（不受折叠影响）
- [ ] 3.4 InlineTool 行为不变
- [ ] 3.5 跑 TUI 冒烟：长会话里多张卡片叠加，一屏可见对话内容明显增多
```

## openspec/changes/tui-compact-cards/specs/tool-cards/spec.md

- Source: openspec/changes/tui-compact-cards/specs/tool-cards/spec.md
- Lines: 1-21
- SHA256: 424ccb87d2de90cc7b7a94f0658ed10a21763a657d1431d43774848283e290a3

```md
## MODIFIED Requirements

### Requirement: 工具调用卡片
OpenCode SHALL 以结构化卡片渲染工具调用结果，编辑前显示 staged diff。大卡片（Edit/Write/Shell/ApplyPatch/TodoWrite/Question）默认以紧凑折叠态渲染，显示标题 + 2-3 行内容预览；用户点击可展开查看完整内容，再次点击折叠。卡片骨架留白 SHALL 最小化，不得因 padding/margin/gap 占用超过必要的纵向空间。

#### Scenario: 工具调用结果展示
- **WHEN** 工具执行完成
- **THEN** 结果以结构化卡片展示，区分于普通文本消息

#### Scenario: 大卡片默认折叠
- **WHEN** Edit/Write/Shell/ApplyPatch/TodoWrite/Question 工具调用渲染
- **THEN** 卡片默认折叠态显示标题行 + 2-3 行内容预览，总高度不超过 ~4 行

#### Scenario: 点击展开完整内容
- **WHEN** 用户点击折叠态卡片
- **THEN** 卡片展开显示完整 diff/输出/文件内容
- **AND** 再次点击回到折叠态

#### Scenario: 骨架留白压缩
- **WHEN** 任一卡片渲染
- **THEN** BlockTool 的 marginTop/paddingTop/paddingBottom/gap 不超过 0，保留左侧竖线和内容 paddingLeft
```

