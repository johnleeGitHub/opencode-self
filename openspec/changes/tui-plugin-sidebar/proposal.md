## Why

TUI 侧边栏右侧的 "Agent" 看板（`feature-plugins/sidebar/agent.tsx`）只显示当前 agent 名，信息密度低、占位价值小。插件管理目前是个命令面板对话框（`feature-plugins/system/plugins.tsx`），不在侧边栏常驻。用户希望侧边栏换成更有用的插件看板，常驻展示已装插件列表及启用状态。

## What Changes

- 从 `feature-plugins/builtins.ts` 移除 `SidebarAgent`（agent.tsx 不再注册）
- 新建 `feature-plugins/sidebar/plugins.tsx`，注册 `sidebar_content` slot（order 150，接替 agent 位置）
- 插件看板复用 `api.plugins.list()` 数据源（`TuiPluginStatus[]`），展示插件 id/source/enabled/active
- 复用现有对话框 `feature-plugins/system/plugins.tsx` 的渲染/toggle 逻辑（activate/deactivate）
- 不改插件对话框（仍可通过命令面板打开做完整管理）

## Capabilities

### New Capabilities

- `tui-sidebar`: TUI 侧边栏看板注册与内容管理

### Modified Capabilities

无。

## Impact

- `packages/tui/src/feature-plugins/builtins.ts` — 移除 SidebarAgent，加 SidebarPlugins
- `packages/tui/src/feature-plugins/sidebar/plugins.tsx` — 新建
- `packages/tui/src/feature-plugins/sidebar/agent.tsx` — 不再被引用（可删或留空）
- 不影响服务端、Web/桌面 App
