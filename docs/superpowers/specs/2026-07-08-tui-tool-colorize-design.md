---
comet_change: tui-tool-colorize
role: technical-design
canonical_spec: openspec
---

# Design Doc — TUI 工具调用着色

## 问题

TUI 工具调用的输入摘要行和输出全部是单色纯文本。URL、命令、文件路径、查询串没有颜色区分。`@opentui/core` 已提供 `StyledText` + chalk-like 构造器（`t`/`fg`/`underline`/`bold`），主题已有色值，但工具组件从未接入。

## 目标 / 非目标

**目标**
- 输入摘要行：URL 蓝+下划线、命令名白、参数青、路径绿、查询串黄
- 输出：识别 URL/路径并着色
- 复用主题色值，不引入新依赖
- permission 对话框同步

**非目标**
- 不改卡片密度（`tui-compact-cards` 负责）
- 不做完整 ANSI 解析（Shell 已 stripAnsi，按纯文本正则匹配）
- 不做代码语法高亮（`<code>` tree-sitter 已覆盖）

## 决策

### D1: 新建 colorize util
`packages/tui/src/util/colorize.ts` 导出 `colorizeToolInput(text): StyledText` 和 `colorizeToolOutput(text): StyledText`。用 `@opentui/core` 的 `t`/`fg`/`underline`/`bold` 构造器返回多色块 `<text>` 内容。

### D2: 正则匹配 token
- URL：`https?://[^\s"'>)]+`
- 文件路径：`(?:/[\w./-]+|\.\.[/\\][\w./-]+|~[/\\][\w./-]+)`
- 命令名：行首 `\$` 后的首词
- 参数：`--[\w-]+` 或 `-[\w]`
- 查询串：引号内文本

### D3: 色值映射
| token | 主题色 | 额外样式 |
|---|---|---|
| URL | `markdownLink`（蓝） | underline |
| 命令名 | `text`（白） | — |
| 参数 | `markdownLinkText`（青） | — |
| 路径 | `markdownCode`（绿） | bold |
| 查询串 | `markdownEmph`（黄） | — |

### D4: 输出着色范围
`colorizeToolOutput` 只着色 URL 和路径。GenericTool/Shell/Execute 输出接入。

### D5: permission 同步
permission.tsx 的 bash/webfetch/glob/grep/read 行用 colorizeToolInput。

## 风险与权衡

- [正则误判路径] → 要求以 `/`、`./`、`~/` 开头，降低误判
- [长输出着色性能] → 只对折叠预览 3 行着色，展开态按需着色
- [色觉障碍] → URL 加下划线、路径加 bold，不完全依赖色相