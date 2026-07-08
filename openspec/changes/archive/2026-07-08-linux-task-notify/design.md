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
