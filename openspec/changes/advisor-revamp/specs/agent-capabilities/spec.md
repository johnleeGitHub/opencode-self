## ADDED Requirements

### Requirement: Advisor 角色配置
OpenCode SHALL 在 agent 配置中明确 advisor 为纯第二模型审查者角色，与会话健康追踪职责分离。advisor 配置仅控制审查模型选择，不涉及健康追踪行为。

#### Scenario: 配置 advisor 审查模型
- **WHEN** 用户在 `opencode.json` 中配置 `agent.advisor.model`
- **THEN** 该配置仅影响第二模型审查行为，不影响会话健康追踪

#### Scenario: 不配置 advisor 时不执行审查
- **WHEN** 用户未在 `opencode.json` 中配置 advisor 的模型
- **THEN** 后台第二模型审查不启动，但会话健康追踪仍正常工作