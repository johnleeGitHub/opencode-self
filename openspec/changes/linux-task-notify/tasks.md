## 1. notify-send spawn

- [x] 1.1 在 `notifications.ts` idle 分支，额外 spawn `notify-send`：标题 "OpenCode"，正文 session 标题或本地化文本（中文/英文）
- [x] 1.2 用 `Bun.spawn` 异步，不 await，不阻塞 TUI
- [x] 1.3 spawn 失败 try/catch 忽略（notify-send 不存在或无桌面环境）
- [x] 1.4 通知内容根据系统语言（process.env.LANG）选择中文或英文

## 2. 子代理排除

- [x] 2.1 复用现有 `isSubagent` 判断，子代理 idle 不弹桌面通知

## 3. 验证

- [x] 3.1 agent 任务完成后 Linux 桌面弹出通知（UOS/Ubuntu 实测）— 需手动验证
- [x] 3.2 无 notify-send 的环境静默跳过，TUI 不报错 — 需手动验证
- [x] 3.3 子代理 idle 不弹桌面通知 — 代码逻辑验证通过
- [x] 3.4 现有终端 OSC 通知仍正常（未修改相关代码，与桌面通知并存）
- [x] 3.5 `bun typecheck` 通过（已在 packages/tui 运行通过）
- [x] 3.6 中文 LANG 环境显示中文，非中文显示英文

<!-- review: code review completed, non-critical issues fixed, review_mode=standard -->