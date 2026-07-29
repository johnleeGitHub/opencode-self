## Context

当前 `/advisor` 命令在 `packages/opencode/src/advisor/` 下包含两个混杂的职责：

1. **会话健康追踪**（`index.ts`）：监听 SessionEvent，通过 `SessionState` 内存 map 追踪步数和工具失败，通过 `Advisory` 类型输出告警
2. **后台第二模型审查**（`agent.ts`）：每轮对话结束后用独立模型审查，输出 [nit]/[concern]/[blocker] 建议，结果存入 `AdvisorStore`

两个职责共享同一个 `AdvisorService` interface，导致调用方（`command/index.ts`、`session/prompt.ts`）需要同时处理两种不同类型的数据。

## Goals / Non-Goals

**Goals:**
- 将会话健康追踪从 `advisor` 模块中剥离为独立模块 `session-health`
- 精简 `advisor` 模块，使其仅负责第二模型审查
- 健康告警通过 system-reminder 直接注入主模型，不再经过 advisor 存储
- 更新 `/advisor` 命令模板，只展示审查结果

**Non-Goals:**
- 不改变第二模型审查的核心逻辑（`agent.ts` 的 `analyze` 方法）
- 不改变 `AdvisorStore` 的存储机制
- 不引入新的数据库持久化

## Decisions

### 1. 将健康追踪剥离为独立模块
- **方案**：新建 `packages/opencode/src/session-health/index.ts`，将 `index.ts` 中的 `SessionState`、`Advisory`、事件监听逻辑迁移至此
- **理由**：职责单一化，`advisor` 只做第二模型审查，`session-health` 只做健康追踪
- **替代方案**：保持现状混合 → 拒绝，导致 `/advisor` 命令语义不清晰

### 2. 健康告警直接注入 system-reminder
- **方案**：`session-health` 模块直接向 `session/prompt.ts` 提供健康告警数据，通过 `[system-reminder]` 标签注入主模型上下文
- **理由**：健康告警不需要持久化存储，实时注入即可；消除 `Advisory` 类型在 `AdvisorService` 和 `AdvisorStore` 中的冗余
- **替代方案**：继续通过 `AdvisorStore` 中转 → 拒绝，增加不必要的间接层

### 3. 移除 AdvisorService，直接使用 AdvisorStore
- **方案**：移除 `advisor/index.ts` 中的 `AdvisorService`，`/advisor` 命令直接使用 `AdvisorStore.get()` 获取审查结果；移除 `Advisory` 类型
- **理由**：`AdvisorStore.get()` 已提供审查结果获取，无需冗余间接层；advisor 目录变为 store.ts + agent.ts 多 sibling 结构，符合 AGENTS.md 多 sibling 目录规范

### 4. 应用层注入方式不变
- **方案**：`session/prompt.ts` 中 `advisorStore.get()` 的调用位置保持不变，但只获取审查结果；`session-health` 的健康告警在 `prompt.ts` 中另一个位置注入
- **理由**：最小化对现有流程的改动

## Risks / Trade-offs

- [**兼容性**] 原有 `Advisory` 类型被移除，外部调用方需要更新 → 通过更新 `command/index.ts` 和 `prompt.ts` 解决
- [**测试需要重写**] 现有 `advisor.test.ts` 测试了健康追踪行为，需要拆分到 `session-health.test.ts` → 迁移而非删除
- [**配置依赖**] `session-health` 不需要 `agent.advisor.model` 配置，始终生效 → 这是设计意图，不是风险