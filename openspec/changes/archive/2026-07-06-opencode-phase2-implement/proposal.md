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
- TUI 新增多个面板组件