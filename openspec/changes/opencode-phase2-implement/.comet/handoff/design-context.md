# Comet Design Handoff

- Change: opencode-phase2-implement
- Phase: design
- Mode: compact
- Context hash: f0b3b6159a7a6c11f7c6b82fbfcd535d17ce45f2d1fc1ac574c988ace0c2111d

Generated-by: comet-handoff.sh

OpenSpec remains the canonical capability spec. This handoff is a deterministic, source-traceable context pack, not an agent-authored summary.

## openspec/changes/opencode-phase2-implement/proposal.md

- Source: openspec/changes/opencode-phase2-implement/proposal.md
- Lines: 1-37
- SHA256: c1dcfd48e461b4b4fba7dc911672b0be3d9b13c2f327bee1a7eec5b06b2b743f

```md
## Why

Phase 1 补齐了 OpenCode 在持久记忆、/goal、任务持久化等方面的关键差距。Phase 2 将在此基础上建立深度差异化能力：模型路由降本、Hashline 锚点编辑、LSP/DAP 深度集成、Advisor 第二模型、Agent 看板等，使 OpenCode 从"能用"进化为"好用"。

## What Changes

- 模型路由降本系统：按任务类型自动路由到不同模型
- Hashline 锚点编辑：基于内容哈希的编辑精度提升
- LSP 深度集成：rename 引用追踪、diagnostics 反馈
- DAP 调试集成：lldb-dap/dlv/debugpy 适配器
- Advisor 第二模型：监控主 Agent 输出并注入反馈
- Agent 看板 + 后台任务面板
- 记忆管理面板（与 MemOS 集成配套）
- Collab 会话共享增强（QR 码 + 浏览器查看）
- 紧凑模式 + 桌面通知 + 鼠标交互

## Capabilities

### New Capabilities
- `model-routing`: 模型路由降本
- `hashline-edit`: Hashline 锚点编辑
- `lsp-deep`: LSP 深度集成
- `dap-debug`: DAP 调试集成
- `agent-advisor`: Advisor 第二模型
- `agent-dashboard`: Agent 看板 + 后台面板
- `memory-ui`: 记忆管理面板
- `collab-enhance`: Collab 会话共享增强
- `tui-polish`: 紧凑模式 + 桌面通知 + 鼠标交互

### Modified Capabilities
<!-- No existing spec requirements are changing -->

## Impact

- 新增模型路由层，影响所有 LLM 调用
- Hashline 需要修改 Edit 工具链
- LSP/DAP 新增适配器依赖
- TUI 新增多个面板组件```

## openspec/changes/opencode-phase2-implement/design.md

- Source: openspec/changes/opencode-phase2-implement/design.md
- Lines: 1-27
- SHA256: c5397401a347d3efa664d766579438b7bd6efa3fedbd907823d20b10a24d63f9

```md
## Context

Phase 2 基于已归档的路线图设计，实现 9 个能力方向的代码。设计思路已在路线图设计文档中明确定义，本变更聚焦代码实现。

## Goals / Non-Goals

**Goals:**
- 模型路由：按任务类型自动路由 + fallback chains
- Hashline：基于内容哈希的编辑精度提升
- LSP：workspace/willRenameFiles rename 追踪
- DAP：lldb-dap/dlv/debugpy 三大适配器
- Advisor：第二模型 aside/concern/blocker 注入
- Agent 看板：统一后台任务管理
- 记忆管理面板：MemOS Viewer UI
- Collab 增强：QR + 浏览器查看
- TUI 打磨：紧凑模式 + 桌面通知 + 鼠标交互

**Non-Goals:**
- 不涉及 MOA/TTSR/auto-PR（Phase 3）

## Decisions

1. 模型路由：在 packages/llm/src/route/ 中扩展，新增 Router 类型按任务分发
2. Hashline：参考 omp 实现，在 edit 工具中增加 content hash 校验
3. LSP/DAP：复用现有 vscode-languageserver-protocol 库
4. Advisor：复用子Agent 调度，新增 monitor 角色
5. Agent 看板：在 TUI 增加后台任务视图
6. Collab：复用现有 session share 接口，增加 QR 码生成```

## openspec/changes/opencode-phase2-implement/tasks.md

- Source: openspec/changes/opencode-phase2-implement/tasks.md
- Lines: 1-50
- SHA256: b436ea7e362db48cd8eaa1225b430554fe10ba5926036e05899616f3c935abb3

```md
## 1. 模型路由降本

- [ ] 1.1 在 packages/llm/src/route/ 扩展 Router 层，新增 TaskRouter（按 code-gen / code-review / debug / search / chat 路由）
- [ ] 1.2 实现 fallback chains：主模型 429/超时自动降级到备用模型
- [ ] 1.3 在 opencode.json 中添加 modelRouting 配置项
- [ ] 1.4 写测试：路由正确性和 fallback 行为

## 2. Hashline 锚点编辑

- [ ] 2.1 研究 omp Hashline 实现方案
- [ ] 2.2 在 edit 工具中增加 content hash 校验逻辑
- [ ] 2.3 实现 stale-hash 自动恢复机制
- [ ] 2.4 写测试：编辑准确率验证

## 3. LSP 深度集成

- [ ] 3.1 扩展 LSP 操作：从 diagnostics 到 workspace/willRenameFiles
- [ ] 3.2 实现 agent 可调用的 rename 工具（连带更新引用文件）

## 4. DAP 调试集成

- [ ] 4.1 集成 debugpy（Python）
- [ ] 4.2 集成 lldb-dap（C/C++/Rust）
- [ ] 4.3 集成 dlv（Go）
- [ ] 4.4 实现 agent 可调用的 debug 工具

## 5. Advisor 第二模型

- [ ] 5.1 新增 advisor agent 角色，独立 context + model
- [ ] 5.2 实现 aside/concern/blocker 三级注入

## 6. Agent 看板 + 后台面板

- [ ] 6.1 在 TUI 新增后台任务管理面板
- [ ] 6.2 显示任务状态/进度/成本

## 7. 记忆管理面板

- [ ] 7.1 与 MemOS Viewer 集成，提供 TUI 入口
- [ ] 7.2 记忆查看/编辑/删除功能

## 8. Collab 增强

- [ ] 8.1 QR 码生成（share 命令扩展）
- [ ] 8.2 浏览器查看模式

## 9. TUI 打磨

- [ ] 9.1 紧凑模式（<120 列自动切换）
- [ ] 9.2 桌面通知（工具完成/需要权限时）
- [ ] 9.3 鼠标交互（点击选择/滚动）```

