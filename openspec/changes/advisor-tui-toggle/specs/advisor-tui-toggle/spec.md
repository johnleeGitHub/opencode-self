## Spec: Advisor TUI 开关

### UI 位置
底部状态栏整体布局（从左到右）：
`[BUILD] [ spinner | 状态文本 ] [● Advisor] | [▓▓▓░░░ 48%] [model] [快捷键]`

### 状态存储
- `FooterState.advisorEnabled: boolean` — 当前 UI 显示状态
- 全局配置文件 `agent.advisor.disable` — 持久化存储
- 启动时读取 `agent.advisor.disable` 为非 true 即为启用
- 点击时写入 `agent.advisor.disable = true/false`

### 颜色
- 启用：`theme().success`（绿色）
- 禁用：`theme().muted`（灰色）