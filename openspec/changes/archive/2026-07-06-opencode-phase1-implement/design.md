## Context

基于竞品路线图调研，OpenCode 在持久记忆、/goal、长程任务持久化、MCP 自动发现和工具调用卡片五个方面存在关键差距。本变更实现 Phase 1 全部代码。

## Goals / Non-Goals

**Goals:**
- 集成 MemOS 实现跨会话持久记忆
- 实现 /goal 自主完成任务命令
- BackgroundJob 从内存迁移到 SQLite
- MCP 服务器启动时自动发现
- 工具调用结果卡片化 + 编辑前 staged diff

**Non-Goals:**
- 不涉及 Phase 2 能力（模型路由/Hashline/LSP-DAP/Advisor）
- 不涉及 Phase 3 能力（MOA/TTSR/auto-PR/插件市场）

## Decisions

1. **MemOS 集成方式**：参考 memos-local-plugin 的 OpenClaw adapter，创建 OpenCode plugin adapter。Hook session.created auto-recall, session.compacted auto-retain。暴露 memory_search/memory_store 工具。
2. **/goal 实现**：参考 Codex CLI v0.128.0 的 Ralph loop。设置条件 → Agent 工作 → 轻量模型评估 → 未完成则继续。默认 20 turn budget，fail-open 设计。
3. **长程任务持久化**：BackgroundJob 从 SynchronizedRef（内存）迁移到 SQLite session_store 表。
4. **MCP 自动发现**：启动时扫描 ~/.config/opencode/mcp/ 和 .opencode/mcp/，以及常见端口 3100-3105。
5. **工具卡片**：在 session-ui 组件中新增 ToolCard 组件，替换现有纯文本渲染。

## Risks / Trade-offs

- [MemOS 兼容性] MemOS 上游快速迭代 → 固定 @memtensor/memos-local-plugin 版本，写集成测试
- [/goal 成本] 评估模型增加额外 API 调用 → 使用最便宜的模型（如 GPT-4o-mini），设 turn budget
- [长程任务持久化] 从内存到 SQLite 改变语义 → 保持向前兼容，旧任务自动迁移
- [MCP 发现安全] 自动扫描可能加载恶意 MCP 服务器 → 仅扫描用户显式配置的路径