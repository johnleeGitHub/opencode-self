# agent-goal Specification

## Purpose
TBD - created by archiving change opencode-phase1-implement. Update Purpose after archive.
## Requirements
### Requirement: /goal 自主完成任务
OpenCode SHALL 提供 /goal 命令，设置可验证条件后 Agent 自主跨轮次工作。

#### Scenario: 设置目标并自动完成
- **WHEN** 用户设置 /goal "使 test/auth 目录下所有测试通过"
- **THEN** Agent 自动迭代直到测试通过或 budget 耗尽

#### Scenario: 暂停和清除
- **WHEN** /goal pause 执行
- **THEN** 循环暂停，/goal resume 恢复，/goal clear 清除目标

