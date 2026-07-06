# mem-persistent Specification

## Purpose
TBD - created by archiving change opencode-phase1-implement. Update Purpose after archive.
## Requirements
### Requirement: MemOS 集成持久记忆
OpenCode SHALL 通过 MemOS plugin adapter 提供跨会话持久记忆能力。

#### Scenario: 跨会话 recall
- **WHEN** session.created 触发
- **THEN** Plugin 自动从 MemOS recall 相关记忆注入 session 上下文

#### Scenario: 会话 auto-retain
- **WHEN** session.compacted 触发
- **THEN** Plugin 自动将关键决策写入 MemOS

