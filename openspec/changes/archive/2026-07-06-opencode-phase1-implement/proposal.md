## Why

OpenCode 在竞品对比中暴露出多个关键差距：无持久记忆、无 `/goal` 自主完成任务、无长程任务持久化、无 MCP 自动发现、工具调用结果以纯文本展示缺乏结构化。这些差距直接影响开发者日常使用体验，是 Phase 1 最高优先级的补齐项。

## What Changes

- 集成 MemOS（Apache 2.0, 10k stars）作为持久记忆基础设施
- 实现 `/goal` 命令：设置可验证条件后 Agent 自主跨轮次工作
- BackgroundJob 从内存迁移到 SQLite，支持进程重启恢复
- MCP 服务器自动发现（启动时扫描常见路径和端口）
- 工具调用结果以结构化卡片渲染，编辑前显示 staged diff

## Capabilities

### New Capabilities
- `mem-persistent`: MemOS 集成持久记忆（retain/recall/reflect）
- `agent-goal`: /goal 自主完成任务命令
- `task-persistence`: 长程任务持久化
- `mcp-discovery`: MCP 服务器自动发现
- `tool-cards`: 工具调用卡片 + 编辑预览

### Modified Capabilities
<!-- No existing spec requirements are changing -->

## Impact

- 新增 npm 依赖：@memtensor/memos-local-plugin
- 架构变更：BackgroundJob 从内存级改为 SQLite 持久化
- 新增 session hook：session.created auto-recall, session.compacted auto-retain
- 新增 /goal 命令和评估器模型调用
- 无 API 破坏性变更