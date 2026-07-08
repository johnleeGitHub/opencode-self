# Comet Design Handoff

- Change: tui-tool-colorize
- Phase: design
- Mode: compact
- Context hash: 9537df927d8ab2fb61c5dfd5dbdf9419a2d4d31f816e5f637cbeefbffea9941f

Generated-by: comet-handoff.sh

OpenSpec remains the canonical capability spec. This handoff is a deterministic, source-traceable context pack, not an agent-authored summary.

## openspec/changes/tui-tool-colorize/proposal.md

- Source: openspec/changes/tui-tool-colorize/proposal.md
- Lines: 1-28
- SHA256: f064052a7fba60a345ca278ada4b301b1054f8d8b685c0a0d4ab109baed40ed7

```md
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
```

## openspec/changes/tui-tool-colorize/design.md

- Source: openspec/changes/tui-tool-colorize/design.md
- Lines: 1-48
- SHA256: 3655383f3281a3697b887fccecf6863bc66bc2d096206dd87ea1ee09f477ae99

```md
## Context

TUI 工具渲染在 `packages/tui/src/routes/session/index.tsx`。所有工具的 `<text>` 元素都传纯字符串 + 单个 `fg`，`StyledText` 能力未被使用。`@opentui/core` 导出 `StyledText` 类型和 chalk-like 构造器（`red/green/blue/yellow/cyan/underline/link/t` 模板），`<text content={StyledText}>` 原生支持多色块。主题（`packages/tui/src/theme/index.ts`）已定义 `markdownLink`（蓝）、`markdownCode`（绿）、`syntaxString`、`syntaxKeyword` 等色值。`input()` 辅助（index.tsx:2624）把参数拼成 `[key=value]` 平铺串。permission.tsx 同样用单色 `<text>` 展示工具输入。

## Goals / Non-Goals

**Goals:**
- 工具输入摘要行：URL 蓝+下划线、命令名白、参数青、文件路径绿、查询串黄
- 工具输出：识别其中的 URL/路径/命令 token 着色
- 复用主题色值，不引入新依赖
- permission 对话框同步着色

**Non-Goals:**
- 不改卡片密度（`tui-compact-cards` 负责）
- 不做完整 ANSI 解析转 StyledText（Shell 已 stripAnsi，按纯文本正则匹配 token）
- 不做代码语法高亮（`<code>` tree-sitter 已覆盖）

## Decisions

### D1: 新建 colorize util，返回 StyledText
- **选择**：`packages/tui/src/util/colorize.ts` 导出 `colorizeToolInput(text): StyledText` 和 `colorizeToolOutput(text): StyledText`
- **理由**：复用 `@opentui/core` 的 `t` 模板/`fg`/`underline` 构造器，统一入口
- **备选**：每个工具组件内联着色 —— 重复逻辑，放弃

### D2: token 识别用正则，不做 AST
- **选择**：正则匹配 URL（`https?://`）、文件路径（`/[\w./-]+` 或 `./`）、命令名（行首词）、shell 参数（`--flag`/`-f`）
- **理由**：工具摘要行结构固定，正则够用；输出文本是自由文本，AST 不现实
- **备选**：引入 shiki/highlight.js —— 重依赖、启动慢，放弃

### D3: 色值映射复用主题
- **选择**：URL→`theme.markdownLink`（蓝）+ underline；命令名→`theme.text`（白）；参数→`theme.markdownLinkText`（青）；路径→`theme.markdownCode`（绿）；查询串→`theme.markdownEmph`（黄）
- **理由**：与 markdown 渲染视觉一致，无新色值
- **备选**：自定义新色值 —— 增加主题维护成本

### D4: 输出着色范围
- **选择**：GenericTool/Shell/Execute 输出调 `colorizeToolOutput`，识别 URL/路径
- **理由**：输出里 URL/路径最有辨识价值；命令参数在输出里语义不明，不着色
- **备选**：输出全部按 token 着色 —— 误判多，放弃

### D5: permission 对话框同步
- **选择**：permission.tsx 的 bash/webfetch/glob/grep/read 行用 colorize
- **理由**：与主对话区视觉一致

## Risks / Trade-offs

