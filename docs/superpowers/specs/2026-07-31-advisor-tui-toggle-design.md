# Design: Advisor TUI 开关

## Context
Advisor 是内置 native agent（`packages/opencode/src/agent/agent.ts:265-279`），每轮对话完成后在后台 fork fiber 运行 advisor 分析。用户可通过 `agent.advisor.disable = true` 配置禁用。当前无 TUI 界面开关，需改配置才能禁用。

## Goals
- TUI 底部状态栏进度条前增加 advisor 开关按钮
- 点击切换 ON/OFF，状态持久化到全局配置 `agent.advisor.disable`

## Decisions
- 按钮样式：圆点指示灯 + `Advisor` 文字，ON 绿 OFF 灰
- 交互：`onMouseUp` 点击（复用 permission/question 现有模式）
- 配置写入：通过 `Config.Service.updateGlobal` 直接写全局配置文件
- 运行时检查：`advisor/agent.ts:analyze` 每次运行时读取配置

## 涉及文件
- `packages/opencode/src/cli/cmd/run/types.ts`
- `packages/opencode/src/cli/cmd/run/footer.view.tsx`
- `packages/opencode/src/cli/cmd/run/footer.ts`
- `packages/opencode/src/advisor/agent.ts`