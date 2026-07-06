# agent-capabilities Specification

## Purpose
TBD - created by archiving change opencode-product-roadmap. Update Purpose after archive.
## Requirements
### Requirement: /goal 自主完成任务
OpenCode SHALL 提供 `/goal` 命令，用户设置一个可验证的完成条件后，Agent 自动跨轮次工作直到条件满足或预算耗尽。每轮结束后由轻量模型评估条件是否达成。

#### Scenario: 设置目标并自动完成
- **WHEN** 用户设置 `/goal 使 test/auth 目录下所有测试通过`
- **THEN** Agent 自动迭代工作（修改代码→运行测试→修复问题），直到所有测试通过或达到轮次上限

#### Scenario: 目标提前终止
- **WHEN** 用户在 `/goal` 执行中手动干预
- **THEN** `goal pause` 暂停循环、`goal clear` 清除目标、新用户消息自动抢占

### Requirement: 子Agent 编排框架
OpenCode SHALL 支持 Orchestrator + Workers 的多 Agent 协作模式，并行处理跨文件/跨模块任务。

#### Scenario: 并行子Agent 执行
- **WHEN** 用户要求同时修改多个文件
- **THEN** Orchestrator 分配子Agent 并行工作，各子Agent 之间上下文隔离

### Requirement: LSP 深度集成
OpenCode SHALL 深度集成 LSP 协议，支持 rename 引用追踪、代码导航、诊断等操作。

#### Scenario: 符号重命名
- **WHEN** Agent 执行符号重命名
- **THEN** 通过 LSP workspace/willRenameFiles 确保所有下游引用完整更新

### Requirement: DAP 调试集成
OpenCode SHALL 集成调试适配器协议（DAP），支持断点管理、执行控制、变量检查。

#### Scenario: 设置断点并调试
- **WHEN** 用户要求 Agent 调试某函数
- **THEN** Agent 设置断点、启动调试会话、在断点处检查变量值

### Requirement: 长程任务持久化
OpenCode SHALL 支持长时间运行的任务持久化，在中断后可从断点恢复。

#### Scenario: 任务中断恢复
- **WHEN** 长时间运行的任务因网络/进程中断
- **THEN** 重新启动后可恢复任务进度，避免从头开始

