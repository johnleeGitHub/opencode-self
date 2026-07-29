# Brainstorm Summary

- Change: advisor-revamp
- Date: 2026-07-29

## Confirmed Technical Approach

方案 A（完全剥离），已由 human（lilin）确认：

1. 新建 `packages/opencode/src/session-health/index.ts`，将 `advisor/index.ts` 中的 `SessionState`、`Advisory`（重命名为 `HealthAdvisory`）、事件监听逻辑迁移至此
2. 移除 `advisor/index.ts`，advisor 目录变为 store.ts + agent.ts 多 sibling 结构（符合 AGENTS.md 规范）
3. `/advisor` 命令改用 `AdvisorStore.get()` 获取审查结果，按 severity 排序展示
4. `session/prompt.ts` 添加 `SessionHealth.advisories()` 的健康告警注入，与审查结果注入并列
5. 更新 layer 注册（app-runtime.ts、server.ts）：`AdvisorNode` → `SessionHealthNode`
6. 更新 `/advisor` 命令模板提示词，聚焦第二模型审查结果展示

## Key Trade-offs and Risks

- [兼容性] 移除 `Advisory` 类型和 `AdvisorService`，外部调用方需更新 — 通过更新 command/index.ts 和 prompt.ts 解决
- [测试重写] 现有 advisor 测试需拆分到 session-health.test.ts — 迁移而非删除
- [配置依赖] session-health 不需要 agent.advisor.model 配置，始终生效 — 设计意图
- [Spec Patch] 移除冗余 AdvisorService（AdvisorStore.get() 已做审查结果获取），消除间接层
- [Spec Patch] 清理 agent-capabilities/spec.md 中与 advisor-revamp 无关的 MODIFIED 需求

## Testing Strategy

- 迁移健康追踪测试到 test/session-health/session-health.test.ts
- advisor.test.ts 只保留审查相关测试
- 运行 bun typecheck + bun test 验证

## Spec Patches

1. 移除 `AdvisorService`（advisor/index.ts），/advisor 命令直接用 AdvisorStore — 更新 design.md 决策 3 和 tasks.md 2.2/2.3
2. 清理 agent-capabilities/spec.md 的无关 MODIFIED 需求（/goal, 子Agent编排, LSP, DAP, 长程任务持久化），只保留 ADDED 的"Advisor 角色配置"
