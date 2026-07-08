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
