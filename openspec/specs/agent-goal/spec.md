# agent-goal Specification

## Purpose
TBD - created by archiving change opencode-phase1-implement. Update Purpose after archive.
## Requirements
### Requirement: /goal 自主完成任务
OpenCode SHALL 提供 /goal 命令，设置可验证条件后 Agent 自主跨轮次工作。

#### Scenario: 设置目标并自动完成
- **WHEN** 用户运行 /goal "fix all tests"
- **THEN** GoalManager.set(sessionID, "fix all tests", 25) 被调用
- **AND** goal 状态存储 text, turnBudget=25, turnsUsed=0, status="active"

#### Scenario: 暂停和清除
- **WHEN** /goal pause 执行且 goal 状态为 active
- **THEN** goal 状态改为 "paused"
- **WHEN** /goal resume 执行且 goal 状态为 paused
- **THEN** goal 状态恢复为 "active"
- **WHEN** /goal clear 执行
- **THEN** goal 从 session 中移除

