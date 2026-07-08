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
