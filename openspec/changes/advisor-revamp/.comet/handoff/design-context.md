# Comet Design Handoff

- Change: advisor-revamp
- Phase: design
- Mode: compact
- Context hash: 46f7a8b7f12375201c3a15694808200cd4dbf1aa3a1a36e24df2f8c41348e431

Generated-by: comet-handoff.sh

OpenSpec remains the canonical capability spec. This handoff is a deterministic, source-traceable context pack, not an agent-authored summary.

## openspec/changes/advisor-revamp/proposal.md

- Source: openspec/changes/advisor-revamp/proposal.md
- Lines: 1-29
- SHA256: 891f7f27e5b492b8e08f9c65cf05e2e4ae0317fbf9c6bb7cb5ae3081119f44c2

```md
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
- 测试文件 `packages/opencode/test/advisor/` — 需要拆分```

## openspec/changes/advisor-revamp/design.md

- Source: openspec/changes/advisor-revamp/design.md
- Lines: 1-46
- SHA256: 75d64485084364ae93ea12f94282c3d00dee16d6c1b1bb70fb7026ee9c5bd90f

```md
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
- [**配置依赖**] `session-health` 不需要 `agent.advisor.model` 配置，始终生效 → 这是设计意图，不是风险```

## openspec/changes/advisor-revamp/tasks.md

- Source: openspec/changes/advisor-revamp/tasks.md
- Lines: 1-34
- SHA256: 110eac014a2bdf3e1e9cec96718f943478c9dfc52664743c3bfa56bbeb80d1f2

```md
## 1. 提取会话健康追踪为独立模块

- [ ] 1.1 创建 `packages/opencode/src/session-health/index.ts`，将 `SessionState`、`Advisory` 类型和事件监听逻辑从 `advisor/index.ts` 迁移至此
- [ ] 1.2 在 `session-health/index.ts` 中定义 `SessionHealth.Service` 接口，提供 `advisories(sessionID)` 方法
- [ ] 1.3 将 `session-health` 注册到 `app-runtime.ts` 的 layer 组合中

## 2. 精简 Advisor 模块为纯审查者

- [ ] 2.1 删除 `advisor/index.ts`，健康追踪逻辑已迁移到 `session-health/index.ts`，advisor 目录变为 store.ts + agent.ts 多 sibling 结构
- [ ] 2.2 移除 `AdvisorService`（`@opencode/Advisor`），`/advisor` 命令直接使用 `AdvisorStore.get()` 获取审查结果
- [ ] 2.3 移除 `Advisory` 类型（`TaggedErrorClass`），不再需要

## 3. 更新 /advisor 命令模板

- [ ] 3.1 修改 `command/index.ts` 中 `/advisor` 命令的 `template()` 方法，只从 `AdvisorStore` 获取审查结果，不再从 `AdvisorService` 获取健康告警
- [ ] 3.2 更新 `command/template/advisor.txt` 提示词，使 `/advisor` 聚焦于展示第二模型审查结果

## 4. 更新 system-reminder 注入逻辑

- [ ] 4.1 修改 `session/prompt.ts`，将 `advisorStore.get()` 获取的审查结果注入到 system-reminder
- [ ] 4.2 在 `session/prompt.ts` 中添加 `session-health` 的健康告警注入逻辑（独立于审查结果注入）

## 5. 清理 AdvisorStore

- [ ] 5.1 确认 `AdvisorStore` 不再存储健康告警数据，只存储审查结果

## 6. 迁移和更新测试

- [ ] 6.1 创建 `packages/opencode/test/session-health/session-health.test.ts`，将健康追踪相关测试迁移至此
- [ ] 6.2 更新 `packages/opencode/test/advisor/advisor.test.ts`，移除健康追踪测试用例，只保留审查相关测试

## 7. 验证

- [ ] 7.1 运行 `bun typecheck` 确认无类型错误
- [ ] 7.2 运行 `bun test` 确认所有测试通过```

## openspec/changes/advisor-revamp/specs/advisor-review/spec.md

- Source: openspec/changes/advisor-revamp/specs/advisor-review/spec.md
- Lines: 1-34
- SHA256: 799a5f0b6634af10ad784caa68c068c481cc1d8c06af0cbd61d3b71ae20f7e5e

```md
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
- **THEN** 系统将审查建议以 `<advisory severity="...">` 格式注入到下一轮对话的 system-reminder 中```

## openspec/changes/advisor-revamp/specs/agent-capabilities/spec.md

- Source: openspec/changes/advisor-revamp/specs/agent-capabilities/spec.md
- Lines: 1-11
- SHA256: 0285f8123876248692df2ffefb8983c7cb84f79748a5bdd7b2489013b69a19fe

```md
## ADDED Requirements

### Requirement: Advisor 角色配置
OpenCode SHALL 在 agent 配置中明确 advisor 为纯第二模型审查者角色，与会话健康追踪职责分离。advisor 配置仅控制审查模型选择，不涉及健康追踪行为。

#### Scenario: 配置 advisor 审查模型
- **WHEN** 用户在 `opencode.json` 中配置 `agent.advisor.model`
- **THEN** 该配置仅影响第二模型审查行为，不影响会话健康追踪

#### Scenario: 不配置 advisor 时不执行审查
- **WHEN** 用户未在 `opencode.json` 中配置 advisor 的模型
- **THEN** 后台第二模型审查不启动，但会话健康追踪仍正常工作```

## openspec/changes/advisor-revamp/specs/session-health/spec.md

- Source: openspec/changes/advisor-revamp/specs/session-health/spec.md
- Lines: 1-29
- SHA256: 163f8daf5ec6daac67d5f3dadea113641ea0389c71671b8cfce150aeeeba6a88

```md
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
- **THEN** 对应告警以 `<advisory severity="...">` 格式注入到下一轮对话的 system-reminder 中

#### Scenario: 告警不显示在 /advisor 命令中
- **WHEN** 用户执行 `/advisor` 命令
- **THEN** 输出中不包含会话健康追踪的告警内容```