- [正则误判：路径正则可能匹配到普通单词] → 路径要求以 `/` 或 `./` 或 `~/` 开头，降低误判
- [输出着色性能：长输出正则扫描] → 只对折叠预览的 3 行着色，展开态按需着色
- [色觉障碍用户难辨色] → 配合符号区分（URL 下划线、路径不加色但加 bold），不完全依赖色相
```

## openspec/changes/tui-tool-colorize/tasks.md

- Source: openspec/changes/tui-tool-colorize/tasks.md
- Lines: 1-34
- SHA256: ece83cc7af2c2f7b95040f2cd9d3f95a9a4717f5dd50ca9a275297642981ec34

```md
## 1. 着色工具

- [ ] 1.1 新建 `packages/tui/src/util/colorize.ts`
- [ ] 1.2 实现 `colorizeToolInput(text): StyledText`：正则识别 URL/路径/命令名/参数/查询串，用主题色构造 StyledText
- [ ] 1.3 实现 `colorizeToolOutput(text): StyledText`：正则识别 URL/路径，着色
- [ ] 1.4 导入 `@opentui/core` 的 `t`/`fg`/`underline`/`bold` 构造器，复用 `theme` 色值

## 2. 工具输入摘要行接入

- [ ] 2.1 `InlineTool`（index.tsx:1918）：children 改用 colorize 输出
- [ ] 2.2 `Shell`（index.tsx:2088）：命令行 `$ {command}` 着色
- [ ] 2.3 `WebFetch`（index.tsx:2207）：URL 蓝+下划线
- [ ] 2.4 `Glob`/`Grep`（index.tsx:2146/2194）：pattern 黄、path 绿
- [ ] 2.5 `Read`/`Edit`/`Write`：filePath 绿、args 青
- [ ] 2.6 `input()` 辅助（index.tsx:2624）输出 key=value 时 key 青、value 绿

## 3. 工具输出接入

- [ ] 3.1 `GenericTool`（index.tsx:1830）：输出文本调 colorizeToolOutput
- [ ] 3.2 `Shell`（index.tsx:2092）：输出文本调 colorizeToolOutput
- [ ] 3.3 `Execute` 错误输出（index.tsx:2387）：调 colorizeToolOutput

## 4. 权限对话框接入

- [ ] 4.1 `permission.tsx`：bash 命令行（279）、webfetch URL（310）、glob/grep pattern（233/248）、read path（218）改用 colorize

## 5. 验证

- [ ] 5.1 URL 蓝色 + 下划线，命令名白，参数青，路径绿，查询串黄
- [ ] 5.2 输出中 URL/路径被识别着色，普通单词不误判
- [ ] 5.3 色觉无障碍：URL 有下划线、路径有 bold
- [ ] 5.4 长输出着色性能可接受（折叠预览 3 行优先）
- [ ] 5.5 permission 对话框与主区视觉一致
- [ ] 5.6 `bun dev` 冒烟跑通各类工具调用
```

## openspec/changes/tui-tool-colorize/specs/tool-output-colorize/spec.md

- Source: openspec/changes/tui-tool-colorize/specs/tool-output-colorize/spec.md
- Lines: 1-20
- SHA256: 0262268aef9d322f435d91f9fc7ec5e71f9da9370ae84bc69f8bcd7377c54272

```md
## ADDED Requirements

### Requirement: 工具调用着色
OpenCode TUI SHALL 按 token 类型对工具调用的输入摘要行和输出文本着色，区分 URL、命令名、参数、文件路径、查询串，复用主题色值。

#### Scenario: 工具输入摘要行着色
- **WHEN** 渲染 InlineTool/Shell/WebFetch/Glob/Grep/Read/Edit 工具调用摘要
- **THEN** URL 显示为蓝色 + 下划线，命令名白色，参数青色，文件路径绿色，查询串黄色

#### Scenario: 工具输出着色
- **WHEN** 渲染 GenericTool/Shell/Execute 工具输出
- **THEN** 输出文本中的 URL 和文件路径被识别并着色（URL 蓝+下划线、路径绿）

#### Scenario: 权限对话框着色
- **WHEN** 渲染 permission 对话框中的工具输入展示
- **THEN** 与主对话区采用相同的 token 着色规则

#### Scenario: 色觉无障碍
- **WHEN** 色觉障碍用户查看着色后的工具文本
- **THEN** 除色相外，URL 额外加下划线、路径加 bold 作为辅助区分
```

