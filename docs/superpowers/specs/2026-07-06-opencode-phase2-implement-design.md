---
comet_change: opencode-phase2-implement
role: technical-design
canonical_spec: openspec
archived-with: 2026-07-06-opencode-phase2-implement
status: final
---

# Phase 2 实现设计

基于路线图 Phase 2 设计，实现 9 个能力方向。

## 模型路由
- TaskRouter 按任务类型分发到不同模型
- Fallback chains 自动降级

## Hashline
- edit 工具增加 content hash 校验
- 参考 omp Hashline 方案

## LSP/DAP
- LSP: workspace/willRenameFiles
- DAP: debugpy + lldb-dap + dlv

## Advisor
- 独立 context 的第二模型监控

## Agent 看板 / 记忆面板 / Collab / TUI
- TUI 新增组件和面板
