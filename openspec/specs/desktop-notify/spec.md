# desktop-notify Specification

## Purpose
TBD - created by archiving change linux-task-notify. Update Purpose after archive.
## Requirements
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
- **THEN** 通知正文使用英文 "Task complete"

