---
change: advisor-revamp
design-doc: docs/superpowers/specs/2026-07-29-advisor-revamp-design.md
base-ref: 128b67d7eb108d1ee1a349f1b0644759e9cc1044
---

# Implementation Plan: advisor-revamp

## Goal

将 advisor 模块的会话健康追踪职责剥离为独立 `session-health` 模块，精简 advisor 为纯审查者，移除 `AdvisorService`。

## Tasks

### 1. 新建 session-health 模块
- [x] 1.1 创建 `packages/opencode/src/session-health/index.ts`，迁移 `SessionState`、`Advisory`→`HealthAdvisory`、事件监听逻辑
- [x] 1.2 定义 `SessionHealth.Service`（`@opencode/SessionHealth`），提供 `advisories(sessionID)`
- [x] 1.3 注册到 `app-runtime.ts` 和 `server.ts` 的 layer 组合

### 2. 删除 advisor/index.ts
- [x] 2.1 删除 `advisor/index.ts`，advisor 变为 store.ts + agent.ts 多 sibling 结构
- [x] 2.2 移除 `AdvisorService` 和 `Advisory` 类型
- [x] 2.3 更新 `command/index.ts` import，移除 `AdvisorService`

### 3. 修改 /advisor 命令
- [x] 3.1 `command/index.ts` 中 `/advisor` 命令改用 `AdvisorStore.get()` 获取审查结果，按 severity 排序
- [x] 3.2 更新 `command/template/advisor.txt` 聚焦审查结果展示

### 4. 修改 prompt.ts
- [x] 4.1 添加 `SessionHealth.advisories()` 健康告警注入到 system-reminder
- [x] 4.2 审查结果注入逻辑保持不变

### 5. 更新 layer 注册
- [x] 5.1 `app-runtime.ts`: `AdvisorNode` → `SessionHealthNode`
- [x] 5.2 `server.ts`: `AdvisorNode` → `SessionHealthNode`
- [x] 5.3 `prompt.ts`: 添加 `SessionHealthNode` 到 deps

### 6. 迁移测试
- [x] 6.1 创建 `test/session-health/session-health.test.ts`，迁移健康追踪测试
- [x] 6.2 清空 `test/advisor/advisor.test.ts`（移除健康追踪测试）

### 7. 验证
- [x] 7.1 `bun typecheck` 无类型错误（除预先存在的 `test/provider/provider.test.ts` 错误外）
- [x] 7.2 `bun test test/session-health/` 全部通过

## Verification

- `bun typecheck` from `packages/opencode`
- `bun test` from `packages/opencode`
- 验收测试场景全部通过
