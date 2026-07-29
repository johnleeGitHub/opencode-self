## ADDED Requirements

### Requirement: 后台第二模型审查
系统 SHALL 在每轮对话结束后，使用独立模型（通过 `agent.advisor.model` 配置）审查本轮对话内容，输出审查建议。

#### Scenario: 配置独立审查模型
- **WHEN** 用户在 `opencode.json` 中配置了 `agent.advisor.model`
- **THEN** 系统使用该模型进行审查，而非主模型

#### Scenario: 未配置审查模型时跳过
- **WHEN** 用户未配置 `agent.advisor.model`
- **THEN** 后台审查不执行，不消耗额外 token

#### Scenario: 审查输出格式
- **WHEN** 审查模型发现代码问题
- **THEN** 输出以 `[nit]`、`[concern]` 或 `[blocker]` 前缀标记严重程度

#### Scenario: 无问题时不输出
- **WHEN** 审查模型认为本轮对话没有明显问题
- **THEN** 不生成审查建议，避免信息噪音

### Requirement: /advisor 命令展示审查结果
系统 SHALL 提供 `/advisor` 命令，展示当前会话的第二模型审查历史记录，按严重程度排序。

#### Scenario: 查看审查历史
- **WHEN** 用户执行 `/advisor` 命令
- **THEN** 系统展示当前会话的所有审查建议，按 blocker > concern > nit 排序

#### Scenario: 无审查记录时提示
- **WHEN** 当前会话没有任何审查建议
- **THEN** `/advisor` 命令提示"当前会话暂无审查建议"

#### Scenario: 审查建议注入主模型上下文
- **WHEN** 当前会话存在审查建议
- **THEN** 系统将审查建议以 `<advisory severity="...">` 格式注入到下一轮对话的 system-reminder 中