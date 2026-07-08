## Context

侧边栏在 `packages/tui/src/routes/session/sidebar.tsx`，渲染 `sidebar_content` slot（multi，按 order 排序）。当前内置看板（`feature-plugins/builtins.ts`）：context(100)、agent(150)、mcp(200)、lsp(300)、todo(400)、files(500)。`SidebarAgent`（`feature-plugins/sidebar/agent.tsx`）只显示 agent 名。插件管理对话框 `feature-plugins/system/plugins.tsx` 用 `api.plugins.list()` 列出 `TuiPluginStatus[]`（id/source/enabled/active），支持 `api.plugins.activate/deactivate` toggle，但不在侧边栏。

## Goals / Non-Goals

**Goals:**
- 移除 agent 看板，新增插件看板常驻侧边栏 order=150 位置
- 插件看板列出已装插件（id/source）及启用状态（enabled/active）
- 支持在侧边栏直接 toggle 插件启用

**Non-Goals:**
- 不改插件对话框（仍可通过命令面板做 install/add 等完整管理）
- 不改其它侧边栏看板（context/mcp/lsp/todo/files）
- 不改插件系统数据层

## Decisions

### D1: 新建 SidebarPlugins，接替 SidebarAgent 的 order=150
- **选择**：新建 `feature-plugins/sidebar/plugins.tsx`，注册 `sidebar_content` slot，order=150
- **理由**：复用现有 slot 机制，不改布局系统；位置与原 agent 一致
- **备选**：复用对话框组件塞进侧边栏 —— 对话框是 modal 语义，不适合常驻，放弃

### D2: 展示内容
- **选择**：标题 "Plugins" + 每行一个插件：`[●/○] plugin-id (source)`，●=active、○=disabled
- **理由**：与对话框的展示一致，信息密度适中
- **备选**：只列插件名不显状态 —— 无法一眼看出启用与否，放弃

### D3: toggle 交互
- **选择**：侧边栏插件行支持点击/回车 toggle（调 `api.plugins.activate/deactivate`）
- **理由**：与对话框 toggle 一致，侧边栏可快速切换
- **备选**：侧边栏只读，toggle 仍走对话框 —— 多一步操作，体验差

### D4: 移除 SidebarAgent
- **选择**：从 `builtins.ts` 数组移除 `SidebarAgent` 及其 import；agent.tsx 文件留空不删（避免 git 历史混乱）
- **理由**：最小改动，可回退
- **备选**：删 agent.tsx 文件 —— 增加回退成本

## Risks / Trade-offs

- [插件多时侧边栏被占满] → scrollbox 已支持滚动；只显示前 N 个 + "more in dialog" 提示
- [toggle 是异步操作，侧边栏无 loading 态] → toggle 时行内显 spinner，复用 `PluginRuntime.status` signal
- [agent 信息丢失] → agent 名仍可从对话框（`agent.list` 命令）查看；侧边栏非唯一入口
