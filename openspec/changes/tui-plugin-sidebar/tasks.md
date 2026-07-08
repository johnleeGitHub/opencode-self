## 1. 新建插件看板

- [ ] 1.1 新建 `packages/tui/src/feature-plugins/sidebar/plugins.tsx`
- [ ] 1.2 注册 `sidebar_content` slot，order=150
- [ ] 1.3 View：标题 "Plugins" + 每行 `[●/○] plugin-id (source)`，读 `api.plugins.list()`
- [ ] 1.4 插件行支持点击/回车 toggle，调 `api.plugins.activate/deactivate`
- [ ] 1.5 toggle 时显示 loading（用 `PluginRuntime.status` signal），完成更新

## 2. 移除 Agent 看板

- [ ] 2.1 从 `feature-plugins/builtins.ts` 移除 `SidebarAgent` import（line 9）和数组项（line 27）
- [ ] 2.2 新增 `SidebarPlugins` 到 `builtins.ts` 数组
- [ ] 2.3 `agent.tsx` 留空不删（避免 git 历史混乱）

## 3. 验证

- [ ] 3.1 侧边栏无 "Agent" 看板
- [ ] 3.2 侧边栏有 "Plugins" 看板，列出已装插件及状态
- [ ] 3.3 点击插件行 toggle 启用状态生效
- [ ] 3.4 插件多时滚动正常 + "more in plugin dialog" 提示
- [ ] 3.5 命令面板的插件对话框仍可正常打开（不受影响）
- [ ] 3.6 `bun dev` 冒烟跑通
