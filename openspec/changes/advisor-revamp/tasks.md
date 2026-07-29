## 1. 提取会话健康追踪为独立模块

- [x] 1.1 创建 `packages/opencode/src/session-health/index.ts`，将 `SessionState`、`Advisory`→`HealthAdvisory` 类型和事件监听逻辑从 `advisor/index.ts` 迁移至此
- [x] 1.2 在 `session-health/index.ts` 中定义 `SessionHealth.Service` 接口，提供 `advisories(sessionID)` 方法
- [x] 1.3 将 `session-health` 注册到 `app-runtime.ts` 和 `server.ts` 的 layer 组合中

## 2. 精简 Advisor 模块为纯审查者

- [x] 2.1 删除 `advisor/index.ts`，健康追踪逻辑已迁移到 `session-health/index.ts`，advisor 目录变为 store.ts + agent.ts 多 sibling 结构
- [x] 2.2 移除 `AdvisorService`，`/advisor` 命令直接使用 `AdvisorStore.get()` 获取审查结果
- [x] 2.3 移除 `Advisory` 类型（`TaggedErrorClass`），不再需要

## 3. 更新 /advisor 命令模板

- [x] 3.1 修改 `command/index.ts` 中 `/advisor` 命令的 `template()` 方法，只从 `AdvisorStore` 获取审查结果，按 severity 排序展示
- [x] 3.2 更新 `command/template/advisor.txt` 提示词，聚焦第二模型审查结果展示

## 4. 更新 system-reminder 注入逻辑

- [x] 4.1 `session/prompt.ts` 中 `advisorStore.get()` 的审查结果注入逻辑保持不变
- [x] 4.2 在 `session/prompt.ts` 中添加 `SessionHealth.advisories()` 的健康告警注入逻辑（独立于审查结果注入）

## 5. 清理 AdvisorStore

- [x] 5.1 确认 `AdvisorStore` 不再存储健康告警数据，只存储审查结果 `AdvisoryNote[]`

## 6. 迁移和更新测试

- [x] 6.1 创建 `packages/opencode/test/session-health/session-health.test.ts`，将健康追踪测试迁移至此
- [x] 6.2 删除 `packages/opencode/test/advisor/advisor.test.ts`（健康追踪测试已迁移，无审查相关测试保留）

## 7. 验证

- [x] 7.1 运行 `bun typecheck` 确认无类型错误（除预先存在的 `test/provider/provider.test.ts` 错误外）
- [x] 7.2 运行 `bun test test/session-health/` 确认所有测试通过
