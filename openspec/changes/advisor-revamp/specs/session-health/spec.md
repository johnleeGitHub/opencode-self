## ADDED Requirements

### Requirement: 会话健康追踪
系统 SHALL 监听会话事件，自动追踪以下指标：
- 每轮对话的步骤数
- 工具调用失败次数和连续失败次数
- 工具调用成功/失败交替模式

#### Scenario: 追踪步骤数
- **WHEN** 会话中的步骤数达到 10 步
- **THEN** 系统通过 system-reminder 向主模型注入步骤数告警

#### Scenario: 追踪连续工具失败
- **WHEN** 工具连续失败 3 次
- **THEN** 系统通过 system-reminder 向主模型注入连续失败告警

#### Scenario: 工具失败后成功重置计数器
- **WHEN** 工具连续失败后首次成功
- **THEN** 系统重置连续失败计数器

### Requirement: 健康告警注入
系统 SHALL 通过 system-reminder 机制将健康告警注入到下一轮对话的主模型上下文中，不经过 advisor 存储中转。

#### Scenario: 告警注入到主模型
- **WHEN** 会话健康追踪器检测到异常模式
- **THEN** 对应告警以 `<advisory category="...">` 格式注入到下一轮对话的 system-reminder 中

#### Scenario: 告警不显示在 /advisor 命令中
- **WHEN** 用户执行 `/advisor` 命令
- **THEN** 输出中不包含会话健康追踪的告警内容