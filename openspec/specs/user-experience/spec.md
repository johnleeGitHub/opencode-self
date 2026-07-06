# user-experience Specification

## Purpose
TBD - created by archiving change opencode-product-roadmap. Update Purpose after archive.
## Requirements
### Requirement: 持久记忆 — 集成 MemOS
OpenCode SHALL 通过 OpenCode Plugin 集成 MemOS 记忆系统，提供跨会话的持久记忆能力。不需要自建记忆基础设施。

#### Scenario: 跨会话检索
- **WHEN** 用户在新会话中询问之前讨论过的技术决策
- **THEN** Plugin 在 session.created 时自动从 MemOS recall 相关记忆，注入 session 上下文

#### Scenario: 会话自动保留
- **WHEN** 会话结束时
- **THEN** Plugin 自动提取关键决策和上下文，通过 MemOS API 写入持久存储

### Requirement: 长程任务持久化
OpenCode SHALL 支持长时间运行的任务持久化，进程重启后可查询和恢复待办任务状态。

#### Scenario: 进程重启后任务恢复
- **WHEN** 长时间运行的任务因进程重启中断
- **THEN** 启动后可查询中断前的任务列表，选择恢复或放弃

