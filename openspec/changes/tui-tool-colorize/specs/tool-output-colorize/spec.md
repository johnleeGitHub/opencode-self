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
