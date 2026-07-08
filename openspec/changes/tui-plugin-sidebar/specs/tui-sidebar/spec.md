## ADDED Requirements

### Requirement: 侧边栏插件看板
OpenCode TUI 侧边栏 SHALL 常驻展示插件看板，列出已安装插件及启用状态，支持在侧边栏直接切换插件启用状态。Agent 看板 SHALL 从侧边栏移除。

#### Scenario: 插件看板常驻侧边栏
- **WHEN** 用户打开侧边栏
- **THEN** 侧边栏显示 "Plugins" 看板，列出已安装插件（id、source）及启用状态（active/disabled）

#### Scenario: 侧边栏切换插件启用
- **WHEN** 用户在侧边栏点击/回车某个插件行
- **THEN** 调用 activate/deactivate 切换该插件启用状态
- **AND** 行内显示 loading，完成后更新状态

#### Scenario: Agent 看板移除
- **WHEN** 用户打开侧边栏
- **THEN** 侧边栏不再显示 "Agent" 看板

#### Scenario: 插件数量过多
- **WHEN** 已安装插件数量超过侧边栏可视区域
- **THEN** 看板滚动显示，并在底部提示 "more in plugin dialog"
