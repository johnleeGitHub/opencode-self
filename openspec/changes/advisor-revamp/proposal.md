## Why

当前 `/advisor` 命令混杂了两个独立职责：会话健康追踪（监听 SessionEvent 生成告警）和后台第二模型审查（每轮用另一模型审查对话并输出 [nit]/[concern]/[blocker]）。这导致 `/advisor` 命令的行为边界模糊，无法像 oh-my-pi 一样作为纯粹的第二模型审查者工作。需要将两个职责分离，使 `/advisor` 成为纯粹的运行时第二模型审查者。

## What Changes

- 将**会话健康追踪**职责从 advisor 模块中剥离，独立为 `session-health` 服务
- 将**后台第二模型审查**保留为核心 advisor 能力，对标 oh-my-pi 的行为逻辑
- 新增 `session-health` 的 system-reminder 注入机制（健康告警直接注入到主模型上下文，不再通过 advisor 存储中转）
- 清理 advisor 的 type/interface，移除与健康追踪相关的数据类型
- `/advisor` 命令仅展示第二模型审查结果，不再展示健康告警

## Capabilities

### New Capabilities
- `session-health`: 会话健康追踪，监听 SessionEvent 记录步数/工具失败，通过 system-reminder 向主模型注入告警
- `advisor-review`: 后台第二模型审查，每轮对话结束后用独立模型审查并输出 [nit]/[concern]/[blocker] 建议

### Modified Capabilities
- `agent-capabilities`: 更新 agent 配置中对 advisor 角色的描述，明确 advisor 是纯审查者

## Impact

- `packages/opencode/src/advisor/index.ts` — 移除健康追踪逻辑，只保留审查相关的 service interface
- `packages/opencode/src/advisor/agent.ts` — 第二模型审查逻辑保持不变或微调
- `packages/opencode/src/advisor/store.ts` — 可能简化或移除（如果审查结果直接流式输出）
- 新增 `packages/opencode/src/session-health/` — 独立的健康追踪模块
- `packages/opencode/src/command/index.ts` — 更新 `/advisor` 命令模板
- `packages/opencode/src/session/prompt.ts` — 更新 advisor notes 注入逻辑
- 测试文件 `packages/opencode/test/advisor/` — 需要拆分