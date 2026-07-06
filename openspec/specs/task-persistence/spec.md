# task-persistence Specification

## Purpose
TBD - created by archiving change opencode-phase1-implement. Update Purpose after archive.
## Requirements
### Requirement: 长程任务持久化
OpenCode SHALL 将 BackgroundJob 从内存迁移到 SQLite，支持进程重启后恢复。

#### Scenario: 进程重启恢复
- **WHEN** 进程重启
- **THEN** 可查询中断前的任务列表并选择恢复

