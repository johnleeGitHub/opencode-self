## Why

TUI 工具调用的输入摘要行和输出全部是单色纯文本：URL、命令、文件路径、查询串没有颜色区分，用户难以一眼辨识关键信息。`@opentui/core` 已提供 `StyledText` + chalk-like 工具（`red/green/blue/underline/link`）和主题色值（`markdownLink` 蓝、`markdownCode` 绿等），但 TUI 工具组件从未接入。Web/桌面 App 的 markdown 渲染里 URL/inline code 已着色，TUI 工具区是空白。

## What Changes

- 新建 `packages/tui/src/util/colorize.ts`：把纯字符串转成 `StyledText`，按 token 类型着色（URL→蓝下划线、命令名→白、参数→青、文件路径→绿、查询串→黄）
- 工具输入摘要行（`InlineTool`/`Shell`/`WebFetch`/`Glob`/`Grep`/`Read`/`Edit` 等）用 colorize 替换单色 `<text>`
- 工具输出（`GenericTool`/`Shell` 输出/`Execute` 错误）也用 colorize 着色：识别输出中的 URL/路径/命令 token
- 复用现有主题色值，不引入新依赖
- 不改卡片密度（另一变更 `tui-compact-cards` 负责）

## Capabilities

### New Capabilities

- `tool-output-colorize`: TUI 工具调用输入摘要与输出按 token 类型着色

### Modified Capabilities

无。

## Impact

- `packages/tui/src/util/colorize.ts` — 新建着色工具
- `packages/tui/src/routes/session/index.tsx` — InlineTool/Shell/GenericTool/WebFetch/Glob/Grep/Read 等组件的 `<text>` 内容
- `packages/tui/src/routes/session/permission.tsx` — 权限对话框里的工具输入展示
- 不影响服务端、Web/桌面 App
