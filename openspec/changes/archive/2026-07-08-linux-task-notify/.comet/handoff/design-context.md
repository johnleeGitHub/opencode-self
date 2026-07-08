# Comet Design Handoff

- Change: linux-task-notify
- Phase: design
- Mode: compact
- Context hash: 8552922929cc8c63a99d1c052e46a5588f7e1ad3b9549b4f54d44c7870d9e69e

Generated-by: comet-handoff.sh

OpenSpec remains the canonical capability spec. This handoff is a deterministic, source-traceable context pack, not an agent-authored summary.

## openspec/changes/linux-task-notify/proposal.md

- Source: openspec/changes/linux-task-notify/proposal.md
- Lines: 1-27
- SHA256: 77b96d6e1770e8b0329d1c8e648935c974af54da6c5f2003d72ff77891b1f536

```md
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
```

## openspec/changes/linux-task-notify/design.md

- Source: openspec/changes/linux-task-notify/design.md
- Lines: 1-46
- SHA256: 70af9e2e78574ac79c9256ece98c40491945a037f74c2ef4c2f3c938f00776c3

```md
## Context

TUI 通知插件 `packages/tui/src/feature-plugins/system/notifications.ts` 在 `session.status` 的 `idle` 分支（line 77）调 `notify(api, sessionID, "Session done", "done")`，走 `attention.ts` → `renderer.triggerNotification`（终端 OSC 序列）。Linux 桌面终端大多不转发 OSC 到 D-Bus 通知守护进程，用户切窗后看不到通知。`notify-send` 是 freedesktop.org 标准（libnotify），UOS/Ubuntu/Fedora 等桌面环境自带，能弹真正的桌面通知。服务端 idle 信号在 `packages/opencode/src/session/status.ts:41` 发布 `session.status` 事件，TUI 订阅消费。

## Goals / Non-Goals

**Goals:**
- agent 任务完成（session idle）时在 Linux 桌面弹 `notify-send` 通知
- 适用所有带 libnotify 的 Linux 桌面环境
- 可配置开关，默认开
- `notify-send` 不存在时静默跳过

**Non-Goals:**
- 不改服务端 session 逻辑
- 不改 TUI 现有终端 OSC 通知（两者并存）
- 不做 Windows/macOS 原生通知（桌面 App 已有 Electron Notification）
- 不对每个 shell 命令完成弹通知（过于频繁；只对整体任务 idle）

## Decisions

### D1: 在 TUI 通知插件 spawn notify-send，不改服务端
- **选择**：在 `notifications.ts` 的 idle 分支，除现有 `attention.notify` 外，额外 `Bun.spawn(["notify-send", title, body])`
- **理由**：客户端侧 spawn，不污染服务端；TUI 进程在用户桌面会话里，能访问 D-Bus
- **备选**：服务端 `status.ts` spawn —— 服务端可能 headless/远程，spawn 通知到错误桌面，放弃

### D2: 通知内容
- **选择**：标题 "OpenCode"，正文 session 标题或 "任务完成"
- **理由**：简洁，i18n 用现有 `language.t` 或硬编码中文（TUI 已有中文场景）
- **备选**：英文 "Task complete" —— 用户是中文环境，用中文

### D3: 配置开关
- **选择**：`tui.notifications.desktop`（默认 true），加到 `config/index.tsx`
- **理由**：用户可关；与现有 `attention.enabled`（默认 false）解耦——桌面通知比终端 OSC 更有用，默认开
- **备选**：复用 `attention.enabled` —— 该项默认关，不适配"桌面通知默认开"诉求

### D4: notify-send 不存在时静默跳过
- **选择**：spawn 前用 `which notify-send` 检测，不存在则跳过；或 spawn 失败 catch 忽略
- **理由**：非 Linux 或无桌面环境时不应报错
- **备选**：启动时检测一次缓存 —— 增加复杂度，每次 spawn catch 更简单

## Risks / Trade-offs

- [远程 SSH 会话里 TUI 跑在无桌面环境] → spawn 失败 catch 忽略，无副作用
- [notify-send 阻塞 TUI 渲染] → `Bun.spawn` 默认异步，不 await，不阻塞
- [用户觉得桌面通知烦] → 配置开关可关；且只 idle 时弹，频率低
- [子代理也弹通知] → 复用现有逻辑：子代理 `notification: false`（notifications.ts:15），不弹桌面通知
```

## openspec/changes/linux-task-notify/tasks.md

- Source: openspec/changes/linux-task-notify/tasks.md
- Lines: 1-18
- SHA256: c4bfd5f872133018c76a3671ee1969bbf1816ba8f520ecb9b90cc2f01451afad

```md
## 1. notify-send spawn

- [ ] 1.1 在 `notifications.ts` idle 分支（line 77），额外 spawn `notify-send`：标题 "OpenCode"，正文 session 标题或本地化文本（中文/英文）
- [ ] 1.2 用 `Bun.spawn` 异步，不 await，不阻塞 TUI
- [ ] 1.3 spawn 失败 catch 忽略（notify-send 不存在或无桌面环境）
- [ ] 1.4 通知内容根据系统语言（process.env.LANG）选择中文或英文

## 2. 子代理排除

- [ ] 2.1 复用现有 `isSubagent` 判断（notifications.ts:15），子代理 idle 不弹桌面通知

## 3. 验证

- [ ] 3.1 agent 任务完成后 Linux 桌面弹出通知（UOS/Ubuntu 实测）
- [ ] 3.2 无 notify-send 的环境静默跳过，TUI 不报错
- [ ] 3.3 子代理 idle 不弹桌面通知
- [ ] 3.4 现有终端 OSC 通知仍正常（与桌面通知并存）
- [ ] 3.5 `bun dev` 冒烟跑通
- [ ] 3.6 中文 LANG 环境显示中文，非中文显示英文```

## openspec/changes/linux-task-notify/specs/desktop-notify/spec.md

- Source: openspec/changes/linux-task-notify/specs/desktop-notify/spec.md
- Lines: 1-21
- SHA256: 573025ec808992b6410c7780e48af92892989822d9133fea4970152ee3fdbcf8

```md
## ADDED Requirements

### Requirement: Linux 桌面任务完成通知
OpenCode TUI SHALL 在 agent 任务完成（session idle）时，于 Linux 桌面弹出 `notify-send` 通知，适用所有带 libnotify 的 Linux 桌面环境。`notify-send` 不可用时 SHALL 静默跳过，不影响正常运行。无配置开关，默认 always-on。

#### Scenario: 任务完成弹桌面通知
- **WHEN** agent 任务完成，session 状态转为 idle
- **THEN** TUI 在 Linux 桌面弹出 notify-send 通知，标题 "OpenCode"，正文根据系统语言选择 "任务完成" 或 "Task complete"，或使用 session 标题

#### Scenario: notify-send 不可用
- **WHEN** 系统未安装 notify-send 或无桌面环境（如远程 SSH）
- **THEN** 静默跳过桌面通知，不报错，不影响 TUI 其它功能

#### Scenario: 子代理不弹桌面通知
- **WHEN** 子代理（subagent）session 转为 idle
- **THEN** 不弹桌面通知（与现有 TUI 通知规则一致）

#### Scenario: 通知内容本地化
- **WHEN** 系统语言环境为中文（LANG 以 zh 开头）
- **THEN** 通知正文使用中文 "任务完成"
- **WHEN** 系统语言环境非中文
- **THEN** 通知正文使用英文 "Task complete"```

