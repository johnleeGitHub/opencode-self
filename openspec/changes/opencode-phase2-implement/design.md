## Context

Phase 2 基于已归档的路线图设计，实现 9 个能力方向的代码。设计思路已在路线图设计文档中明确定义，本变更聚焦代码实现。

## Goals / Non-Goals

**Goals:**
- 模型路由：按任务类型自动路由 + fallback chains
- Hashline：基于内容哈希的编辑精度提升
- LSP：workspace/willRenameFiles rename 追踪
- DAP：lldb-dap/dlv/debugpy 三大适配器
- Advisor：第二模型 aside/concern/blocker 注入
- Agent 看板：统一后台任务管理
- 记忆管理面板：MemOS Viewer UI
- Collab 增强：QR + 浏览器查看
- TUI 打磨：紧凑模式 + 桌面通知 + 鼠标交互

**Non-Goals:**
- 不涉及 MOA/TTSR/auto-PR（Phase 3）

## Decisions

1. 模型路由：在 packages/llm/src/route/ 中扩展，新增 Router 类型按任务分发
2. Hashline：参考 omp 实现，在 edit 工具中增加 content hash 校验
3. LSP/DAP：复用现有 vscode-languageserver-protocol 库
4. Advisor：复用子Agent 调度，新增 monitor 角色
5. Agent 看板：在 TUI 增加后台任务视图
6. Collab：复用现有 session share 接口，增加 QR 码生成