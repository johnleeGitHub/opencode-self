## ADDED Requirements

### Requirement: Advisor TUI 开关
OpenCode TUI SHALL 在底部状态栏进度条前提供 Advisor 开关按钮，允许用户实时启用/禁用 Advisor 功能，切换状态持久化到全局配置。

#### Scenario: 启用状态显示
- **WHEN** Advisor 功能已启用（`agent.advisor.disable` 为 false 或未配置）
- **THEN** 进度条前显示绿色圆点指示灯 + `Advisor` 文字

#### Scenario: 禁用状态显示
- **WHEN** Advisor 功能已禁用（`agent.advisor.disable` 为 true）
- **THEN** 进度条前显示灰色圆点指示灯 + 灰色 `Advisor` 文字

#### Scenario: 点击切换
- **WHEN** 用户点击 Advisor 按钮
- **THEN** 状态即时切换（ON ↔ OFF），UI 同步更新，状态写入全局配置

#### Scenario: 禁用不执行
- **WHEN** Advisor 功能处于禁用状态且对话轮次完成
- **THEN** 不运行 advisor 分析

#### Scenario: 全局持久化
- **WHEN** 用户切换 Advisor 状态后退出并重新启动 TUI
- **THEN** 界面显示之前设置的状态（启用或禁用）