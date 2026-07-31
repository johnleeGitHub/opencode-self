## Why

Advisor 功能可以在每次对话轮次后运行第二模型进行代码审查分析，但用户无法在 TUI 界面中便捷地开启或关闭此功能。需要手动编辑配置文件才能禁用 advisor，体验不佳。

## What Changes

- 底部状态栏进度条前增加 Advisor 开关按钮（圆点指示灯 + 文字）
- 点击切换 ON/OFF，状态即时反映在 UI 上
- 切换状态写入全局配置 `agent.advisor.disable`，跨会话持久化
- 关闭时 advisor 分析跳过执行

## Capabilities

### New Capabilities

- `advisor-tui-toggle`: TUI 底部状态栏提供 Advisor 功能开关

### Modified Capabilities

无

## Impact

- `packages/opencode/src/cli/cmd/run/types.ts` — FooterState 增加 advisorEnabled
- `packages/opencode/src/cli/cmd/run/footer.view.tsx` — 插入 advisor 开关按钮
- `packages/opencode/src/cli/cmd/run/footer.ts` — 状态管理 + 切换逻辑
- `packages/opencode/src/cli/cmd/run/runtime.lifecycle.ts` — LifecycleInput 增加回调
- `packages/opencode/src/cli/cmd/run/runtime.ts` — 接线写全局配置
- `packages/opencode/src/advisor/agent.ts` — 运行时检查 disable 配置
- 不涉及桌面 App、Web 版 TUI 或服务端