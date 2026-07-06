# Comet Design Handoff

- Change: opencode-phase1-implement
- Phase: design
- Mode: compact
- Context hash: e5e67db27a0eee03969c926883bad9d9b8938c2c10a60482ed8c68b1025a86b7

Generated-by: comet-handoff.sh

OpenSpec remains the canonical capability spec. This handoff is a deterministic, source-traceable context pack, not an agent-authored summary.

## openspec/changes/opencode-phase1-implement/proposal.md

- Source: openspec/changes/opencode-phase1-implement/proposal.md
- Lines: 1-30
- SHA256: 4ed733e1ceea374c11acf0cb9131f1e61e4fdc68521e6518ea61a609c6b9bb1a

```md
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
- 无 API 破坏性变更```

## openspec/changes/opencode-phase1-implement/design.md

- Source: openspec/changes/opencode-phase1-implement/design.md
- Lines: 1-30
- SHA256: 58d1e6d24aaefb52ee00a3377e21a94cec53a26ec88f38224c5c566b1fd23b0a

```md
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
- [MCP 发现安全] 自动扫描可能加载恶意 MCP 服务器 → 仅扫描用户显式配置的路径```

## openspec/changes/opencode-phase1-implement/tasks.md

- Source: openspec/changes/opencode-phase1-implement/tasks.md
- Lines: 1-38
- SHA256: 53600a8a454f8b06a35135785f56c8a874b56b408c679a26bbca30bd5ef139c5

```md
## 1. MemOS 持久记忆集成

- [ ] 1.1 阅读 memos-local-plugin OpenClaw adapter 源码，了解 adapter 模式
- [ ] 1.2 创建 @memtensor/memos-opencode-plugin 项目结构
- [ ] 1.3 实现 MemOSAdapter：封装 MemosClient 的 retain/recall API
- [ ] 1.4 实现 session.created auto-recall hook
- [ ] 1.5 实现 session.compacted auto-retain hook
- [ ] 1.6 注册 memory_search / memory_store 工具
- [ ] 1.7 添加 MemOS Viewer 集成（记忆管理 UI 入口）
- [ ] 1.8 写集成测试：跨会话 recall 验证
- [ ] 1.9 在 opencode.json 中添加 MemOS 配置项

## 2. /goal 自主完成任务

- [ ] 2.1 实现 /goal set 命令：设置完成条件并启动循环
- [ ] 2.2 实现 Judge 评估器：轻量模型每轮评估完成度
- [ ] 2.3 实现 turn budget 控制（默认 20 轮）
- [ ] 2.4 实现 /goal pause / resume / clear 生命周期
- [ ] 2.5 实现 fail-open 设计（judge 失败时继续）
- [ ] 2.6 写测试：/goal 循环正确性和 budget 边界

## 3. 长程任务持久化

- [ ] 3.1 BackgroundJob 从 SynchronizedRef 迁移到 SQLite
- [ ] 3.2 实现进程重启后任务恢复逻辑
- [ ] 3.3 旧任务自动迁移脚本

## 4. MCP 自动发现

- [ ] 4.1 在 MCP 配置加载器中添加自动扫描路径支持
- [ ] 4.2 添加常见端口扫描（3100-3105）
- [ ] 4.3 写测试：自动发现正确性

## 5. 工具调用卡片 + 编辑预览

- [ ] 5.1 新增 ToolCard 组件（结构化卡片渲染）
- [ ] 5.2 新增编辑前 staged diff 预览组件
- [ ] 5.3 替换现有纯文本工具结果渲染
- [ ] 5.4 写测试：卡片渲染正确性```

## openspec/changes/opencode-phase1-implement/specs/agent-goal/spec.md

- Source: openspec/changes/opencode-phase1-implement/specs/agent-goal/spec.md
- Lines: 1-11
- SHA256: 3e1c07d17adf3a10d6100e85f4914e3c32c3b48336b7187c9b65fad892b75871

```md
## ADDED Requirements

### Requirement: /goal 自主完成任务
OpenCode SHALL 提供 /goal 命令，设置可验证条件后 Agent 自主跨轮次工作。

#### Scenario: 设置目标并自动完成
- **WHEN** 用户设置 /goal "使 test/auth 目录下所有测试通过"
- **THEN** Agent 自动迭代直到测试通过或 budget 耗尽

#### Scenario: 暂停和清除
- **WHEN** /goal pause 执行
- **THEN** 循环暂停，/goal resume 恢复，/goal clear 清除目标```

## openspec/changes/opencode-phase1-implement/specs/mcp-discovery/spec.md

- Source: openspec/changes/opencode-phase1-implement/specs/mcp-discovery/spec.md
- Lines: 1-7
- SHA256: d5aca669cfbdea9c080cd5c667f92843f411f71187130c4c969641577aaa32fe

```md
## ADDED Requirements

### Requirement: MCP 自动发现
OpenCode SHALL 启动时自动扫描 MCP 服务器配置路径和常见端口。

#### Scenario: 启动时自动发现
- **WHEN** OpenCode 启动
- **THEN** 扫描 ~/.config/opencode/mcp/ 和 .opencode/mcp/ 加载 MCP 服务器```

## openspec/changes/opencode-phase1-implement/specs/mem-persistent/spec.md

- Source: openspec/changes/opencode-phase1-implement/specs/mem-persistent/spec.md
- Lines: 1-11
- SHA256: 91a3e3b5068fb8c1279a9e112b16190f1f86a51183ffeeaa68d63200e5fcb700

```md
## ADDED Requirements

### Requirement: MemOS 集成持久记忆
OpenCode SHALL 通过 MemOS plugin adapter 提供跨会话持久记忆能力。

#### Scenario: 跨会话 recall
- **WHEN** session.created 触发
- **THEN** Plugin 自动从 MemOS recall 相关记忆注入 session 上下文

#### Scenario: 会话 auto-retain
- **WHEN** session.compacted 触发
- **THEN** Plugin 自动将关键决策写入 MemOS```

## openspec/changes/opencode-phase1-implement/specs/task-persistence/spec.md

- Source: openspec/changes/opencode-phase1-implement/specs/task-persistence/spec.md
- Lines: 1-7
- SHA256: aaa3bd9d2bdc8b98b5d17bb527b94faebaddba75a215c3a6526ba3af32a80653

```md
## ADDED Requirements

### Requirement: 长程任务持久化
OpenCode SHALL 将 BackgroundJob 从内存迁移到 SQLite，支持进程重启后恢复。

#### Scenario: 进程重启恢复
- **WHEN** 进程重启
- **THEN** 可查询中断前的任务列表并选择恢复```

## openspec/changes/opencode-phase1-implement/specs/tool-cards/spec.md

- Source: openspec/changes/opencode-phase1-implement/specs/tool-cards/spec.md
- Lines: 1-7
- SHA256: 21399c61958416dc376a024c9d2c5fef6ee4b7380863de0523a089464b301eb0

```md
## ADDED Requirements

### Requirement: 工具调用卡片
OpenCode SHALL 以结构化卡片渲染工具调用结果，编辑前显示 staged diff。

#### Scenario: 工具调用结果展示
- **WHEN** 工具执行完成
- **THEN** 结果以结构化卡片展示，区分于普通文本消息r```

