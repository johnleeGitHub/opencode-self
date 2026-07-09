---
change: tui-plugin-sidebar
design-doc: docs/superpowers/specs/2026-07-08-tui-plugin-sidebar-design.md
base-ref: 7efddb7b150456628e7b5f3fdaba9c57f1857323
---

# Implementation Plan: TUI 侧边栏插件看板

## 设计文档
`docs/superpowers/specs/2026-07-08-tui-plugin-sidebar-design.md`

## 实施步骤

### Task 1: 新建插件看板

- [x] 1.1 新建 `packages/tui/src/feature-plugins/sidebar/plugins.tsx`
- [x] 1.2 注册 `sidebar_content` slot，order=150
- [x] 1.3 View：标题 "Plugins" + 每行 `[●/○] plugin-id (source)`，读 `api.plugins.list()`
- [x] 1.4 插件行支持点击/回车 toggle，调 `api.plugins.activate/deactivate`
- [x] 1.5 toggle 时禁用该行，完成后刷新列表

### Task 2: 移除 Agent 看板

- [x] 2.1 从 `feature-plugins/builtins.ts` 移除 `SidebarAgent` import（line 9）和数组项（line 27）
- [x] 2.2 新增 `SidebarPlugins` 到 `builtins.ts` 数组
- [x] 2.3 `agent.tsx` 留空不删

### Task 3: 验证

- [x] 3.1 侧边栏无 "Agent" 看板
- [x] 3.2 侧边栏有 "Plugins" 看板，列出已装插件及状态
- [x] 3.3 点击插件行 toggle 启用状态生效
- [x] 3.4 `bun typecheck` 通过

## 文件变更清单

| 文件 | 变更类型 | 说明 |
|------|---------|------|
| `packages/tui/src/feature-plugins/sidebar/plugins.tsx` | 新建 | ~70 行，插件看板组件 |
| `packages/tui/src/feature-plugins/builtins.ts` | 修改 | 替换 SidebarAgent → SidebarPlugins |
| `packages/tui/src/feature-plugins/sidebar/agent.tsx` | 不变 | 保留不删 |