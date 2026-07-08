---
comet_change: linux-task-notify
role: technical-design
canonical_spec: openspec
archived-with: 2026-07-08-linux-task-notify
status: final
---

# Linux 任务完成桌面通知设计

## 概述

在 TUI 通知插件 idle 分支，通过 `Bun.spawn` 异步执行 `notify-send`，在 Linux 桌面弹出 agent 任务完成通知。

## 实现

### 通知触发点

`packages/tui/src/feature-plugins/system/notifications.ts` 的 `session.status idle` 分支（line 77-83），现有流程：

```
session.status idle → notify(api, sessionID, "Session done", "done")
```

在 `notify()` 调用后，额外执行：

```typescript
Bun.spawn(["notify-send", title, body]).catch(() => {})
```

### 通知内容

- **标题**: `"OpenCode"`
- **正文**: 优先使用 session 标题，回退到根据系统语言选择本地化文本
  - 检测 `process.env.LANG`，若以 `zh` 开头则用中文 `"任务完成"`，否则用英文 `"Task complete"`

### 子代理排除

复用现有 `isSubagent` 判断（session?.parentID !== undefined），子代理 idle 时不 spawn notify-send。

### 配置

**无配置开关**。桌面通知默认 always-on，用户如想关闭可通过现有 `tui.attention.notifications`（设为 false 可关闭所有通知）。

### 错误处理

`Bun.spawn` 返回 `Promise`，`.catch(() => {})` 忽略所有错误（notify-send 不存在、无桌面环境、D-Bus 不可用等）。不预检测 `which notify-send`。

### 代码变更

一个文件：`packages/tui/src/feature-plugins/system/notifications.ts`

```typescript
// idle 分支新增（~5 行）
const lang = process.env.LANG ?? ""
const body = session?.title ?? (lang.startsWith("zh") ? "任务完成" : "Task complete")
Bun.spawn(["notify-send", "OpenCode", body]).catch(() => {})
```

## 与现有通知的关系

- 终端 OSC 通知（`attention.notify`）保持不变，两者并存
- `attention.enabled` / `attention.notifications` / `attention.sound` 等现有配置不受影响

## 测试

- 手动在 Linux 桌面环境运行 agent 任务，验证桌面通知弹出
- `notify-send` 不可用时验证 TUI 无报错
- 子代理 idle 时不弹桌面通知
