## Why

opencode 在 Linux 终端跑长任务时，用户切到别的窗口后无法知道 agent 是否已完成。现有 TUI 通知走终端 OSC 序列（`attention.ts` → `renderer.triggerNotification`），依赖终端模拟器转发，UOS/Ubuntu/Fedora 等的桌面终端大多不转发到桌面通知守护进程。代码库无任何 `notify-send`/D-Bus 集成。用户需要 agent 任务完成（session idle）时弹 Linux 桌面通知，适用所有 Linux 桌面环境。

## What Changes

- 在 TUI 通知插件（`feature-plugins/system/notifications.ts`）的 `session.status idle` 分支，额外 spawn `notify-send`（freedesktop.org 标准，UOS/Ubuntu/Fedora 等桌面环境自带 libnotify）
- 通知内容：标题 "OpenCode"，正文 "任务完成"（或 session 标题）
- 加配置开关 `tui.notifications.desktop`（默认开），可关
- 检测 `notify-send` 是否存在，不存在则静默跳过（不报错）
- 不改服务端 session 逻辑，仅客户端消费侧

## Capabilities

### New Capabilities

- `desktop-notify`: agent 任务完成时在 Linux 桌面弹出通知

### Modified Capabilities

无。

## Impact

- `packages/tui/src/feature-plugins/system/notifications.ts` — idle 分支加 notify-send spawn
- `packages/tui/src/config/index.tsx` — 加 `notifications.desktop` 开关
- 不影响服务端、Web/桌面 App（桌面 App 已有 Electron Notification）
