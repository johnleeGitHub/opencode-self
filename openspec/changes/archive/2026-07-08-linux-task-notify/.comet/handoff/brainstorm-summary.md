# Brainstorm Summary

- Change: linux-task-notify
- Date: 2026-07-08

## Confirmed Technical Approach

在 `notifications.ts` 的 `session.status idle` 分支中，现有 `notify(api, sessionID, "Session done", "done")` 之后，额外 `Bun.spawn(["notify-send", title, body])`。异步、不 await、不阻塞。spawn 失败 catch 静默忽略。无配置开关（默认 always-on）。子代理 idle 不弹（复用现有 `isSubagent` 判断）。

## Key Trade-offs and Risks

- 无桌面环境（SSH 远程）→ spawn fail catch 静默，无副作用
- `Bun.spawn` 异步，不阻塞 TUI 渲染
- 无配置开关 → 减少复杂度，Linux 用户默认即有桌面通知
- 不需要 `which notify-send` 预检测，spawn catch 足以覆盖

## Testing Strategy

- 手动测试：UOS/Ubuntu 上 agent 任务完成后弹桌面通知
- `notify-send` 不存在时静默跳过
- 子代理 idle 不弹
- 现有终端 OSC 通知仍正常

## Spec Patches

- 移除配置开关要求（`tui.notifications.desktop`）
- 补充 i18n 要求（检测系统语言，中文/英文 fallback）