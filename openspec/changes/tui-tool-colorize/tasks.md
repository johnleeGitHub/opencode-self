## 1. 着色工具

- [x] 1.1 新建 `packages/tui/src/util/colorize.ts`
- [x] 1.2 实现 `colorizeToolInput(text): StyledText`：正则识别 URL/路径/命令名/参数/查询串，用主题色构造 StyledText
- [x] 1.3 实现 `colorizeToolOutput(text): StyledText`：正则识别 URL/路径，着色
- [x] 1.4 导入 `@opentui/core` 的 `t`/`fg`/`underline`/`bold` 构造器，复用 `theme` 色值

## 2. 工具输入摘要行接入

- [ ] 2.1 `InlineTool`（index.tsx:1918）：children 改用 colorize 输出
- [x] 2.2 `Shell`（index.tsx:2088）：命令行 `$ {command}` 着色
- [x] 2.3 `WebFetch`（index.tsx:2207）：URL 蓝+下划线
- [ ] 2.4 `Glob`/`Grep`（index.tsx:2146/2194）：pattern 黄、path 绿
- [ ] 2.5 `Read`/`Edit`/`Write`：filePath 绿、args 青
- [ ] 2.6 `input()` 辅助（index.tsx:2624）输出 key=value 时 key 青、value 绿

## 3. 工具输出接入

- [ ] 3.1 `GenericTool`（index.tsx:1830）：输出文本调 colorizeToolOutput
- [x] 3.2 `Shell`（index.tsx:2092）：输出文本调 colorizeToolOutput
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
