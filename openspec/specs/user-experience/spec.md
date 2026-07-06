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

### Requirement: 工具调用卡片渲染
OpenCode SHALL 以结构化卡片形式渲染工具调用结果，区别于普通文本消息，便于用户快速识别和审查工具操作。

#### Scenario: 工具调用显示卡片
- **WHEN** Agent 执行文件编辑或命令工具
- **THEN** 工具调用结果以卡片形式展示，包含工具名称、输入参数、执行状态、输出摘要

### Requirement: 斜杠命令 + Shell 插值
OpenCode SHALL 支持 .opencode/commands/ 目录的自定义斜杠命令，支持参数插值。

#### Scenario: 自定义斜杠命令执行
- **WHEN** 用户在 .opencode/commands/ 中定义命令模板并输入 `/my-command $arg1`
- **THEN** $arg1 被替换为用户输入，执行结果返回给会话

### Requirement: WebBridge 浏览器操控
OpenCode SHALL 支持通过浏览器扩展 + CDP 协议操控用户浏览器，复用用户登录态。

#### Scenario: 浏览器操作
- **WHEN** Agent 需要访问需登录态保护的网页
- **THEN** CDP 连接用户浏览器打开目标页面，读取页面内容返回给 Agent

