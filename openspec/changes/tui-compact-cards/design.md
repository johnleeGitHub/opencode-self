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
